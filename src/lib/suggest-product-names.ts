import type { PurchaseHistoryEntry, ShoppingItem } from '@/app/api/shopping-list/types'
import { normalizeProductName } from '@/lib/normalize-product-name'

export type SuggestionCandidate = {
  name: string
  lastPurchasedAt: string
  count: number
}

/** Jedinečné názvy z historie + aktuální položky seznamu (i rozpracované). */
export function buildSuggestionCandidates(
  purchaseHistory: PurchaseHistoryEntry[],
  items: ShoppingItem[],
): SuggestionCandidate[] {
  const byNorm = new Map<string, { displayName: string; count: number; lastPurchasedAt: string }>()

  for (const e of purchaseHistory) {
    const norm = normalizeProductName(e.name)
    const existing = byNorm.get(norm)
    if (!existing) {
      byNorm.set(norm, {
        displayName: e.name.trim(),
        count: 1,
        lastPurchasedAt: e.purchasedAt,
      })
    } else {
      existing.count += 1
      if (new Date(e.purchasedAt) > new Date(existing.lastPurchasedAt)) {
        existing.lastPurchasedAt = e.purchasedAt
        existing.displayName = e.name.trim()
      }
    }
  }

  for (const item of items) {
    const norm = normalizeProductName(item.name)
    if (!byNorm.has(norm)) {
      byNorm.set(norm, {
        displayName: item.name.trim(),
        count: 0,
        lastPurchasedAt: item.createdAt,
      })
    }
  }

  return [...byNorm.values()].map((v) => ({
    name: v.displayName,
    lastPurchasedAt: v.lastPurchasedAt,
    count: v.count,
  }))
}

function normalizeSuggestionQuery(raw: string): string {
  const stripped = raw.trim().replace(/\.+$/u, '')
  return normalizeProductName(stripped)
}

/**
 * Filtrování podle psaného textu: libovolné slovo začíná dotazem (např. „Ml.“ → „ml“),
 * jinak shoda jako podřetězec v celém názvu. Řazení: nejlepší shoda, častější nákupy, novější.
 */
export function suggestProductNames(
  candidates: SuggestionCandidate[],
  queryRaw: string,
  limit = 12,
): string[] {
  const q = normalizeSuggestionQuery(queryRaw)
  if (!q) return []

  const scored: { name: string; score: number; lastTs: number; count: number }[] = []

  for (const c of candidates) {
    const nameNorm = normalizeProductName(c.name)
    const words = nameNorm.split(' ').filter(Boolean)
    const first = words[0] ?? ''

    let score = 0
    if (words.some((w) => w.startsWith(q))) {
      score = 80
      if (first.startsWith(q)) score += 40
    } else if (nameNorm.includes(q)) {
      score = 25
    } else {
      continue
    }

    scored.push({
      name: c.name,
      score,
      lastTs: new Date(c.lastPurchasedAt).getTime(),
      count: c.count,
    })
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    if (b.count !== a.count) return b.count - a.count
    return b.lastTs - a.lastTs
  })

  return scored.slice(0, limit).map((s) => s.name)
}

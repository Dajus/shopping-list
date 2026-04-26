import type { PurchaseHistoryEntry, ShoppingItem } from '@/app/api/shopping-list/types'
import { normalizeProductName } from '@/lib/normalize-product-name'

export type AggregatedProduct = {
  displayName: string
  count: number
  lastPurchasedAt: string
}

export type ShoppingStats = {
  topProducts: AggregatedProduct[]
  notPurchasedRecently: { name: string; lastPurchasedAt: string }[]
}

const STALE_DAYS = 30
const TOP_N = 10
const STALE_LIST_LIMIT = 20

export function computeShoppingStats(
  items: ShoppingItem[],
  purchaseHistory: PurchaseHistoryEntry[],
): ShoppingStats {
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

  const topProducts = [...byNorm.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, TOP_N)
    .map((v) => ({
      displayName: v.displayName,
      count: v.count,
      lastPurchasedAt: v.lastPurchasedAt,
    }))

  const openNormalized = new Set(items.filter((i) => !i.completed).map((i) => normalizeProductName(i.name)))
  const threshold = Date.now() - STALE_DAYS * 24 * 60 * 60 * 1000

  const notPurchasedRecently = [...byNorm.values()]
    .filter((v) => {
      const norm = normalizeProductName(v.displayName)
      if (openNormalized.has(norm)) return false
      return new Date(v.lastPurchasedAt).getTime() < threshold
    })
    .map((v) => ({ name: v.displayName, lastPurchasedAt: v.lastPurchasedAt }))
    .sort((a, b) => new Date(a.lastPurchasedAt).getTime() - new Date(b.lastPurchasedAt).getTime())
    .slice(0, STALE_LIST_LIMIT)

  return { topProducts, notPurchasedRecently }
}

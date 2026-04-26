import { asc, desc, eq } from 'drizzle-orm'
import { createClient } from 'redis'
import { getDb, usesDatabase } from '@/db/client'
import { purchaseEvents, shoppingItems } from '@/db/schema'
import { normalizeProductName } from '@/lib/normalize-product-name'
import type { ShoppingItem, ShoppingListData } from './types'

let redis: ReturnType<typeof createClient> | undefined

async function getRedisClient() {
  if (!redis) {
    redis = createClient({ url: process.env.REDIS_URL })
    redis.on('error', (err) => console.log('Redis Client Error', err))
    await redis.connect()
  }
  return redis
}

let localStorageData: ShoppingListData = { items: [], purchaseHistory: [] }

function normalizeListData(data: ShoppingListData): ShoppingListData {
  return {
    items: data.items ?? [],
    purchaseHistory: data.purchaseHistory ?? [],
  }
}

/** Nedokončené nahoře, hotové dole; v rámci skupiny nejnovější nahoře. */
function sortItemsForDisplay(items: ShoppingItem[]): ShoppingItem[] {
  return [...items].sort((a, b) => {
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })
}

async function getFromLegacy(): Promise<ShoppingListData> {
  if (process.env.REDIS_URL && process.env.NODE_ENV === 'production') {
    try {
      const client = await getRedisClient()
      const raw = await client.get('shopping-list')
      if (raw) {
        return normalizeListData(JSON.parse(raw) as ShoppingListData)
      }
    } catch (error) {
      console.error('Redis error:', error)
    }
  }
  return normalizeListData(localStorageData)
}

async function saveToLegacy(data: ShoppingListData): Promise<void> {
  const normalized = normalizeListData(data)
  localStorageData = normalized

  if (process.env.REDIS_URL && process.env.NODE_ENV === 'production') {
    try {
      const client = await getRedisClient()
      await client.set('shopping-list', JSON.stringify(normalized))
    } catch (error) {
      console.error('Redis error:', error)
    }
  }
}

function rowToItem(row: typeof shoppingItems.$inferSelect): ShoppingItem {
  return {
    id: row.id,
    name: row.name,
    quantity: row.quantity,
    description: row.description || undefined,
    completed: row.completed,
    createdAt: row.createdAt,
  }
}

async function getFromPostgres(): Promise<ShoppingListData> {
  const db = getDb()
  if (!db) {
    return { items: [], purchaseHistory: [] }
  }

  const rows = await db
    .select()
    .from(shoppingItems)
    .orderBy(asc(shoppingItems.completed), desc(shoppingItems.createdAt))
  const events = await db
    .select()
    .from(purchaseEvents)
    .orderBy(desc(purchaseEvents.purchasedAt))
    .limit(3000)

  return {
    items: rows.map(rowToItem),
    purchaseHistory: events.map((e) => ({
      name: e.displayName,
      purchasedAt: e.purchasedAt,
    })),
  }
}

export async function getShoppingListData(): Promise<ShoppingListData> {
  const raw = usesDatabase() ? await getFromPostgres() : await getFromLegacy()
  const normalized = normalizeListData(raw)
  return {
    ...normalized,
    items: sortItemsForDisplay(normalized.items),
  }
}

function pushPurchaseHistory(data: ShoppingListData, displayName: string): void {
  const history = data.purchaseHistory ?? []
  history.unshift({
    name: displayName.trim(),
    purchasedAt: new Date().toISOString(),
  })
  if (history.length > 5000) {
    history.length = 5000
  }
  data.purchaseHistory = history
}

async function appendPurchaseHistoryPostgres(displayName: string): Promise<void> {
  const db = getDb()
  if (!db) return
  const purchasedAt = new Date().toISOString()
  await db.insert(purchaseEvents).values({
    displayName: displayName.trim(),
    normalizedName: normalizeProductName(displayName),
    purchasedAt,
  })
}

async function recordPurchaseIfCompleted(wasCompleted: boolean, nowCompleted: boolean, displayName: string) {
  if (wasCompleted || !nowCompleted) return
  if (usesDatabase()) {
    await appendPurchaseHistoryPostgres(displayName)
  }
}

export async function addItem(body: { name: string; quantity?: number; description?: string }): Promise<ShoppingItem> {
  const newItem: ShoppingItem = {
    id: Date.now().toString(),
    name: body.name,
    quantity: body.quantity ?? 1,
    description: body.description || '',
    completed: false,
    createdAt: new Date().toISOString(),
  }

  if (usesDatabase()) {
    const db = getDb()
    if (!db) throw new Error('Database not configured')
    await db.insert(shoppingItems).values({
      id: newItem.id,
      name: newItem.name,
      description: newItem.description ?? '',
      quantity: newItem.quantity,
      completed: false,
      createdAt: newItem.createdAt,
    })
    return newItem
  }

  const data = await getFromLegacy()
  data.items.push(newItem)
  await saveToLegacy(data)
  return newItem
}

function mergeShoppingItem(
  base: ShoppingItem,
  patch: Partial<Pick<ShoppingItem, 'name' | 'description' | 'quantity' | 'completed'>>,
): ShoppingItem {
  return {
    ...base,
    ...(patch.name !== undefined ? { name: patch.name } : {}),
    ...(patch.description !== undefined ? { description: patch.description } : {}),
    ...(patch.quantity !== undefined ? { quantity: patch.quantity } : {}),
    ...(patch.completed !== undefined ? { completed: patch.completed } : {}),
  }
}

export async function updateItem(
  id: string,
  patch: Partial<Pick<ShoppingItem, 'name' | 'description' | 'quantity' | 'completed'>>,
): Promise<ShoppingItem | null> {
  if (usesDatabase()) {
    const db = getDb()
    if (!db) return null
    const [existing] = await db.select().from(shoppingItems).where(eq(shoppingItems.id, id)).limit(1)
    if (!existing) return null

    const base = rowToItem(existing)
    const merged = mergeShoppingItem(base, patch)

    await recordPurchaseIfCompleted(existing.completed, merged.completed, merged.name)

    await db
      .update(shoppingItems)
      .set({
        name: merged.name,
        description: merged.description ?? '',
        quantity: merged.quantity,
        completed: merged.completed,
      })
      .where(eq(shoppingItems.id, id))

    return merged
  }

  const data = await getFromLegacy()
  const idx = data.items.findIndex((i) => i.id === id)
  if (idx === -1) return null

  const prev = data.items[idx]
  const merged = mergeShoppingItem(prev, patch)
  if (!prev.completed && merged.completed) {
    pushPurchaseHistory(data, merged.name)
  }
  data.items[idx] = merged
  await saveToLegacy(data)
  return merged
}

export async function deleteItemById(id: string): Promise<boolean> {
  if (usesDatabase()) {
    const db = getDb()
    if (!db) return false
    await db.delete(shoppingItems).where(eq(shoppingItems.id, id))
    return true
  }
  const data = await getFromLegacy()
  const before = data.items.length
  data.items = data.items.filter((i) => i.id !== id)
  await saveToLegacy(data)
  return data.items.length < before
}

export async function clearAllItems(): Promise<void> {
  if (usesDatabase()) {
    const db = getDb()
    if (!db) return
    await db.delete(shoppingItems)
    return
  }
  const data = await getFromLegacy()
  await saveToLegacy({ ...data, items: [] })
}

export async function clearCompletedItems(): Promise<void> {
  if (usesDatabase()) {
    const db = getDb()
    if (!db) return
    await db.delete(shoppingItems).where(eq(shoppingItems.completed, true))
    return
  }
  const data = await getFromLegacy()
  data.items = data.items.filter((i) => !i.completed)
  await saveToLegacy(data)
}

/** Pro zpětnou kompatibilitu starých importů z route souborů. */
export async function getData(): Promise<ShoppingListData> {
  return getShoppingListData()
}

export async function saveData(data: ShoppingListData): Promise<void> {
  if (usesDatabase()) {
    return
  }
  await saveToLegacy(normalizeListData(data))
}

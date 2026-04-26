export type ShoppingItem = {
  id: string
  name: string
  quantity: number
  description?: string
  completed: boolean
  createdAt: string
}

export type PurchaseHistoryEntry = {
  name: string
  purchasedAt: string
}

export type ShoppingListData = {
  items: ShoppingItem[]
  purchaseHistory?: PurchaseHistoryEntry[]
}

// Re-exporty pro kompatibilitu se stávajícími importy.
export type { PurchaseHistoryEntry, ShoppingItem, ShoppingListData } from './types'
export {
  addItem,
  clearAllItems,
  clearCompletedItems,
  deleteItemById,
  getData,
  getShoppingListData,
  saveData,
  updateItem,
} from './persistence'

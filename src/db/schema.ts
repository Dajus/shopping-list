import { boolean, integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core'

export const shoppingItems = pgTable('shopping_items', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  quantity: integer('quantity').notNull().default(1),
  completed: boolean('completed').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull(),
})

export const purchaseEvents = pgTable('purchase_events', {
  id: serial('id').primaryKey(),
  displayName: text('display_name').notNull(),
  normalizedName: text('normalized_name').notNull(),
  purchasedAt: timestamp('purchased_at', { withTimezone: true, mode: 'string' }).notNull(),
})

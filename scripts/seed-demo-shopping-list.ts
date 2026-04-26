/**
 * Demo seed: položky ze screenshotu (aktivní + dokončené), rok 2026.
 * Před vložením smaže existující řádky s id `seed-demo-%` (idempotentní opakování).
 *
 * Spuštění: yarn db:seed:demo
 * Vyžaduje DATABASE_URL v .env nebo .env.local (stejně jako drizzle-kit).
 */
import { resolve } from 'node:path'
import { config } from 'dotenv'
import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import { like } from 'drizzle-orm'
import { shoppingItems } from '../src/db/schema'

config({ path: resolve(process.cwd(), '.env') })
config({ path: resolve(process.cwd(), '.env.local'), override: true })

const databaseUrl = process.env.DATABASE_URL?.trim()
if (!databaseUrl) {
  console.error('Chybí DATABASE_URL. Nastavte ho v .env.local.')
  process.exit(1)
}

const db = drizzle(neon(databaseUrl), { schema: { shoppingItems } })

/** Aktivní nahoře = vyšší createdAt u stejného dne (řazení jako v aplikaci). */
const rows = [
  { id: 'seed-demo-01', name: 'Tatarka', createdAt: '2026-04-21T15:00:00.000Z', completed: false },
  { id: 'seed-demo-02', name: 'papriky, obecně zelenina', createdAt: '2026-04-21T14:30:00.000Z', completed: false },
  { id: 'seed-demo-03', name: 'Kuřecí', createdAt: '2026-04-21T14:00:00.000Z', completed: false },
  { id: 'seed-demo-04', name: 'Hořčice', createdAt: '2026-04-14T12:00:00.000Z', completed: false },
  { id: 'seed-demo-05', name: 'Cottage', createdAt: '2026-03-19T12:00:00.000Z', completed: false },
  { id: 'seed-demo-06', name: 'Káva', createdAt: '2026-03-10T12:00:00.000Z', completed: false },
  { id: 'seed-demo-07', name: 'mražená zelenina - kukuřice, fazolky', createdAt: '2026-02-24T12:00:00.000Z', completed: false },
  { id: 'seed-demo-08', name: 'čokoláda (na pečení)', createdAt: '2026-02-18T13:00:00.000Z', completed: false },
  { id: 'seed-demo-09', name: 'olej', createdAt: '2026-02-18T12:00:00.000Z', completed: false },
  { id: 'seed-demo-10', name: 'Piškot', createdAt: '2026-02-16T12:00:00.000Z', completed: false },
  { id: 'seed-demo-11', name: 'Šunka', createdAt: '2026-02-09T12:00:00.000Z', completed: false },
  { id: 'seed-demo-12', name: 'Zelenina', createdAt: '2026-02-18T11:00:00.000Z', completed: true },
  { id: 'seed-demo-13', name: 'Vločky', createdAt: '2026-02-16T11:00:00.000Z', completed: true },
  { id: 'seed-demo-14', name: 'Kefír', createdAt: '2026-02-09T11:00:00.000Z', completed: true },
  { id: 'seed-demo-15', name: 'Cibule', createdAt: '2026-01-14T12:00:00.000Z', completed: true },
  { id: 'seed-demo-16', name: 'Kuřecí pokud bude v akci', createdAt: '2026-01-12T12:00:00.000Z', completed: true },
] as const

async function main() {
  await db.delete(shoppingItems).where(like(shoppingItems.id, 'seed-demo-%'))

  await db.insert(shoppingItems).values(
    rows.map((row) => ({
      id: row.id,
      name: row.name,
      description: '',
      quantity: 1,
      completed: row.completed,
      createdAt: row.createdAt,
    })),
  )

  console.log(`Hotovo: ${rows.length} položek (id seed-demo-01 … seed-demo-16).`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})

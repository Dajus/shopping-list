import { resolve } from 'node:path'
import { config } from 'dotenv'
import { defineConfig } from 'drizzle-kit'

// drizzle-kit nenačítá .env.local sám (na rozdíl od Next.js).
// override: true — .env.local přepíše i prázdný / starý DATABASE_URL z .env nebo z shellu.
config({ path: resolve(process.cwd(), '.env') })
config({ path: resolve(process.cwd(), '.env.local'), override: true })

const databaseUrl = process.env.DATABASE_URL?.trim() ?? ''

if (!databaseUrl && process.argv.some((arg) => arg === 'push' || arg === 'migrate' || arg === 'studio')) {
  throw new Error(
    'DATABASE_URL je prázdný. Nastavte ho v souboru .env.local (drizzle nenačítá .env.example).',
  )
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: databaseUrl,
  },
})

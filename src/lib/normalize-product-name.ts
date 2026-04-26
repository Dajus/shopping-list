/** Seskupování stejného produktu napříč variantami zápisu (mezery, velikost písma). */
export function normalizeProductName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase()
}

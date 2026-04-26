import { NextResponse } from 'next/server'
import { clearAllItems } from '../persistence'

export async function DELETE() {
  try {
    await clearAllItems()
    return NextResponse.json({ message: 'Všechny položky byly smazány' })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Chyba při mazání všech položek' }, { status: 500 })
  }
}

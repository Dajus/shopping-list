import { NextResponse } from 'next/server'
import { clearCompletedItems } from '../persistence'

export async function DELETE() {
  try {
    await clearCompletedItems()
    return NextResponse.json({ message: 'Dokončené položky byly smazány' })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Chyba při mazání dokončených položek' }, { status: 500 })
  }
}

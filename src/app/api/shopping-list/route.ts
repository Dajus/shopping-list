import { NextRequest, NextResponse } from 'next/server'
import { computeShoppingStats } from '@/lib/shopping-stats'
import { addItem, deleteItemById, getShoppingListData, updateItem } from './persistence'

export async function GET() {
  try {
    const data = await getShoppingListData()
    const purchaseHistory = data.purchaseHistory ?? []
    const stats = computeShoppingStats(data.items, purchaseHistory)
    return NextResponse.json({
      ...data,
      purchaseHistory,
      stats,
    })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Chyba při získávání dat' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const newItem = await addItem({
      name: body.name,
      quantity: body.quantity || 1,
      description: body.description || '',
    })
    return NextResponse.json(newItem)
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Chyba při přidávání položky' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const updated = await updateItem(body.id, {
      name: body.name,
      description: body.description,
      quantity: body.quantity,
      completed: body.completed,
    })
    if (!updated) {
      return NextResponse.json({ message: 'Položka nenalezena' }, { status: 404 })
    }
    return NextResponse.json(updated)
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Chyba při aktualizaci položky' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ message: 'ID je povinné' }, { status: 400 })
    }

    await deleteItemById(id)
    return NextResponse.json({ message: 'Položka smazána' })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Chyba při mazání položky' }, { status: 500 })
  }
}

import { NextResponse } from 'next/server'
import { getData, saveData, ShoppingItem } from '../data-service'

// Funkce pro řazení položek - stejná jako v hlavním route.ts
function sortItems(items: ShoppingItem[]): ShoppingItem[] {
  return items.sort((a, b) => {
    // Pokud je jedna položka dokončená a druhá ne, dokončená jde dolů
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1
    }

    // Pokud mají stejný stav dokončení, řadíme podle data vytvoření (nejnovější nahoře)
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })
}

export async function DELETE() {
  try {
    const data = await getData()

    // Vymažeme pouze dokončené položky
    data.items = data.items.filter((item) => !item.completed)
    await saveData(data)

    // Vrátíme seřazená data
    const sortedData = {
      ...data,
      items: sortItems(data.items),
    }

    return NextResponse.json(sortedData)
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Chyba při mazání dokončených položek' }, { status: 500 })
  }
}

'use server'

import { db } from '@/lib/db'
import { revalidatePath } from 'next/cache'


/**
 * Adds a master product to the buyer's personal canvass list for price comparison.
 */
export async function addToCanvass(productId: string) {
  try {
    // Get session from auth
    const { cookies } = await import('next/headers')
    const cookieStore = await cookies()
    const userId = cookieStore.get('user_id')?.value
    
    if (!userId) {
      return { error: 'User not authenticated' }
    }

    // 1. Fetch or initialize the user's main canvass list
    const [lists]: any = await db.execute(
      'SELECT id FROM canvass_lists WHERE buyer_id = ? ORDER BY created_at ASC LIMIT 1',
      [userId]
    )
    
    let listId: string
    if (lists.length === 0) {
      // Generate UUID for the new list
      const { v4: uuidv4 } = await import('uuid')
      listId = uuidv4()
      
      await db.execute(
        'INSERT INTO canvass_lists (id, buyer_id, name) VALUES (?, ?, ?)',
        [listId, userId, 'My Canvass List']
      )
    } else {
      listId = lists[0].id
    }

    // 2. Add item to the list
    const [existing]: any = await db.execute(
      'SELECT id FROM canvass_items WHERE canvass_list_id = ? AND product_id = ? LIMIT 1',
      [listId, productId]
    )

    if (existing.length > 0) return { status: 'already_exists' }

    await db.execute(
      'INSERT INTO canvass_items (canvass_list_id, product_id) VALUES (?, ?)',
      [listId, productId]
    )

    revalidatePath('/')
    return { status: 'success' }
  } catch (error: any) {
    console.error('[CANVASS] Error:', error)
    return { error: error.message }
  }
}

export async function updateCanvassQuantity(itemId: string, quantity: number) {
  if (quantity <= 0) return { error: 'Quantity must be greater than 0.' }

  try {
    // Get user ID from session
    const { cookies } = await import('next/headers')
    const cookieStore = await cookies()
    const userId = cookieStore.get('user_id')?.value
    
    if (!userId) {
      return { error: 'User not authenticated' }
    }

    // Verify the item belongs to the user's canvass list
    const [items]: any = await db.execute(`
      SELECT ci.id 
      FROM canvass_items ci
      JOIN canvass_lists cl ON ci.canvass_list_id = cl.id
      WHERE ci.id = ? AND cl.buyer_id = ?
    `, [itemId, userId])

    if (items.length === 0) {
      return { error: 'Item not found or access denied' }
    }

    await db.execute(
      'UPDATE canvass_items SET quantity = ? WHERE id = ?',
      [quantity, itemId]
    )
    return { status: 'success' }
  } catch (error: any) {
    return { error: error.message }
  }
}

export async function removeFromCanvass(itemId: string) {
  try {
    await db.execute('DELETE FROM canvass_items WHERE id = ?', [itemId])
    revalidatePath('/')
    return { status: 'success' }
  } catch (error: any) {
    return { error: error.message }
  }
}

export async function clearCanvass(listId: string) {
  try {
    await db.execute('DELETE FROM canvass_items WHERE canvass_list_id = ?', [listId])
    revalidatePath('/')
    return { status: 'success' }
  } catch (error: any) {
    return { error: error.message }
  }
}

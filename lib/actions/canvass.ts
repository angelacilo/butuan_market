'use server'

import { db } from '@/lib/db'
import { revalidatePath } from 'next/cache'

// Mocking auth for now since Supabase is removed
// In a real migration, you'd use NextAuth.js or similar
async function getUserId() {
  // Return a hardcoded ID or get from session if available
  // For now, let's assume there's a buyer profile with ID 1
  return 'buyer-123' 
}

/**
 * Adds a master product to the buyer's personal canvass list for price comparison.
 */
export async function addToCanvass(productId: string) {
  try {
    const userId = await getUserId()

    // 1. Resolve the internal buyer profile ID
    const [profiles]: any = await db.execute(
      'SELECT id FROM buyer_profiles WHERE user_id = ? LIMIT 1',
      [userId]
    )
    
    const profile = profiles[0]
    if (!profile) return { error: 'Buyer profile not found.' }

    // 2. Fetch or initialize the user's main canvass list
    const [lists]: any = await db.execute(
      'SELECT id FROM canvass_lists WHERE buyer_id = ? ORDER BY created_at ASC LIMIT 1',
      [profile.id]
    )
    
    let listId: string
    if (lists.length === 0) {
      const [result]: any = await db.execute(
        'INSERT INTO canvass_lists (buyer_id, name) VALUES (?, ?)',
        [profile.id, 'My Canvass List']
      )
      listId = result.insertId
    } else {
      listId = lists[0].id
    }

    // 3. Add item to the list
    const [existing]: any = await db.execute(
      'SELECT id FROM canvass_items WHERE canvass_list_id = ? AND product_id = ? LIMIT 1',
      [listId, productId]
    )

    if (existing.length > 0) return { status: 'already_exists' }

    await db.execute(
      'INSERT INTO canvass_items (canvass_list_id, product_id, buyer_id) VALUES (?, ?, ?)',
      [listId, productId, profile.id]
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
    const userId = await getUserId()
    const [profiles]: any = await db.execute('SELECT id FROM buyer_profiles WHERE user_id = ?', [userId])
    const profile = profiles[0]
    if (!profile) return { error: 'Buyer profile not found.' }

    await db.execute(
      'UPDATE canvass_items SET quantity = ? WHERE id = ? AND buyer_id = ?',
      [quantity, itemId, profile.id]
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

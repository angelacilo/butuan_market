import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    // Get user ID from session
    const { cookies } = await import('next/headers')
    const cookieStore = await cookies()
    const userId = cookieStore.get('user_id')?.value
    
    if (!userId) {
      return NextResponse.json([])
    }

    // 1. Get list
    const [lists]: any = await db.execute('SELECT id FROM canvass_lists WHERE buyer_id = ?', [userId])
    if (lists.length === 0) return NextResponse.json([])
    const listId = lists[0].id

    // 3. Get items with product and category info
    const [items]: any = await db.execute(`
      SELECT 
        ci.id, ci.product_id, ci.quantity,
        p.name as product_name, p.unit as product_unit,
        c.name as category_name
      FROM canvass_items ci
      JOIN products p ON ci.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE ci.canvass_list_id = ?
    `, [listId])

    // 4. For each item, find cheapest price
    const itemsWithPrice = await Promise.all(items.map(async (item: any) => {
      const [listings]: any = await db.execute(`
        SELECT pl.price, m.name as market_name
        FROM price_listings pl
        JOIN markets m ON pl.market_id = m.id
        WHERE pl.product_id = ? AND pl.is_available = 1
        ORDER BY pl.price ASC
        LIMIT 1
      `, [item.product_id])

      const cheapest = listings[0] || null

      return {
        id: item.id,
        product_id: item.product_id,
        quantity: item.quantity,
        products: {
          name: item.product_name,
          unit: item.product_unit,
          categories: {
            name: item.category_name
          }
        },
        cheapest
      }
    }))

    return NextResponse.json(itemsWithPrice)
  } catch (error: any) {
    console.error('[API_CANVASS] Error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

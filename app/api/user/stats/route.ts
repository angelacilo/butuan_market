import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    // Get user ID from session
    const { cookies } = await import('next/headers')
    const cookieStore = await cookies()
    const userId = cookieStore.get('user_id')?.value
    
    if (!userId) {
      return NextResponse.json({ unreadCount: 0, canvassCount: 0 })
    }

    let unreadCount = 0
    let canvassCount = 0

    // Unread messages
    const [convs]: any = await db.execute('SELECT SUM(buyer_unread_count) as total FROM conversations WHERE buyer_id = ?', [userId])
    unreadCount = convs[0].total || 0

    // Canvass items
    const [items]: any = await db.execute(`
      SELECT COUNT(*) as total 
      FROM canvass_items ci
      JOIN canvass_lists cl ON ci.canvass_list_id = cl.id
      WHERE cl.buyer_id = ?
    `, [userId])
    canvassCount = items[0].total || 0

    return NextResponse.json({ unreadCount, canvassCount })
  } catch (error: any) {
    console.error('[API_USER_STATS] Error:', error)
    return NextResponse.json({ unreadCount: 0, canvassCount: 0, error: error.message })
  }
}

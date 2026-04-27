import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export async function GET(request: Request) {
  try {
    const session = await getSession()
    const { searchParams } = new URL(request.url)
    const buyerId = searchParams.get('buyerId')

    if (!session || session.id !== buyerId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const [conversations]: any = await db.query(
      `SELECT c.*, v.avatar_url, v.business_name
       FROM conversations c
       LEFT JOIN vendors v ON c.vendor_id = v.id
       WHERE c.buyer_id = ?
       ORDER BY c.last_message_at DESC`,
      [buyerId]
    )

    const formatted = conversations.map((c: any) => ({
      ...c,
      vendors: {
        avatar_url: c.avatar_url,
        business_name: c.business_name
      }
    }))

    return NextResponse.json(formatted)
  } catch (error) {
    console.error('[API_BUYER_CONV]', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

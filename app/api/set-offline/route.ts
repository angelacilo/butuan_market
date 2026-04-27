import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, type } = body

    if (!userId || !type) {
      return NextResponse.json(
        { error: 'Missing userId or type' },
        { status: 400 }
      )
    }

    const now = new Date().toISOString()

    if (type === 'buyer') {
      await db.query(
        'UPDATE buyer_profiles SET is_online = false, last_seen_at = ? WHERE user_id = ?',
        [now, userId]
      )
    } else if (type === 'vendor') {
      await db.query(
        'UPDATE vendors SET is_online = false, last_seen_at = ? WHERE user_id = ?',
        [now, userId]
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Set offline error:', error)
    return NextResponse.json(
      { error: 'Failed to set offline status' },
      { status: 500 }
    )
  }
}

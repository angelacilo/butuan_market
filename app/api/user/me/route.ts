import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'

export async function GET() {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ user: null, type: null, profile: null })
    }
    const userId = session.id

    // Try to identify as Vendor
    const [vendors]: any = await db.execute('SELECT * FROM vendors WHERE user_id = ?', [userId])
    if (vendors[0]) {
      return NextResponse.json({
        user: { id: userId, email: session.email },
        type: 'vendor',
        profile: vendors[0]
      })
    }

    // Try to identify as Buyer
    const [buyers]: any = await db.execute('SELECT * FROM buyer_profiles WHERE user_id = ?', [userId])
    if (buyers[0]) {
      return NextResponse.json({
        user: { id: userId, email: session.email },
        type: 'buyer',
        profile: buyers[0]
      })
    }

    // Return basic user info even without profile
    return NextResponse.json({
      user: { id: userId, email: session.email, role: session.role },
      type: 'buyer', // Default to buyer type for canvass functionality
      profile: null
    })
  } catch (error: any) {
    console.error('[API_USER_ME] Error:', error)
    return NextResponse.json({ error: 'Internal Error', details: error.message }, { status: 500 })
  }
}

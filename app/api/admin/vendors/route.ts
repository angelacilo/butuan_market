import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    const [vendors]: any = await db.query(`
      SELECT 
        v.id, v.business_name, v.owner_name, v.stall_number, 
        v.contact_number, v.is_approved, v.is_active, v.created_at,
        m.name as market_name
      FROM vendors v
      LEFT JOIN markets m ON v.market_id = m.id
      ORDER BY v.created_at DESC
    `)
    return NextResponse.json(vendors)
  } catch (error: any) {
    console.error('[API_ADMIN_VENDORS_GET]', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

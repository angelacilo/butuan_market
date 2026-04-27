import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { is_approved } = await request.json()
    const { id: vendorId } = await params

    await db.query(
      'UPDATE vendors SET is_approved = ? WHERE id = ?',
      [is_approved ? 1 : 0, vendorId]
    )

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('[API_ADMIN_VENDORS_PATCH]', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

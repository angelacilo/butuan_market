import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const vendorId = searchParams.get('vendorId');

    if (!vendorId) {
      return NextResponse.json({ error: 'Vendor ID is required' }, { status: 400 });
    }

    const [rows] = await db.query(`
      SELECT 
        c.*,
        bp.full_name as buyer_full_name,
        bp.avatar_url as buyer_avatar_url,
        bp.is_online as buyer_is_online,
        bp.last_seen_at as buyer_last_seen_at
      FROM conversations c
      JOIN buyer_profiles bp ON c.buyer_id = bp.user_id
      WHERE c.vendor_id = ?
      ORDER BY c.last_message_at DESC
    `, [vendorId]);

    // Map rows to the format expected by the frontend
    const conversations = (rows as any[]).map(row => ({
      ...row,
      buyer_profiles: {
        id: row.buyer_id,
        full_name: row.buyer_full_name,
        avatar_url: row.buyer_avatar_url,
        is_online: !!row.buyer_is_online,
        last_seen_at: row.buyer_last_seen_at
      }
    }));

    return NextResponse.json(conversations);
  } catch (error: any) {
    console.error('Vendor conversations fetch error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

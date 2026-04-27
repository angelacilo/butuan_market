import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const [rows] = await db.query(`
      SELECT 
        c.*,
        v.business_name as vendor_name,
        v.avatar_url as vendor_avatar_url
      FROM conversations c
      JOIN vendors v ON c.vendor_id = v.id
      WHERE c.buyer_id = ?
      ORDER BY c.last_message_at DESC
    `, [userId]);

    const conversations = (rows as any[]).map(row => ({
      ...row,
      vendors: {
        avatar_url: row.vendor_avatar_url
      }
    }));

    return NextResponse.json(conversations);
  } catch (error: any) {
    console.error('User conversations fetch error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const idsString = searchParams.get('ids');
    
    if (!idsString) {
      return NextResponse.json({});
    }

    const ids = idsString.split(',');
    
    const [rows] = await db.query(
      'SELECT user_id, is_online, last_seen_at FROM buyer_profiles WHERE user_id IN (?)',
      [ids]
    );

    const statusMap = (rows as any[]).reduce((acc: any, profile: any) => {
      acc[profile.user_id] = {
        is_online: !!profile.is_online,
        last_seen_at: profile.last_seen_at
      };
      return acc;
    }, {});

    return NextResponse.json(statusMap);
  } catch (error: any) {
    console.error('Presence fetch error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

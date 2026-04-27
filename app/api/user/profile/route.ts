import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { userId, full_name, contact_number, barangay, avatar_url } = body;

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    // Build update query dynamically
    const updates: string[] = [];
    const values: any[] = [];

    if (full_name !== undefined) {
      updates.push('full_name = ?');
      values.push(full_name);
    }
    if (contact_number !== undefined) {
      updates.push('contact_number = ?');
      values.push(contact_number);
    }
    if (barangay !== undefined) {
      updates.push('barangay = ?');
      values.push(barangay);
    }
    if (avatar_url !== undefined) {
      updates.push('avatar_url = ?');
      values.push(avatar_url);
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    updates.push('updated_at = NOW()');
    values.push(userId);

    const query = `UPDATE buyer_profiles SET ${updates.join(', ')} WHERE user_id = ?`;
    await db.query(query, values);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Profile update error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    await db.query('DELETE FROM buyer_profiles WHERE user_id = ?', [userId]);
    // Note: In a real app, you'd also delete from the users table and handle auth sessions

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Profile delete error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

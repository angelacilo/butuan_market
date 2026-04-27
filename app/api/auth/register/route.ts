import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { 
      email, 
      password, 
      role, 
      fullName, 
      businessName, 
      ownerName, 
      marketId, 
      stallNumber, 
      contactNumber 
    } = body;

    if (!email || !password || !role) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Check if user already exists
    const [existingUsers]: any = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existingUsers.length > 0) {
      return NextResponse.json({ error: 'User already exists' }, { status: 400 });
    }

    const userId = uuidv4();
    const profileId = uuidv4();

    // Start transaction
    const connection = await db.getConnection();
    await connection.beginTransaction();

    try {
      // 1. Create user
      await connection.query(
        'INSERT INTO users (id, email, password_hash, role) VALUES (?, ?, ?, ?)',
        [userId, email, password, role] // Password is plain text for this mock/migration
      );

      // 2. Create profile
      if (role === 'buyer') {
        await connection.query(
          'INSERT INTO buyer_profiles (id, user_id, full_name, contact_number) VALUES (?, ?, ?, ?)',
          [profileId, userId, fullName || '', contactNumber || '']
        );
      } else if (role === 'vendor') {
        await connection.query(
          'INSERT INTO vendors (id, user_id, market_id, business_name, owner_name, stall_number, contact_number, is_approved) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [profileId, userId, marketId, businessName, ownerName, stallNumber, contactNumber, true]
        );
      }

      await connection.commit();
      return NextResponse.json({ success: true, userId });
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  } catch (error: any) {
    console.error('Registration error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

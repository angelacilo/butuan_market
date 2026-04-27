import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const conversationId = searchParams.get('conversationId');
    const inquiryId = searchParams.get('inquiryId');

    if (conversationId) {
      const [rows] = await db.query(
        'SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC',
        [conversationId]
      );
      return NextResponse.json(rows);
    } 
    
    if (inquiryId) {
      // OLD SYSTEM (Backward Compatibility)
      const [inquiryData]: any = await db.query(
        'SELECT message, created_at FROM inquiries WHERE id = ?',
        [inquiryId]
      );
      
      const [threadData]: any = await db.query(
        'SELECT * FROM inquiry_messages WHERE inquiry_id = ? ORDER BY created_at ASC',
        [inquiryId]
      );

      let allMessages = [];
      if (inquiryData && inquiryData.length > 0) {
        allMessages.push({
          id: 'initial',
          inquiry_id: inquiryId,
          sender_role: 'buyer',
          content: inquiryData[0].message,
          created_at: inquiryData[0].created_at
        });
      }

      if (threadData && threadData.length > 0) {
        allMessages = [...allMessages, ...threadData];
      }

      return NextResponse.json(allMessages);
    }

    return NextResponse.json({ error: 'Conversation ID or Inquiry ID is required' }, { status: 400 });
  } catch (error: any) {
    console.error('Messages fetch error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { inquiryId, role, content } = body;

    if (!inquiryId || !role || !content) {
      return NextResponse.json({ error: 'inquiryId, role, and content are required' }, { status: 400 });
    }

    await db.query(
      'INSERT INTO inquiry_messages (inquiry_id, sender_role, content) VALUES (?, ?, ?)',
      [inquiryId, role, content]
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Messages post error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

'use server'

import { db } from '@/lib/db'
import { revalidatePath } from 'next/cache'

export async function startConversation(params: any) {
  try {
    // Get session from auth
    const { cookies } = await import('next/headers')
    const cookieStore = await cookies()
    const userId = cookieStore.get('user_id')?.value
    
    if (!userId) {
      return { error: 'User not authenticated' }
    }
    const { vendorId, listingId, productName, vendorName, marketName, price, unit, firstMessage } = params

    // 1. Check for existing conversation
    const [existing]: any = await db.execute(
      'SELECT id FROM conversations WHERE buyer_id = ? AND vendor_id = ? LIMIT 1',
      [userId, vendorId]
    )

    let conversationId: any
    if (existing.length === 0) {
      const [result]: any = await db.execute(
        `INSERT INTO conversations 
        (buyer_id, vendor_id, last_message_text) 
        VALUES (?, ?, ?)`,
        [userId, vendorId, firstMessage]
      )
      conversationId = result.insertId
    } else {
      conversationId = existing[0].id
      await db.execute(
        'UPDATE conversations SET last_message_text = ? WHERE id = ?',
        [firstMessage, conversationId]
      )
    }

    // 2. Insert message
    const inquiryData = {
      type: 'product_inquiry',
      product: { name: productName, price, unit },
      text: firstMessage
    }

    await db.execute(
      'INSERT INTO messages (conversation_id, sender_id, sender_type, content) VALUES (?, ?, ?, ?)',
      [conversationId, userId, 'buyer', JSON.stringify(inquiryData)]
    )

    revalidatePath('/user/messages')
    revalidatePath('/vendor/inquiries')

    return conversationId
  } catch (error) {
    console.error('[MESSENGER] Error:', error)
    throw error
  }
}

export async function sendMessage({ conversationId, senderType, content }: any) {
  try {
    // Get session from auth
    const { cookies } = await import('next/headers')
    const cookieStore = await cookies()
    const userId = cookieStore.get('user_id')?.value
    
    if (!userId) {
      return { error: 'User not authenticated' }
    }
    
    await db.execute(
      'INSERT INTO messages (conversation_id, sender_id, sender_type, content) VALUES (?, ?, ?, ?)',
      [conversationId, userId, senderType, content]
    )

    await db.execute(
      `UPDATE conversations SET 
        last_message_text = ?,
        ${senderType === 'buyer' ? 'vendor_unread_count = vendor_unread_count + 1' : 'buyer_unread_count = buyer_unread_count + 1'}
      WHERE id = ?`,
      [content, conversationId]
    )

    revalidatePath('/user/messages')
    revalidatePath('/vendor/inquiries')
  } catch (error) {
    console.error('[MESSENGER] Error:', error)
    throw error
  }
}

export async function markConversationRead(conversationId: string, readerType: 'buyer' | 'vendor') {
  const column = readerType === 'buyer' ? 'buyer_unread_count' : 'vendor_unread_count'
  await db.execute(`UPDATE conversations SET ${column} = 0 WHERE id = ?`, [conversationId])
  revalidatePath('/user/messages')
  revalidatePath('/vendor/inquiries')
}

export async function markMessagesDelivered(conversationId: string, senderType: 'buyer' | 'vendor') {
  await db.execute(
    "UPDATE messages SET status = 'delivered' WHERE conversation_id = ? AND sender_type = ? AND status = 'sent'",
    [conversationId, senderType]
  )
  revalidatePath('/user/messages')
  revalidatePath('/vendor/inquiries')
}

export async function markMessagesSeen(messageIds: string[]) {
  if (messageIds.length === 0) return
  await db.query("UPDATE messages SET status = 'seen' WHERE id IN (?)", [messageIds])
  revalidatePath('/user/messages')
  revalidatePath('/vendor/inquiries')
}

export async function sendVendorMessage({ conversationId, content }: any) {
  try {
    // Get vendor ID from conversation
    const [convRows]: any = await db.execute(
      'SELECT vendor_id FROM conversations WHERE id = ?',
      [conversationId]
    )
    
    if (convRows.length === 0) {
      throw new Error('Conversation not found')
    }
    
    const vendorId = convRows[0].vendor_id
    
    await db.execute(
      'INSERT INTO messages (conversation_id, sender_id, sender_type, content, status) VALUES (?, ?, ?, ?, ?)',
      [conversationId, vendorId, 'vendor', content, 'sent']
    )

    await db.execute(
      `UPDATE conversations SET 
        last_message_at = NOW(), 
        last_message_content = ?, 
        last_sender_type = 'vendor',
        buyer_unread_count = buyer_unread_count + 1
      WHERE id = ?`,
      [content, conversationId]
    )

    revalidatePath('/user/messages')
    revalidatePath('/vendor/inquiries')
  } catch (error) {
    console.error('[MESSENGER] Error:', error)
    throw error
  }
}

export async function setUserOnlineStatus(userId: string, userType: 'buyer' | 'vendor', isOnline: boolean) {
  const table = userType === 'buyer' ? 'buyer_profiles' : 'vendors'
  await db.execute(
    `UPDATE ${table} SET is_online = ?, last_seen_at = NOW() WHERE user_id = ?`,
    [isOnline ? 1 : 0, userId]
  )
  revalidatePath('/user/messages')
  revalidatePath('/vendor/inquiries')
}

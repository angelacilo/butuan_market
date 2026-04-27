import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'
import { redirect } from 'next/navigation'
import InquiriesManager from '@/components/vendor/InquiriesManager'
 
export default async function VendorInquiriesPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  const user = session
 
  // Fetch vendor id
  const [vendorRows]: any = await db.query(
    'SELECT id, user_id FROM vendors WHERE user_id = ?',
    [user.id]
  )
  const vendor = vendorRows[0]
 
  if (!vendor) redirect('/login')
 
  // Initial fetch of conversations for the vendor
  const [conversationsRows]: any = await db.query(`
    SELECT 
      c.*,
      b.id as buyer_id,
      b.full_name as buyer_full_name,
      b.contact_number as buyer_contact_number,
      b.barangay as buyer_barangay
    FROM conversations c
    JOIN buyer_profiles b ON c.buyer_id = b.id
    WHERE c.vendor_id = ?
    ORDER BY c.last_message_at DESC
  `, [vendor.id])

  const conversations = conversationsRows.map((row: any) => ({
    id: row.id,
    vendor_id: row.vendor_id,
    buyer_id: row.buyer_id,
    vendor_unread_count: row.vendor_unread_count,
    buyer_unread_count: row.buyer_unread_count,
    last_message_text: row.last_message_text,
    last_message_at: row.last_message_at,
    created_at: row.created_at,
    buyer_profiles: {
      id: row.buyer_id,
      full_name: row.buyer_full_name,
      contact_number: row.buyer_contact_number,
      barangay: row.buyer_barangay,
      avatar_url: null
    }
  }))
 
  return (
    <div className="h-full">
      <InquiriesManager initialConversations={conversations || []} vendorId={vendor.id} />
    </div>
  )
}

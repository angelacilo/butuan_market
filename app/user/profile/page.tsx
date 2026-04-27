import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'
import { redirect } from 'next/navigation'
import BuyerProfileManager from '@/components/user/BuyerProfileManager'

export default async function ProfilePage() {
  const session = await getSession()

  if (!session) {
    redirect('/login')
  }

  const [profileRows]: any = await db.query(
    'SELECT * FROM buyer_profiles WHERE user_id = ?',
    [session.id]
  )
  const profile = profileRows[0]

  if (!profile) {
    // If somehow a vendor/admin gets here, redirect them
    redirect('/')
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#050a05] pb-20 transition-colors duration-500">
      <BuyerProfileManager initialProfile={profile} userEmail={session.email ?? ''} />
    </div>
  )
}

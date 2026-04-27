import { Suspense } from 'react'
import { db } from '@/lib/db'
import RegisterForm from '@/components/auth/RegisterForm'
 
export default async function RegisterPage() {
  // Fetch active markets for the vendor registration dropdown from MySQL
  const [markets]: any = await db.query(
    'SELECT id, name FROM markets WHERE is_active = 1 ORDER BY name'
  )
 
  return (
    <div className="flex flex-col items-center justify-center p-4 w-full">
      <Suspense fallback={<div className="h-96 w-full max-w-2xl animate-pulse bg-gray-100 dark:bg-white/5 rounded-[3rem]" />}>
        <RegisterForm markets={markets || []} />
      </Suspense>
    </div>
  )
}

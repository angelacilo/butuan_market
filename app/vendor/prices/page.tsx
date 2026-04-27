import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'
import PricesManager from '@/components/vendor/PricesManager'

export const metadata = { title: 'Update Prices — Vendor Dashboard | Butuan City Market' }

export default async function VendorPricesPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  const user = session

  const [vendorRows]: any = await db.query(
    'SELECT id FROM vendors WHERE user_id = ?',
    [user.id]
  )
  const vendor = vendorRows[0]

  if (!vendor) redirect('/register')

  const [listingsRows]: any = await db.query(`
    SELECT 
      pl.id, pl.price, pl.is_available, pl.product_id,
      p.name as product_name, p.unit as product_unit,
      c.name as category_name
    FROM price_listings pl
    JOIN products p ON pl.product_id = p.id
    JOIN categories c ON p.category_id = c.id
    WHERE pl.vendor_id = ?
    ORDER BY pl.price ASC
  `, [vendor.id])

  const listings = listingsRows.map((row: any) => ({
    id: row.id,
    price: row.price,
    is_available: row.is_available,
    product_id: row.product_id,
    products: {
      name: row.product_name,
      unit: row.product_unit,
      categories: {
        name: row.category_name
      }
    }
  }))

  return (
    <div className="flex-1 overflow-y-auto p-6 sm:p-10 lg:p-14 custom-scrollbar h-full">
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <span className="text-sm font-sans font-normal text-gray-500 uppercase tracking-wide block mb-1">
            Update
          </span>
          <h1 className="text-4xl font-black text-green-700 font-serif leading-none">
            Prices
          </h1>
          <p className="text-sm text-gray-400 mt-2 font-medium">
            Manage your stall catalog and set current market rates.
          </p>
        </div>

        <PricesManager listings={(listings as any[]) ?? []} />
      </div>
    </div>
  )
}

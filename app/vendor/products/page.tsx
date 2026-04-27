import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'
import ProductsManager from '@/components/vendor/ProductsManager'

export const metadata = { title: 'Manage Products — Vendor Dashboard | Butuan City Market' }

/**
 * Vendor Products Page - Server Component
 * Handles data fetching for the current vendor's inventory and global product assets.
 */
export default async function VendorProductsPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  const user = session

  const [vendorRows]: any = await db.query(
    'SELECT id, market_id FROM vendors WHERE user_id = ?',
    [user.id]
  )
  const vendor = vendorRows[0]

  if (!vendor) redirect('/register')

  const [listingsRows]: any = await db.query(`
    SELECT 
      pl.id, pl.price, pl.is_available, pl.stock_quantity, pl.last_updated, pl.product_id,
      p.name as product_name, p.unit as product_unit, p.category_id, p.image_url as product_image_url,
      c.name as category_name
    FROM price_listings pl
    JOIN products p ON pl.product_id = p.id
    JOIN categories c ON p.category_id = c.id
    WHERE pl.vendor_id = ?
    ORDER BY pl.last_updated DESC
  `, [vendor.id])

  const listings = listingsRows.map((row: any) => ({
    ...row,
    products: {
      id: row.product_id,
      name: row.product_name,
      unit: row.product_unit,
      category_id: row.category_id,
      image_url: row.product_image_url,
      categories: { name: row.category_name }
    }
  }))

  const [allProductsRows]: any = await db.query(`
    SELECT p.id, p.name, p.unit, p.category_id, p.image_url, c.name as category_name
    FROM products p
    JOIN categories c ON p.category_id = c.id
    ORDER BY p.name
  `)

  const allProducts = allProductsRows.map((row: any) => ({
    ...row,
    categories: { name: row.category_name }
  }))

  const [categories]: any = await db.query(
    'SELECT id, name, icon FROM categories ORDER BY name'
  )

  return (
    <div className="flex-1 overflow-y-auto p-6 sm:p-10 lg:p-14 custom-scrollbar h-full">
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <span className="text-sm font-sans font-normal text-gray-500 uppercase tracking-wide block mb-1">
            Manage
          </span>
          <h1 className="text-4xl font-black text-green-700 font-serif leading-none">
            Products
          </h1>
          <p className="text-sm text-gray-400 mt-2 font-medium">
            Add new products to your stall, manage stock, and edit details.
          </p>
        </div>

        {/* Client-side manager for handling interactive product CRUD operations */}
        <ProductsManager 
          listings={(listings as any[]) ?? []}
          allProducts={(allProducts as any[]) ?? []}
          categories={(categories as any[]) ?? []}
          vendorId={vendor.id}
          marketId={vendor.market_id}
        />
      </div>
    </div>
  )
}

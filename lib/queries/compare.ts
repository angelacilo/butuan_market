import { db } from '@/lib/db'

export interface ComparisonListing {
  id: string
  price: number
  is_available: boolean
  last_updated: string
  vendor_id: string
  market_id: string
  product_id: string
  products: {
    id: string
    name: string
    unit: string
    image_url: string | null
  } | null
  vendors: {
    id: string
    business_name: string
    stall_number: string | null
    contact_number: string | null
    owner_name: string | null
  } | null
  markets: {
    id: string
    name: string
    barangay: string | null
    address: string | null
  } | null
}

export interface ProductWithCategory {
  id: string
  name: string
  unit: string
  categories: {
    name: string
  } | null
}

export async function fetchComparisonData(productId: string): Promise<ComparisonListing[]> {
  try {
    const [rows]: any = await db.query(`
      SELECT 
        pl.id, pl.price, pl.is_available, pl.last_updated, pl.vendor_id, pl.market_id, pl.product_id,
        p.name as product_name, p.unit as product_unit, p.image_url as product_image_url,
        v.business_name, v.stall_number, v.contact_number, v.owner_name,
        m.name as market_name, m.barangay as market_barangay, m.address as market_address
      FROM price_listings pl
      JOIN products p ON pl.product_id = p.id
      JOIN vendors v ON pl.vendor_id = v.id
      JOIN markets m ON pl.market_id = m.id
      WHERE pl.product_id = ?
      ORDER BY pl.price ASC
    `, [productId])

    return rows.map((row: any) => ({
      id: row.id,
      price: row.price,
      is_available: row.is_available,
      last_updated: row.last_updated,
      vendor_id: row.vendor_id,
      market_id: row.market_id,
      product_id: row.product_id,
      products: {
        id: row.product_id,
        name: row.product_name,
        unit: row.product_unit,
        image_url: row.product_image_url
      },
      vendors: {
        id: row.vendor_id,
        business_name: row.business_name,
        stall_number: row.stall_number,
        contact_number: row.contact_number,
        owner_name: row.owner_name
      },
      markets: {
        id: row.market_id,
        name: row.market_name,
        barangay: row.market_barangay,
        address: row.market_address
      }
    }))
  } catch (error) {
    console.error('Error fetching comparison data:', error)
    return []
  }
}

export async function fetchProductsWithCategories(): Promise<ProductWithCategory[]> {
  try {
    const [rows]: any = await db.query(`
      SELECT 
        p.id, p.name, p.unit, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ORDER BY p.name ASC
    `)

    return rows.map((row: any) => ({
      id: row.id,
      name: row.name,
      unit: row.unit,
      categories: row.category_name ? { name: row.category_name } : null
    }))
  } catch (error) {
    console.error('Error fetching products:', error)
    return []
  }
}

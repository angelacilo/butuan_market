import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const productId = searchParams.get('productId')

    if (!productId) {
      return NextResponse.json({ error: 'Product ID required' }, { status: 400 })
    }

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

    const listings = rows.map((row: any) => ({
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

    return NextResponse.json(listings)
  } catch (error) {
    console.error('[API_COMPARE]', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

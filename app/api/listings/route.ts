import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const marketId = searchParams.get('marketId')
    const vendorId = searchParams.get('vendorId')

    let query = `
      SELECT 
        l.id, l.price, l.is_available, l.vendor_id, l.product_id,
        p.name as product_name, p.unit as product_unit, p.image_url as product_image,
        c.name as category_name,
        v.id as v_id, v.business_name, v.stall_number, v.contact_number
      FROM price_listings l
      JOIN products p ON l.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      JOIN vendors v ON l.vendor_id = v.id
      WHERE l.is_available = true
    `
    const queryParams: any[] = []

    if (marketId) {
      query += ` AND l.market_id = ?`
      queryParams.push(marketId)
    }
    
    if (vendorId) {
      query += ` AND l.vendor_id = ?`
      queryParams.push(vendorId)
    }

    const [rows]: any = await db.query(query, queryParams)

    const formatted = rows.map((r: any) => ({
      id: r.id,
      price: Number(r.price),
      is_available: r.is_available === 1 || r.is_available === true,
      vendor_id: r.vendor_id,
      product_id: r.product_id,
      products: {
        name: r.product_name,
        unit: r.product_unit,
        image_url: r.product_image,
        categories: { name: r.category_name }
      },
      vendors: {
        id: r.v_id,
        business_name: r.business_name,
        stall_number: r.stall_number,
        contact_number: r.contact_number
      }
    }))

    return NextResponse.json(formatted)
  } catch (error: any) {
    console.error('[API_LISTINGS]', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

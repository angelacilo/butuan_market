import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: productId } = await params
    if (!productId) {
      return NextResponse.json({ error: 'Product ID required' }, { status: 400 })
    }

    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const [listings]: any = await db.query(
      'SELECT id, market_id FROM price_listings WHERE product_id = ?',
      [productId]
    )

    if (!listings || listings.length === 0) {
      return NextResponse.json([])
    }

    const listingIds = listings.map((l: any) => l.id)
    const marketIds = listings.map((l: any) => l.market_id)

    // Build listingId -> marketName map
    const listingMarketMap: Record<string, string> = {}
    
    if (marketIds.length > 0) {
      const [markets]: any = await db.query(
        `SELECT id, name FROM markets WHERE id IN (${marketIds.map(() => '?').join(',')})`,
        marketIds
      )
      
      const marketNameMap: Record<string, string> = {}
      markets.forEach((m: any) => {
        marketNameMap[m.id] = m.name
      })

      listings.forEach((l: any) => {
        listingMarketMap[l.id] = marketNameMap[l.market_id]
      })
    }

    if (listingIds.length === 0) {
      return NextResponse.json([])
    }

    const [history]: any = await db.query(
      `SELECT listing_id, price, recorded_at 
       FROM price_history 
       WHERE listing_id IN (${listingIds.map(() => '?').join(',')}) 
       AND recorded_at >= ? 
       ORDER BY recorded_at ASC`,
      [...listingIds, thirtyDaysAgo.toISOString()]
    )

    // Add market names to history response
    const enrichedHistory = history.map((h: any) => ({
      ...h,
      market_name: listingMarketMap[h.listing_id]
    }))

    return NextResponse.json(enrichedHistory)
  } catch (error) {
    console.error('[API_PRICE_HISTORY]', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

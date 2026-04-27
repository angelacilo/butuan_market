import type { Metadata } from 'next'
import Link from 'next/link'
import { db } from '@/lib/db'
import Hero from '@/components/home/Hero'
import LivePriceTicker, { type TickerItem } from '@/components/home/LivePriceTicker'
import CategoriesSection from '@/components/home/CategoriesSection'
import MarketsSection from '@/components/home/MarketsSection'
import VendorCTA from '@/components/home/VendorCTA'
import PriceSnapshotTable from '@/components/public/PriceSnapshotTable'
import type { MarketWithStats, PriceSnapshot } from '@/types'

export const metadata: Metadata = {
  title: 'Butuan City Market Information System',
  description: 'Find the best prices across all public markets in Butuan City, Agusan del Norte.',
}

export const revalidate = 60

export default async function LandingPage() {
  // Execute MySQL queries instead of Supabase
  const [
    [marketCountRow],
    [vendorCountRow],
    [productCountRow],
    [marketsData],
    [snapshot],
    [categoriesData],
  ] = await Promise.all([
    db.query('SELECT COUNT(*) as count FROM markets WHERE is_active = 1'),
    db.query('SELECT COUNT(*) as count FROM vendors WHERE is_approved = 1'),
    db.query('SELECT COUNT(*) as count FROM products'),
    db.query(`
      SELECT 
        m.id, m.name, m.barangay, m.image_url, m.is_active,
        (SELECT COUNT(*) FROM vendors v WHERE v.market_id = m.id) as vendors_count,
        (SELECT COUNT(*) FROM price_listings pl INNER JOIN vendors v ON pl.vendor_id = v.id WHERE v.market_id = m.id) as products_count
      FROM markets m
      WHERE m.is_active = 1
      ORDER BY m.name
    `),
    db.query(`
      SELECT 
        pl.id, pl.price, pl.is_available, pl.last_updated,
        p.name as product_name, p.unit as product_unit,
        v.business_name, v.stall_number,
        m.name as market_name
      FROM price_listings pl
      INNER JOIN products p ON pl.product_id = p.id
      INNER JOIN vendors v ON pl.vendor_id = v.id
      INNER JOIN markets m ON v.market_id = m.id
      WHERE pl.is_available = 1
      ORDER BY pl.price ASC
      LIMIT 5
    `),
    db.query('SELECT id, name, icon FROM categories ORDER BY name'),
  ])

  const marketCount = (marketCountRow as any)[0].count
  const vendorCount = (vendorCountRow as any)[0].count
  const productCount = (productCountRow as any)[0].count

  const markets = (marketsData as any[] || []).map((m) => ({
    id: m.id,
    name: m.name,
    barangay: m.barangay,
    image_url: m.image_url,
    is_active: !!m.is_active,
    vendors_count: m.vendors_count || 0,
    products_count: m.products_count || 0,
  })) as MarketWithStats[]

  // Fetch ticker items (last 3 updated)
  const [tickerRows]: any = await db.query(`
    SELECT pl.id, pl.price, pl.last_updated, p.name, p.unit
    FROM price_listings pl
    INNER JOIN products p ON pl.product_id = p.id
    WHERE pl.is_available = 1
    ORDER BY pl.last_updated DESC
    LIMIT 3
  `)

  const tickerIds = tickerRows.map((l: any) => l.id)
  let tickerHistories: any[] = []
  
  if (tickerIds.length > 0) {
    const [historyRows]: any = await db.query(`
      SELECT listing_id, price, recorded_at
      FROM price_history
      WHERE listing_id IN (?)
      ORDER BY recorded_at DESC
    `, [tickerIds])
    tickerHistories = historyRows
  }

  const groupedHistory = new Map<string, { price: number; recorded_at: string }[]>()
  for (const h of tickerHistories) {
    const arr = groupedHistory.get(h.listing_id) || []
    arr.push({ price: Number(h.price), recorded_at: h.recorded_at })
    groupedHistory.set(h.listing_id, arr)
  }

  const tickerItems: TickerItem[] = tickerRows.map((row: any) => {
    const current = Number(row.price)
    const hist = groupedHistory.get(row.id) || []
    let prev: number | undefined
    if (hist.length >= 2) prev = hist[1].price
    else if (hist.length === 1 && Math.abs(hist[0].price - current) > 0.001) prev = hist[0].price

    let changePct: number | null = null
    if (prev != null && prev !== 0) {
      changePct = Math.round(((current - prev) / prev) * 1000) / 10
    }

    return {
      id: row.id,
      name: row.name,
      unit: row.unit,
      price: current,
      changePct,
    }
  })

  // Transform snapshot rows to match Expected PriceSnapshot type
  const snapshotRows: PriceSnapshot[] = (snapshot as any[] || []).map((s: any) => ({
    id: s.id,
    price: s.price,
    is_available: !!s.is_available,
    last_updated: s.last_updated,
    products: { name: s.product_name, unit: s.product_unit },
    vendors: { business_name: s.business_name, stall_number: s.stall_number },
    markets: { name: s.market_name }
  })) as any

  // Fetch popular products for Hero tags
  const [popularRows]: any = await db.query(`
    SELECT DISTINCT p.name
    FROM price_listings pl
    INNER JOIN products p ON pl.product_id = p.id
    LIMIT 10
  `)
  
  const popularTags = popularRows.map((p: any) => p.name).slice(0, 4)

  // Calculate real-time insight
  let insight: { type: 'down' | 'up'; product: string; change: string; reason: string } | undefined
  const itemsWithChange = tickerItems.filter(item => item.changePct !== null)
  if (itemsWithChange.length > 0) {
    const biggestChange = itemsWithChange.reduce((prev, current) => 
      (Math.abs(current.changePct!) > Math.abs(prev.changePct!)) ? current : prev
    )
    insight = {
      type: (biggestChange.changePct! < 0) ? 'down' : 'up',
      product: biggestChange.name,
      change: `${Math.abs(biggestChange.changePct!)}%`,
      reason: `System analysis shows a ${biggestChange.changePct! < 0 ? 'notable price drop' : 'slight increase'} for ${biggestChange.name} in the latest market updates.`
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white dark:bg-[#050a05] transition-colors duration-500">
      <Hero 
        tickerItems={tickerItems.map(t => ({ name: t.name, price: t.price, unit: t.unit, change: t.changePct }))} 
        popularTags={popularTags.length > 0 ? popularTags : undefined}
        insight={insight}
      />
      <CategoriesSection />
      <MarketsSection
        markets={markets}
        showAllHref="/markets"
        showAllLabel={`Show all ${marketCount ?? markets.length} markets`}
      />
      <section className="bg-white dark:bg-[#050a05] px-6 py-16 transition-colors duration-500">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-gray-900 leading-tight">
                <span className="block text-4xl font-black text-gray-900">Price</span>
                <span className="block text-4xl font-serif italic font-medium text-green-700">Snapshot</span>
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                Lowest listed prices right now — updated from live vendor listings.
              </p>
            </div>
            <Link
              href="/compare"
              className="text-[#1b6b3e] font-black uppercase tracking-widest text-[10px] border-b-2 border-[#1b6b3e] pb-1 hover:text-green-800 transition-colors"
            >
              Full comparisons →
            </Link>
          </div>
          <PriceSnapshotTable listings={snapshotRows} />
        </div>
      </section>
      <VendorCTA />
    </div>
  )
}


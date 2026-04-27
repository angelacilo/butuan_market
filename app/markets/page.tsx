import { db } from '@/lib/db'
import { Metadata } from 'next'
import MarketsPageClient from '@/components/public/MarketsPageClient'

export const metadata: Metadata = {
  title: 'Public Markets | Butuan City Market',
  description: 'Browse all public markets in Butuan City and their available supplies.',
}

export default async function MarketsPage() {
  // Parallel fetch counts
  const [
    [marketsCountResult],
    [vendorsCountResult],
    [productsCountResult]
  ] = await Promise.all([
    db.query(`SELECT COUNT(*) as count FROM markets WHERE is_active = true`),
    db.query(`SELECT COUNT(*) as count FROM vendors WHERE is_approved = true`),
    db.query(`SELECT COUNT(*) as count FROM products`),
  ])

  const marketsCount = (marketsCountResult as any)[0]?.count || 0
  const vendorsCount = (vendorsCountResult as any)[0]?.count || 0
  const productsCount = (productsCountResult as any)[0]?.count || 0

  // Fetch market data
  const [marketsData]: any = await db.query(`
    SELECT 
      m.id, m.name, m.barangay, m.image_url, m.is_active,
      (SELECT COUNT(*) FROM vendors v WHERE v.market_id = m.id AND v.is_approved = true) as vendors_count,
      (SELECT COUNT(*) FROM price_listings pl WHERE pl.market_id = m.id AND pl.is_available = true) as products_count
    FROM markets m
    WHERE m.is_active = true
    ORDER BY m.name
  `)

  // We need distinct product names per market, which is a bit complex in one query, so we'll do a second query
  const [marketProductsData]: any = await db.query(`
    SELECT DISTINCT m.id as market_id, p.name as product_name
    FROM markets m
    JOIN price_listings pl ON m.id = pl.market_id
    JOIN products p ON pl.product_id = p.id
    WHERE m.is_active = true AND pl.is_available = true
  `)

  const productsByMarket = (marketProductsData as any[]).reduce((acc: any, row: any) => {
    if (!acc[row.market_id]) acc[row.market_id] = []
    acc[row.market_id].push(row.product_name)
    return acc
  }, {})

  const markets = (marketsData || []).map((m: any) => {
    return {
      id: m.id,
      name: m.name,
      vendors_count: m.vendors_count || 0,
      products_count: m.products_count || 0,
      image_url: m.image_url,
      product_names: productsByMarket[m.id] || [],
    }
  })

  return (
    <div className="min-h-screen bg-[#f0f7f0] dark:bg-[#050a05] transition-colors duration-500">
      <div className="max-w-7xl mx-auto px-6 sm:px-8">
        {/* HERO SECTION */}
        <section className="pt-16 pb-10 grid grid-cols-1 md:grid-cols-[55%_45%] gap-10 items-center">
          {/* Left Column */}
          <div className="flex flex-col gap-6">
            <div className="bg-green-100 border border-green-200 rounded-full px-3 py-1 self-start">
              <span className="text-[10px] font-bold tracking-widest text-green-700 uppercase">
                VERIFIED CITY PORTAL
              </span>
            </div>
            
            <h1 className="text-6xl sm:text-7xl md:text-8xl font-black tracking-tight leading-none uppercase italic font-serif">
              <span className="block text-gray-900 dark:text-white">MARKETS IN</span>
              <span className="block text-green-700 dark:text-green-500">BUTUAN CITY</span>
            </h1>

            <div className="max-w-sm space-y-2">
              <p className="text-sm sm:text-base font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] leading-relaxed">
                BROWSE ALL PUBLIC MARKETS AND THEIR AVAILABLE SUPPLIES.
              </p>
              <p className="text-sm sm:text-base font-medium text-gray-600 dark:text-gray-400 leading-relaxed">
                Real-time updates on availability and local trade flow.
              </p>
            </div>
          </div>

          {/* Right Column - Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 md:flex md:flex-row gap-4 h-fit">
            <div className="bg-white dark:bg-[#0a0f0a] rounded-2xl border border-gray-100 dark:border-white/5 px-6 py-6 shadow-sm dark:shadow-[0_0_30px_-5px_rgba(27,107,62,0.1)] flex-1 min-w-[140px] transition-all hover:-translate-y-1">
              <div className="text-4xl font-black text-green-700 dark:text-green-500 font-serif italic mb-1">
                {marketsCount || 0}
              </div>
              <div className="text-[9px] font-black tracking-[0.2em] text-gray-400 dark:text-gray-600 uppercase">
                ACTIVE MARKETS
              </div>
            </div>

            <div className="bg-white dark:bg-[#0a0f0a] rounded-2xl border border-gray-100 dark:border-white/5 px-6 py-6 shadow-sm dark:shadow-[0_0_30px_-5px_rgba(27,107,62,0.1)] flex-1 min-w-[140px] transition-all hover:-translate-y-1">
              <div className="text-4xl font-black text-green-700 dark:text-green-500 font-serif italic mb-1">
                {vendorsCount || 0}
              </div>
              <div className="text-[9px] font-black tracking-[0.2em] text-gray-400 dark:text-gray-600 uppercase">
                APPROVED VENDORS
              </div>
            </div>

            <div className="bg-white dark:bg-[#0a0f0a] rounded-2xl border border-gray-100 dark:border-white/5 px-6 py-6 shadow-sm dark:shadow-[0_0_30px_-5px_rgba(27,107,62,0.1)] flex-1 min-w-[140px] transition-all hover:-translate-y-1">
              <div className="text-4xl font-black text-green-700 dark:text-green-500 font-serif italic mb-1">
                {productsCount || 0}
              </div>
              <div className="text-[9px] font-black tracking-[0.2em] text-gray-400 dark:text-gray-600 uppercase">
                PRODUCT CATALOG
              </div>
            </div>
          </div>
        </section>

        {/* Filters and Grid */}
        <MarketsPageClient initialMarkets={markets} />
        
        {/* Padding at bottom */}
        <div className="pb-20" />
      </div>
    </div>
  )
}

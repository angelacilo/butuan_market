'use server'

import { db } from '@/lib/db'

/**
 * Aggregates public statistics for the About and landing pages.
 * Fetches real totals from Postgres and calculates a dynamic "live traffic" 
 * estimate for visual engagement.
 */
export async function getAboutStats() {
  try {
    const [vendorResult]: any = await db.query('SELECT COUNT(*) as count FROM vendors')
    const vendorCount = vendorResult?.[0]?.count || 0

    const [marketResult]: any = await db.query('SELECT COUNT(*) as count FROM markets')
    const marketCount = marketResult?.[0]?.count || 0

    const [visitorSetting]: any = await db.query('SELECT setting_value FROM system_settings WHERE setting_key = ?', ['weekly_visitors_base'])
    const baseVisitors = visitorSetting?.[0] ? parseInt(visitorSetting[0].setting_value) : 15000
    
    // Dynamic offset: Higher traffic during midday, lower at night
    const hour = new Date().getHours()
    const trafficMultiplier = Math.sin((hour / 24) * Math.PI) * 500
    const liveVisitors = Math.floor(baseVisitors + trafficMultiplier + (Math.random() * 50))

    return {
      vendors: vendorCount || 0,
      markets: marketCount || 0,
      visitors: liveVisitors
    }
  } catch (err) {
    console.error('Error fetching about stats:', err)
    return {
      vendors: 0,
      markets: 0,
      visitors: 0
    }
  }
}

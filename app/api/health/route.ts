import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const start = Date.now()
    await db.query('SELECT 1')
    const duration = Date.now() - start

    return NextResponse.json({ 
      status: 'healthy', 
      database: 'MySQL connected',
      latency: `${duration}ms`,
      timestamp: new Date().toISOString()
    })
  } catch (err: any) {
    return NextResponse.json({ 
      status: 'error', 
      message: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    }, { status: 500 })
  }
}

'use client'

import { useState, useEffect } from 'react'

interface User {
  id: string
  email: string
  role: string
}

interface Session {
  user: User | null
  type: string | null
  profile: any | null
}

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch('/api/user/me')
        if (!res.ok) {
          setSession(null)
          setLoading(false)
          return
        }
        const data = await res.json()
        setSession(data)
      } catch (error) {
        console.error('Auth check error:', error)
        setSession(null)
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [])

  return { session, loading, isAuthenticated: !!(session && session.user) }
}

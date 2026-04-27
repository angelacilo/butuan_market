'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import NextImage from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import {
  Menu,
  MessageCircle,
  LogOut,
  User as UserIcon,
  ShoppingBasket,
  Store,
  ChevronDown,
  Moon,
  Sun,
  Activity
} from 'lucide-react'
import { useTheme } from 'next-themes'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { setUserOnlineStatus } from '@/lib/actions/messenger'
import * as VisuallyHidden from '@radix-ui/react-visually-hidden'
import CanvassSheet from '../public/CanvassSheet'
import VendorAccountDropdown from '../vendor/VendorAccountDropdown'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const navLinks = [
  { name: 'Market Prices', href: '/' },
  { name: 'Vendors', href: '/markets' },
  { name: 'Price Compare', href: '/compare' },
  { name: 'About Us', href: '/about' },
]

export default function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  
  const [unreadCount, setUnreadCount] = useState(0)
  const [canvassCount, setCanvassCount] = useState(0)
  const [user, setUser] = useState<any>(null)
  const [userType, setUserType] = useState<'buyer' | 'vendor' | 'admin' | null>(null)
  const [profile, setProfile] = useState<any>(null)
  const [isCanvassOpen, setIsCanvassOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [isActive, setIsActive] = useState(false)
  const [isTogglingActive, setIsTogglingActive] = useState(false)
  const { theme, setTheme } = useTheme()

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/api/user/stats')
      if (res.ok) {
        const data = await res.json()
        setUnreadCount(data.unreadCount || 0)
        setCanvassCount(data.canvassCount || 0)
      }
    } catch (err) {
      console.error('Error fetching stats:', err)
    }
  }, [])

  const identifyUser = useCallback(async () => {
    try {
      const res = await fetch('/api/user/me')
      if (res.ok) {
        const data = await res.json()
        setUser(data.user)
        setUserType(data.type)
        setProfile(data.profile)
        if (data.user) {
          fetchStats()
        }
      }
    } catch (err) {
      console.error('Error identifying user:', err)
    } finally {
      setLoading(false)
    }
  }, [fetchStats])

  useEffect(() => {
    identifyUser()
  }, [identifyUser])

  const handleActiveStatusToggle = async (newStatus: boolean) => {
    if (!user) return
    setIsTogglingActive(true)
    try {
      await setUserOnlineStatus(user.id, 'buyer', newStatus)
      setIsActive(newStatus)
      localStorage.setItem('bcmis_buyer_active', newStatus ? 'true' : 'false')
    } catch (err) {
      console.error('Error updating online status:', err)
    } finally {
      setIsTogglingActive(false)
    }
  }

  const handleLogout = async () => {
    // Mock logout
    setUser(null)
    setUserType(null)
    setProfile(null)
    router.push('/')
    router.refresh()
  }

  const getInitials = (name: string) => {
    if (!name) return '?'
    const parts = name.split(' ')
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    return name.slice(0, 2).toUpperCase()
  }

  if (pathname.startsWith('/vendor') || pathname === '/login' || pathname === '/register') {
    return null
  }

  return (
    <>
      <header className="sticky top-0 z-50 h-20 bg-white/95 dark:bg-[#050a05]/95 backdrop-blur-3xl border-b border-gray-100 dark:border-white/5 shadow-sm dark:shadow-[0_0_30px_rgba(27,107,62,0.15)] transition-all duration-500">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-8 relative">
          <Link 
            href={userType === 'vendor' ? '/vendor/dashboard' : '/'} 
            className="font-serif text-2xl font-black text-[#1b6b3e] dark:text-green-500 tracking-tight shrink-0 italic hover:opacity-80 transition-opacity"
          >
            Butuan City Market
          </Link>

          <nav className="hidden items-center gap-10 lg:flex absolute left-1/2 -translate-x-1/2">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className={cn(
                  'text-[10px] font-black transition-all duration-300 uppercase tracking-[0.2em]',
                  pathname === link.href 
                    ? 'text-[#1b6b3e] dark:text-green-500 translate-y-[-2px]' 
                    : 'text-gray-400 dark:text-gray-500 hover:text-[#1b6b3e] dark:hover:text-green-500'
                )}
              >
                {link.name}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-8 lg:flex shrink-0">
            {userType === 'buyer' && profile ? (
              <div className="flex items-center gap-6">
                <div 
                  className="relative cursor-pointer group p-2 hover:bg-gray-50 dark:hover:bg-white/5 rounded-xl transition-all" 
                  onClick={() => window.dispatchEvent(new CustomEvent('open-chat'))}
                >
                  <MessageCircle className="w-5 h-5 text-gray-400 dark:text-gray-500 group-hover:text-green-700 dark:group-hover:text-green-500 transition-colors" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[20px] h-5 bg-red-500 text-white text-[9px] font-black rounded-full flex items-center justify-center border-2 border-white dark:border-[#050a05] shadow-lg shadow-red-900/20 px-1">
                      {unreadCount}
                    </span>
                  )}
                </div>

                <div 
                  className="relative cursor-pointer group p-2 hover:bg-gray-50 dark:hover:bg-white/5 rounded-xl transition-all" 
                  onClick={() => setIsCanvassOpen(true)}
                >
                  <ShoppingBasket className="w-5 h-5 text-gray-400 dark:text-gray-500 group-hover:text-green-700 dark:group-hover:text-green-500 transition-colors" />
                  {canvassCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-green-700 dark:bg-green-600 text-white text-[9px] font-black rounded-full flex items-center justify-center border-2 border-white dark:border-[#050a05] shadow-lg shadow-green-900/20">
                      {canvassCount}
                    </span>
                  )}
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <div className="flex items-center gap-3 cursor-pointer group pl-4 border-l border-gray-100 dark:border-white/10">
                      <div className="w-10 h-10 rounded-2xl bg-[#1b6b3e] dark:bg-green-600 text-white flex items-center justify-center text-xs font-black shadow-lg shadow-green-900/20 active:scale-95 transition-all group-hover:rotate-3">
                        {getInitials(profile.full_name)}
                      </div>
                      <ChevronDown className="w-3 h-3 text-gray-300 dark:text-gray-600 transition-transform group-data-[state=open]:rotate-180" />
                    </div>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-64 p-2 rounded-[2rem] border-gray-100 dark:border-white/10 bg-white dark:bg-[#0a0f0a] backdrop-blur-3xl shadow-2xl dark:shadow-[0_0_50px_rgba(27,107,62,0.2)] mt-4" align="end">
                    <DropdownMenuLabel className="p-4 bg-gray-50/50 dark:bg-white/[0.02] rounded-2xl border border-gray-100 dark:border-white/5 mb-2">
                      <p className="text-xs font-black text-gray-900 dark:text-white leading-none mb-1">{profile.full_name}</p>
                      <p className="text-[9px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-[0.2em] truncate mb-2">{user?.email}</p>
                    </DropdownMenuLabel>
                    <div className="space-y-1">
                      <Link href="/user/profile">
                        <DropdownMenuItem className="rounded-xl h-11 px-3 cursor-pointer group hover:bg-green-50 dark:hover:bg-green-500/10 transition-colors">
                          <UserIcon className="w-4 h-4 mr-3 text-gray-400 dark:text-gray-500 group-hover:text-[#1b6b3e] dark:group-hover:text-green-500 transition-colors" />
                          <span className="text-xs font-bold text-gray-600 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white transition-colors">Profile Settings</span>
                        </DropdownMenuItem>
                      </Link>
                      <DropdownMenuSeparator className="my-2 bg-gray-50 dark:bg-white/5" />
                      <DropdownMenuItem 
                        className="rounded-xl h-11 px-3 cursor-pointer group flex items-center justify-between hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
                        onSelect={(e) => e.preventDefault()}
                      >
                        <div className="flex items-center">
                          <Activity className={cn("w-4 h-4 mr-3 transition-colors", isActive ? "text-green-500" : "text-gray-400 dark:text-gray-600")} />
                          <span className="text-xs font-bold text-gray-600 dark:text-gray-300">Active Status</span>
                        </div>
                        <div 
                          onClick={() => !isTogglingActive && handleActiveStatusToggle(!isActive)}
                          className={cn(
                            "w-8 h-4 rounded-full transition-all relative border cursor-pointer shadow-inner",
                            isActive ? "bg-green-600 border-green-700" : "bg-gray-200 dark:bg-white/5 border-gray-300 dark:border-white/10",
                          )}
                        >
                          <div className={cn(
                            "absolute top-0.5 w-2.5 h-2.5 rounded-full bg-white transition-all shadow-sm",
                            isActive ? "right-0.5" : "left-0.5"
                          )} />
                        </div>
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        className="rounded-xl h-11 px-3 cursor-pointer group flex items-center justify-between hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
                        onSelect={(e) => {
                          e.preventDefault()
                          setTheme(theme === 'dark' ? 'light' : 'dark')
                        }}
                      >
                        <div className="flex items-center">
                          {theme === 'dark' ? <Moon className="w-4 h-4 mr-3 text-amber-500" /> : <Sun className="w-4 h-4 mr-3 text-indigo-500" />}
                          <span className="text-xs font-bold text-gray-600 dark:text-gray-300">{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
                        </div>
                        <div className={cn("w-8 h-4 rounded-full transition-all relative border cursor-pointer shadow-inner", theme === 'dark' ? "bg-[#1b6b3e] border-[#1b6b3e]" : "bg-gray-200 dark:bg-white/5 border-gray-300 dark:border-white/10")}>
                          <div className={cn("absolute top-0.5 w-2.5 h-2.5 rounded-full bg-white transition-all shadow-sm", theme === 'dark' ? "right-0.5" : "left-0.5")} />
                        </div>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="my-2 bg-gray-50 dark:bg-white/5" />
                      <DropdownMenuItem
                        onClick={handleLogout}
                        className="rounded-xl h-11 px-3 cursor-pointer group focus:bg-red-50 dark:focus:bg-red-950/20 text-red-600 dark:text-red-500 transition-colors"
                      >
                        <LogOut className="w-4 h-4 mr-3" />
                        <span className="text-xs font-black uppercase tracking-widest">Sign Out</span>
                      </DropdownMenuItem>
                    </div>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : userType === 'vendor' ? (
              <div className="flex items-center gap-6">
                <Link href="/vendor/dashboard" className="p-2 hover:bg-gray-50 dark:hover:bg-white/5 rounded-xl transition-all group cursor-pointer">
                  <Store className="w-5 h-5 text-gray-400 dark:text-gray-500 group-hover:text-green-700 dark:group-hover:text-green-500 transition-colors" />
                </Link>
                <VendorAccountDropdown vendor={profile} trigger={
                  <div className="flex items-center gap-3 group pl-4 border-l border-gray-100 dark:border-white/10 cursor-pointer">
                    <div className="w-10 h-10 rounded-full bg-[#1b6b3e] dark:bg-green-600 text-white flex items-center justify-center text-xs font-black shadow-lg shadow-green-900/10 active:scale-95 transition-all group-hover:rotate-3 overflow-hidden relative">
                      {profile?.avatar_url ? <NextImage src={profile.avatar_url} alt="Profile" fill className="object-cover" /> : getInitials(profile?.owner_name || 'Vendor')}
                    </div>
                  </div>
                } />
              </div>
            ) : !loading && (
              <div className="flex items-center gap-3">
                <Button asChild variant="ghost" className="h-11 px-6 rounded-2xl text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400 hover:text-[#1b6b3e] dark:hover:text-green-500 hover:bg-[#1b6b3e]/5 dark:hover:bg-green-500/10 transition-all">
                  <Link href="/login">Sign In</Link>
                </Button>
                <Button asChild className="h-11 px-8 rounded-2xl bg-[#1b6b3e] dark:bg-[#1b6b3e] hover:bg-[#155430] text-white text-[10px] font-black uppercase tracking-widest shadow-lg shadow-green-900/10 transition-all active:scale-95">
                  <Link href="/register">Join Network</Link>
                </Button>
              </div>
            )}
          </div>

          <div className="lg:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="h-11 w-11 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10">
                  <Menu className="w-5 h-5 text-[#1b6b3e] dark:text-green-500" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[85%] sm:w-80 border-none bg-white dark:bg-[#050a05] p-0">
                <VisuallyHidden.Root>
                  <SheetTitle>Mobile Menu</SheetTitle>
                  <SheetDescription>Main navigation links for Butuan City Market.</SheetDescription>
                </VisuallyHidden.Root>
                <div className="p-8 flex flex-col h-full">
                  <nav className="flex flex-col gap-4 flex-1">
                    {navLinks.map(link => (
                      <Link key={link.name} href={link.href} className={cn("flex items-center justify-between py-4 px-6 rounded-2xl text-xs font-black uppercase tracking-widest transition-all", pathname === link.href ? "bg-green-50 dark:bg-green-500/10 text-[#1b6b3e] dark:text-green-500" : "text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/5")}>
                        {link.name}
                      </Link>
                    ))}
                  </nav>
                  <div className="mt-auto pt-8 border-t border-gray-100 dark:border-white/5">
                    {!user ? (
                      <div className="flex flex-col gap-3">
                        <Button asChild variant="outline" className="w-full h-14 rounded-2xl text-xs font-black uppercase tracking-widest border-gray-100 dark:border-white/10 dark:text-white">
                          <Link href="/login" className="w-full">Sign In</Link>
                        </Button>
                        <Button asChild className="w-full h-14 rounded-2xl bg-[#1b6b3e] text-white text-xs font-black uppercase tracking-widest">
                          <Link href="/register" className="w-full">Join Network</Link>
                        </Button>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3">
                        <Button asChild className="w-full h-14 rounded-2xl bg-[#1b6b3e] text-white text-xs font-black uppercase tracking-widest">
                          <Link href={userType === 'vendor' ? '/vendor/dashboard' : '/user/profile'} className="w-full">Dashboard</Link>
                        </Button>
                        <Button variant="ghost" onClick={handleLogout} className="w-full h-14 rounded-2xl text-xs font-black uppercase tracking-widest text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10">
                          <LogOut className="w-4 h-4 mr-3" /> Sign Out
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {userType === 'buyer' && (
        <CanvassSheet open={isCanvassOpen} onOpenChange={setIsCanvassOpen} />
      )}
    </>
  )
}

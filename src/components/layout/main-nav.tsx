'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Home, User as UserIcon, LogOut, Bell } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import type { Profile } from '@/types/database'

interface Props {
  profile: Profile
}

const navItems = [
  { href: '/clubs', label: '동아리', icon: Home },
  { href: '/mypage', label: '마이페이지', icon: UserIcon },
]

export default function MainNav({ profile }: Props) {
  const pathname = usePathname()
  const router = useRouter()

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <>
      {/* Desktop Header */}
      <header className="hidden md:block border-b bg-white sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/clubs" className="flex items-center gap-2 font-bold text-xl text-green-700">
            🏫 개신클럽
          </Link>
          <nav className="flex items-center gap-6">
            {navItems.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={`text-sm font-medium transition-colors hover:text-green-700 ${pathname.startsWith(href) ? 'text-green-700' : 'text-muted-foreground'}`}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Avatar className="h-8 w-8">
              <AvatarFallback>{profile.name.slice(0, 1)}</AvatarFallback>
            </Avatar>
            <span className="text-sm font-medium">{profile.name}</span>
            <Button variant="ghost" size="sm" onClick={handleLogout} className="text-muted-foreground gap-1">
              <LogOut className="h-4 w-4" />
              로그아웃
            </Button>
          </div>
        </div>
      </header>

      {/* Mobile Header */}
      <header className="md:hidden border-b bg-white sticky top-0 z-40">
        <div className="px-4 h-14 flex items-center justify-between">
          <Link href="/clubs" className="font-bold text-lg text-green-700">🏫 개신클럽</Link>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon"><Bell className="h-5 w-5" /></Button>
            <Avatar className="h-8 w-8">
              <AvatarFallback>{profile.name.slice(0, 1)}</AvatarFallback>
            </Avatar>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t z-40">
        <div className="flex">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex-1 flex flex-col items-center gap-1 py-2 text-xs transition-colors ${pathname.startsWith(href) ? 'text-green-700' : 'text-muted-foreground'}`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          ))}
          <button
            onClick={handleLogout}
            className="flex-1 flex flex-col items-center gap-1 py-2 text-xs text-muted-foreground"
          >
            <LogOut className="h-5 w-5" />
            로그아웃
          </button>
        </div>
      </nav>
    </>
  )
}

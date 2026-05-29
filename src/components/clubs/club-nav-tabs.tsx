'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const tabs = [
  { href: '', label: '홈' },
  { href: '/board', label: '게시판' },
  { href: '/chat', label: '채팅' },
  { href: '/calendar', label: '일정' },
  { href: '/gallery', label: '갤러리' },
  { href: '/dues', label: '회비' },
  { href: '/members', label: '회원' },
]

export default function ClubNavTabs({ clubId }: { clubId: string }) {
  const pathname = usePathname()

  return (
    <div className="overflow-x-auto">
      <div className="flex gap-1 bg-muted p-1 rounded-lg w-max min-w-full">
        {tabs.map(({ href, label }) => {
          const fullHref = `/clubs/${clubId}${href}`
          const isActive = href === ''
            ? pathname === `/clubs/${clubId}`
            : pathname.startsWith(fullHref)

          return (
            <Link
              key={href}
              href={fullHref}
              className={`px-3 py-1.5 text-xs rounded-md whitespace-nowrap transition-colors font-medium ${
                isActive
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {label}
            </Link>
          )
        })}
      </div>
    </div>
  )
}

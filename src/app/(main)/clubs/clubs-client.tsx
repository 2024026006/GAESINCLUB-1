'use client'

import { useState, useTransition, useCallback } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { Search, Plus, Users } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { Club } from '@/types/database'
import { CLUB_CATEGORIES, RECRUIT_STATUS_LABELS } from '@/lib/constants'
import CreateClubDialog from '@/components/clubs/create-club-dialog'

interface Props {
  clubs: Club[]
  currentCategory: string
  currentQuery: string
}

const ALL_CATEGORIES = ['전체', ...CLUB_CATEGORIES]

export default function ClubsClient({ clubs, currentCategory, currentQuery }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const [, startTransition] = useTransition()
  const [query, setQuery] = useState(currentQuery)
  const [showCreate, setShowCreate] = useState(false)
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null)

  const updateURL = useCallback((category: string, q: string) => {
    const params = new URLSearchParams()
    if (category !== '전체') params.set('category', category)
    if (q) params.set('q', q)
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`)
    })
  }, [router, pathname])

  function handleSearch(value: string) {
    setQuery(value)
    if (debounceTimer) clearTimeout(debounceTimer)
    const timer = setTimeout(() => updateURL(currentCategory, value), 300)
    setDebounceTimer(timer)
  }

  function handleCategoryChange(category: string | null) {
    updateURL(category ?? '전체', query)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">동아리 탐색</h1>
          <p className="text-muted-foreground text-sm">충북대학교 중앙동아리 {clubs.length}개</p>
        </div>
        <Button onClick={() => setShowCreate(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          동아리 개설
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="동아리 이름으로 검색..."
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      <Tabs value={currentCategory} onValueChange={handleCategoryChange}>
        <TabsList className="w-full overflow-x-auto flex-nowrap justify-start h-auto p-1 gap-1">
          {ALL_CATEGORIES.map((cat) => (
            <TabsTrigger key={cat} value={cat} className="text-xs shrink-0">
              {cat}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {clubs.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <div className="text-4xl mb-4">🔍</div>
          <p>검색 결과가 없습니다</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {clubs.map((club) => (
            <Link key={club.id} href={`/clubs/${club.id}`}>
              <Card className="h-full hover:shadow-md transition-shadow cursor-pointer">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base line-clamp-1">{club.name}</CardTitle>
                    <Badge variant={club.recruit_status === 'open' ? 'default' : 'secondary'} className="shrink-0 text-xs">
                      {RECRUIT_STATUS_LABELS[club.recruit_status]}
                    </Badge>
                  </div>
                  <Badge variant="outline" className="w-fit text-xs">{club.category}</Badge>
                </CardHeader>
                <CardContent>
                  <CardDescription className="line-clamp-2 mb-3">{club.tagline}</CardDescription>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Users className="h-3.5 w-3.5" />
                    <span>{club.member_count}명</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <CreateClubDialog open={showCreate} onOpenChange={setShowCreate} />
    </div>
  )
}

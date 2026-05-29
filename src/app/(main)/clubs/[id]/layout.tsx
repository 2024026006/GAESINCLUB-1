import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Badge } from '@/components/ui/badge'
import ClubNavTabs from '@/components/clubs/club-nav-tabs'

interface Props {
  children: React.ReactNode
  params: Promise<{ id: string }>
}


export default async function ClubLayout({ children, params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: club } = await supabase.from('clubs').select('*').eq('id', id).single()
  if (!club) notFound()

  const { data: membership } = await supabase
    .from('club_members')
    .select('role')
    .eq('club_id', id)
    .eq('user_id', user.id)
    .single()

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl p-6 border">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-xl font-bold">{club.name}</h1>
              <Badge variant={club.recruit_status === 'open' ? 'default' : 'secondary'}>
                {club.recruit_status === 'open' ? '모집 중' : '마감'}
              </Badge>
            </div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="outline">{club.category}</Badge>
              {membership && (
                <Badge variant="secondary">
                  {membership.role === 'president' ? '방장' : membership.role === 'staff' ? '임원' : '부원'}
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">{club.tagline}</p>
          </div>
          <div className="text-right text-sm text-muted-foreground">
            <div className="font-medium text-lg text-foreground">{club.member_count}명</div>
            <div>회원</div>
          </div>
        </div>
      </div>

      <ClubNavTabs clubId={id} />

      {children}
    </div>
  )
}

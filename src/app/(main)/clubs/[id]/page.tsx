import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import JoinRequestDialog from '@/components/clubs/join-request-dialog'
import { Users, CalendarDays } from 'lucide-react'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'

export default async function ClubDetailPage({ params }: { params: Promise<{ id: string }> }) {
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

  const { data: pendingRequest } = await supabase
    .from('join_requests')
    .select('status')
    .eq('club_id', id)
    .eq('user_id', user.id)
    .eq('status', 'pending')
    .single()

  const isMember = !!membership
  const isPending = !!pendingRequest

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>동아리 소개</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{club.description}</p>
          <Separator />
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span>현재 인원: <strong>{club.member_count}명</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
              <span>개설일: <strong>{format(new Date(club.created_at), 'yyyy.MM.dd', { locale: ko })}</strong></span>
            </div>
          </div>
        </CardContent>
      </Card>

      {!isMember && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="font-medium text-green-800">이 동아리에 가입하시겠어요?</p>
            <p className="text-sm text-green-600">가입 신청 후 방장 승인을 기다려주세요</p>
          </div>
          {isPending ? (
            <Button variant="outline" disabled>신청 완료</Button>
          ) : (
            <JoinRequestDialog clubId={id} clubName={club.name} />
          )}
        </div>
      )}
    </div>
  )
}

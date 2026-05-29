'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { MEMBER_ROLE_LABELS, MEMBER_STATUS_LABELS } from '@/lib/constants'
import { FileText, MessageSquare, CalendarCheck, Users, Star } from 'lucide-react'
import type { Profile, ActivityLog, MemberRole } from '@/types/database'

const profileSchema = z.object({
  name: z.string().min(2),
  contact: z.string().regex(/^01[0-9]-\d{4}-\d{4}$/),
  status: z.enum(['enrolled', 'leave', 'graduated']),
})

type ProfileFormData = z.infer<typeof profileSchema>

const activityIcons: Record<string, React.ReactNode> = {
  post: <FileText className="h-4 w-4 text-blue-500" />,
  comment: <MessageSquare className="h-4 w-4 text-green-500" />,
  event_vote: <CalendarCheck className="h-4 w-4 text-purple-500" />,
  join: <Users className="h-4 w-4 text-orange-500" />,
}

const activityLabels: Record<string, string> = {
  post: '게시글 작성',
  comment: '댓글 작성',
  event_vote: '행사 참여',
  join: '동아리 가입',
}

interface MembershipWithClub {
  club_id: string
  user_id: string
  role: MemberRole
  joined_at: string
  clubs: { id: string; name: string; category: string; member_count: number; recruit_status: string } | null
}

interface Props {
  profile: Profile
  memberships: MembershipWithClub[]
  logs: ActivityLog[]
}

export default function MyPageClient({ profile, memberships, logs }: Props) {
  const router = useRouter()
  const [showEdit, setShowEdit] = useState(false)
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, setValue, formState: { errors } } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: profile.name, contact: profile.contact, status: profile.status },
  })

  async function onSubmit(data: ProfileFormData) {
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.from('profiles').update(data).eq('id', profile.id)
    if (error) { toast.error(error.message); setLoading(false); return }
    toast.success('프로필이 수정되었습니다')
    setShowEdit(false)
    setLoading(false)
    router.refresh()
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarFallback className="text-2xl">{profile.name.slice(0, 1)}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold">{profile.name}</h2>
                <Badge variant="outline">{MEMBER_STATUS_LABELS[profile.status]}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{profile.student_id} · {profile.department}</p>
              <p className="text-sm text-muted-foreground">{profile.contact}</p>
            </div>
            <div className="text-center">
              <div className="flex items-center gap-1 text-yellow-500">
                <Star className="h-4 w-4 fill-current" />
                <span className="font-bold">{profile.point}</span>
              </div>
              <p className="text-xs text-muted-foreground">포인트</p>
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <Button size="sm" variant="outline" onClick={() => setShowEdit(true)}>프로필 수정</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">소속 동아리 ({memberships.length}개)</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {memberships.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">아직 가입한 동아리가 없습니다</p>
          ) : (
            memberships.map((m) => (
              <Link key={m.club_id} href={`/clubs/${m.clubs?.id}`}>
                <div className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 transition-colors">
                  <div>
                    <span className="font-medium text-sm">{m.clubs?.name}</span>
                    <Badge variant="outline" className="ml-2 text-xs">{m.clubs?.category}</Badge>
                  </div>
                  <Badge variant="secondary" className="text-xs">{MEMBER_ROLE_LABELS[m.role]}</Badge>
                </div>
              </Link>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">최근 활동</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">아직 활동 이력이 없습니다</p>
          ) : (
            logs.map((log, i) => (
              <div key={log.id}>
                {i > 0 && <Separator />}
                <div className="flex items-center gap-3 py-2">
                  {activityIcons[log.type] ?? <Star className="h-4 w-4" />}
                  <span className="flex-1 text-sm">{activityLabels[log.type] ?? log.type}</span>
                  <span className="text-xs font-medium text-yellow-600">+{log.point}pt</span>
                  <span className="text-xs text-muted-foreground">{new Date(log.created_at).toLocaleDateString('ko-KR')}</span>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Dialog open={showEdit} onOpenChange={setShowEdit}>
        <DialogContent>
          <DialogHeader><DialogTitle>프로필 수정</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>이름</Label>
              <Input {...register('name')} />
              {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>연락처</Label>
              <Input {...register('contact')} />
              {errors.contact && <p className="text-sm text-red-500">{errors.contact.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>재학 상태</Label>
              <Select defaultValue={profile.status} onValueChange={(v: string | null) => { if (v) setValue('status', v as 'enrolled' | 'leave' | 'graduated') }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="enrolled">재학</SelectItem>
                  <SelectItem value="leave">휴학</SelectItem>
                  <SelectItem value="graduated">졸업</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setShowEdit(false)}>취소</Button>
              <Button type="submit" disabled={loading}>{loading ? '저장 중...' : '저장'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

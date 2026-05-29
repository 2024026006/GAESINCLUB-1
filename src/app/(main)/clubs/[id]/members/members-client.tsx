'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { MEMBER_ROLE_LABELS, MEMBER_STATUS_LABELS } from '@/lib/constants'
import type { MemberRole } from '@/types/database'

interface MemberWithProfile {
  club_id: string
  user_id: string
  role: MemberRole
  joined_at: string
  profiles: { name: string; student_id: string; department: string; status: string; avatar_url: string | null } | null
}

interface RequestWithProfile {
  id: string
  user_id: string
  club_id: string
  message: string | null
  status: string
  requested_at: string
  profiles: { name: string; student_id: string; department: string; contact: string } | null
}

interface Props {
  clubId: string
  members: MemberWithProfile[]
  requests: RequestWithProfile[]
  myRole: MemberRole | null
  userId: string
}

export default function MembersClient({ clubId, members: initialMembers, requests: initialRequests, myRole, userId }: Props) {
  const router = useRouter()
  const [members, setMembers] = useState(initialMembers)
  const [requests, setRequests] = useState(initialRequests)
  const isStaff = myRole === 'staff' || myRole === 'president'
  const isPresident = myRole === 'president'

  async function handleRequest(requestId: string, userId: string, action: 'approved' | 'rejected') {
    const supabase = createClient()
    const { error } = await supabase
      .from('join_requests')
      .update({ status: action })
      .eq('id', requestId)

    if (error) { toast.error(error.message); return }

    if (action === 'approved') {
      await supabase.from('club_members').insert({ club_id: clubId, user_id: userId, role: 'member' })
    }

    setRequests((r) => r.filter((req) => req.id !== requestId))
    toast.success(action === 'approved' ? '승인되었습니다' : '거절되었습니다')
    router.refresh()
  }

  async function handleRoleChange(targetUserId: string, newRole: MemberRole) {
    const supabase = createClient()
    const { error } = await supabase
      .from('club_members')
      .update({ role: newRole })
      .eq('club_id', clubId)
      .eq('user_id', targetUserId)

    if (error) { toast.error(error.message); return }
    setMembers((m) => m.map((mem) => mem.user_id === targetUserId ? { ...mem, role: newRole } : mem))
    toast.success('역할이 변경되었습니다')
  }

  return (
    <div className="space-y-6">
      {isStaff && requests.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">가입 신청 {requests.length}건</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {requests.map((req) => (
              <div key={req.id} className="border rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">{req.profiles?.name}</p>
                    <p className="text-xs text-muted-foreground">{req.profiles?.student_id} · {req.profiles?.department}</p>
                    <p className="text-xs text-muted-foreground">{req.profiles?.contact}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">{format(new Date(req.requested_at), 'MM.dd', { locale: ko })}</p>
                </div>
                {req.message && <p className="text-xs bg-gray-50 p-2 rounded">{req.message}</p>}
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleRequest(req.id, req.user_id, 'approved')}>승인</Button>
                  <Button size="sm" variant="outline" onClick={() => handleRequest(req.id, req.user_id, 'rejected')}>거절</Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">회원 목록 ({members.length}명)</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {members.map((member, i) => (
            <div key={member.user_id}>
              {i > 0 && <Separator />}
              <div className="flex items-center gap-3 py-2">
                <Avatar className="h-9 w-9">
                  <AvatarFallback>{member.profiles?.name.slice(0, 1)}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{member.profiles?.name}</span>
                    <Badge variant="outline" className="text-xs">{MEMBER_ROLE_LABELS[member.role]}</Badge>
                    <Badge variant="secondary" className="text-xs">{MEMBER_STATUS_LABELS[member.profiles?.status as 'enrolled' | 'leave' | 'graduated' ?? 'enrolled']}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{member.profiles?.student_id} · {member.profiles?.department}</p>
                </div>
                {isPresident && member.user_id !== userId && (
                  <Select value={member.role} onValueChange={(v: string | null) => { if (v) handleRoleChange(member.user_id, v as MemberRole) }}>
                    <SelectTrigger className="w-24 h-7 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="member">부원</SelectItem>
                      <SelectItem value="staff">임원</SelectItem>
                      <SelectItem value="president">방장</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

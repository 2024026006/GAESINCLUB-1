'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'
import { Plus, MapPin, CalendarDays, Users } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { MemberRole } from '@/types/database'

const eventSchema = z.object({
  title: z.string().min(1, '제목을 입력하세요'),
  description: z.string().optional(),
  start_at: z.string().min(1, '시작 일시를 입력하세요'),
  end_at: z.string().min(1, '종료 일시를 입력하세요'),
  location: z.string().optional(),
})

type EventFormData = z.infer<typeof eventSchema>

interface EventWithVotes {
  id: string
  club_id: string
  title: string
  description: string | null
  start_at: string
  end_at: string
  location: string | null
  is_recurring: boolean
  created_at: string
  event_votes: { user_id: string; vote: string }[]
}

interface Props {
  clubId: string
  events: EventWithVotes[]
  userId: string
  myRole: MemberRole | null
}

const voteLabels = { attend: '참석', absent: '불참', undecided: '미정' } as const

export default function CalendarClient({ clubId, events: initialEvents, userId, myRole }: Props) {
  const [events, setEvents] = useState(initialEvents)
  const [showCreate, setShowCreate] = useState(false)
  const [loading, setLoading] = useState(false)
  const isStaff = myRole === 'staff' || myRole === 'president'

  const { register, handleSubmit, reset, formState: { errors } } = useForm<EventFormData>({
    resolver: zodResolver(eventSchema),
  })

  async function onSubmit(data: EventFormData) {
    setLoading(true)
    const supabase = createClient()
    const { data: event, error } = await supabase
      .from('events')
      .insert({ ...data, club_id: clubId })
      .select(`*, event_votes(user_id, vote)`)
      .single()

    if (error) { toast.error(error.message); setLoading(false); return }
    setEvents((prev) => [...prev, event])
    reset()
    setShowCreate(false)
    toast.success('행사가 등록되었습니다')
    setLoading(false)
  }

  async function handleVote(eventId: string, vote: 'attend' | 'absent' | 'undecided') {
    const supabase = createClient()
    const { error } = await supabase
      .from('event_votes')
      .upsert({ event_id: eventId, user_id: userId, vote })

    if (error) { toast.error(error.message); return }
    setEvents((evs) => evs.map((ev) => {
      if (ev.id !== eventId) return ev
      const others = ev.event_votes.filter((v) => v.user_id !== userId)
      return { ...ev, event_votes: [...others, { user_id: userId, vote }] }
    }))
    toast.success('투표가 완료되었습니다')
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">행사 일정</h2>
        {isStaff && (
          <Button size="sm" onClick={() => setShowCreate(true)} className="gap-1">
            <Plus className="h-4 w-4" />행사 등록
          </Button>
        )}
      </div>

      {events.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <CalendarDays className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p>등록된 행사가 없습니다</p>
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((event) => {
            const myVote = event.event_votes.find((v) => v.user_id === userId)?.vote
            const attendCount = event.event_votes.filter((v) => v.vote === 'attend').length
            const absentCount = event.event_votes.filter((v) => v.vote === 'absent').length
            const undecidedCount = event.event_votes.filter((v) => v.vote === 'undecided').length

            return (
              <Card key={event.id}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{event.title}</CardTitle>
                  <div className="space-y-1 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {format(new Date(event.start_at), 'MM월 dd일 HH:mm', { locale: ko })}
                      {' ~ '}
                      {format(new Date(event.end_at), 'HH:mm', { locale: ko })}
                    </div>
                    {event.location && (
                      <div className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {event.location}
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {event.description && <p className="text-sm">{event.description}</p>}
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">
                      참석 {attendCount} · 불참 {absentCount} · 미정 {undecidedCount}
                    </span>
                  </div>
                  {myRole && (
                    <div className="flex gap-2">
                      {(['attend', 'absent', 'undecided'] as const).map((v) => (
                        <Button
                          key={v}
                          size="sm"
                          variant={myVote === v ? 'default' : 'outline'}
                          onClick={() => handleVote(event.id, v)}
                          className="text-xs"
                        >
                          {voteLabels[v]}
                        </Button>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader><DialogTitle>행사 등록</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>제목</Label>
              <Input placeholder="행사 제목" {...register('title')} />
              {errors.title && <p className="text-sm text-red-500">{errors.title.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>시작</Label>
                <Input type="datetime-local" {...register('start_at')} />
                {errors.start_at && <p className="text-sm text-red-500">{errors.start_at.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>종료</Label>
                <Input type="datetime-local" {...register('end_at')} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>장소 (선택)</Label>
              <Input placeholder="장소를 입력하세요" {...register('location')} />
            </div>
            <div className="space-y-2">
              <Label>설명 (선택)</Label>
              <Textarea placeholder="행사 설명" rows={3} {...register('description')} />
            </div>
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>취소</Button>
              <Button type="submit" disabled={loading}>{loading ? '등록 중...' : '등록'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

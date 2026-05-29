import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import CalendarClient from './calendar-client'

export default async function CalendarPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: membership } = await supabase
    .from('club_members')
    .select('role')
    .eq('club_id', id)
    .eq('user_id', user.id)
    .single()

  const { data: events } = await supabase
    .from('events')
    .select(`*, event_votes(user_id, vote)`)
    .eq('club_id', id)
    .order('start_at', { ascending: true })

  return (
    <CalendarClient
      clubId={id}
      events={events ?? []}
      userId={user.id}
      myRole={membership?.role ?? null}
    />
  )
}

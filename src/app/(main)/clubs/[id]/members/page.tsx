import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import MembersClient from './members-client'

export default async function MembersPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: myMembership } = await supabase
    .from('club_members')
    .select('role')
    .eq('club_id', id)
    .eq('user_id', user.id)
    .single()

  const { data: members } = await supabase
    .from('club_members')
    .select(`*, profiles(name, student_id, department, status, avatar_url)`)
    .eq('club_id', id)
    .order('joined_at', { ascending: true })

  const { data: requests } = myMembership?.role === 'president' || myMembership?.role === 'staff'
    ? await supabase
        .from('join_requests')
        .select(`*, profiles(name, student_id, department, contact)`)
        .eq('club_id', id)
        .eq('status', 'pending')
        .order('requested_at', { ascending: true })
    : { data: [] }

  return (
    <MembersClient
      clubId={id}
      members={members ?? []}
      requests={requests ?? []}
      myRole={myMembership?.role ?? null}
      userId={user.id}
    />
  )
}

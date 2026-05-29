import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import MyPageClient from './mypage-client'

export default async function MyPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: profile }, { data: memberships }, { data: logs }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase.from('club_members').select(`*, clubs(id, name, category, member_count, recruit_status)`).eq('user_id', user.id),
    supabase.from('activity_logs').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20),
  ])

  if (!profile) redirect('/signup')

  return <MyPageClient profile={profile} memberships={memberships ?? []} logs={logs ?? []} />
}

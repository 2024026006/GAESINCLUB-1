import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import ChatClient from './chat-client'

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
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

  if (!membership) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <p>동아리 회원만 채팅에 참여할 수 있습니다</p>
      </div>
    )
  }

  const { data: messages } = await supabase
    .from('messages')
    .select(`*, profiles(name, avatar_url)`)
    .eq('channel', `club:${id}`)
    .order('created_at', { ascending: true })
    .limit(50)

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single()

  return (
    <ChatClient
      clubId={id}
      userId={user.id}
      userName={profile?.name ?? ''}
      initialMessages={messages ?? []}
    />
  )
}

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import BoardClient from './board-client'

export default async function BoardPage({ params }: { params: Promise<{ id: string }> }) {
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

  const { data: posts } = await supabase
    .from('posts')
    .select(`*, profiles(name, avatar_url)`)
    .eq('club_id', id)
    .order('is_pinned', { ascending: false })
    .order('created_at', { ascending: false })

  const userLikes: string[] = []
  if (membership && posts && posts.length > 0) {
    const { data: likesData } = await supabase
      .from('likes')
      .select('post_id')
      .eq('user_id', user.id)
      .in('post_id', posts.map(p => p.id))
    likesData?.forEach(l => userLikes.push(l.post_id))
  }

  return (
    <BoardClient
      clubId={id}
      posts={posts ?? []}
      membership={membership}
      userId={user.id}
      userLikes={userLikes}
    />
  )
}

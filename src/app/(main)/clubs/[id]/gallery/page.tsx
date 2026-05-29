import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import GalleryClient from './gallery-client'

export default async function GalleryPage({ params }: { params: Promise<{ id: string }> }) {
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

  const { data: items } = await supabase
    .from('gallery_items')
    .select(`*, profiles(name)`)
    .eq('club_id', id)
    .order('created_at', { ascending: false })

  return (
    <GalleryClient
      clubId={id}
      items={items ?? []}
      userId={user.id}
      canUpload={!!membership}
    />
  )
}

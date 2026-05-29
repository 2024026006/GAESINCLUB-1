import { createClient } from '@/lib/supabase/server'
import ClubsClient from './clubs-client'

export default async function ClubsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>
}) {
  const params = await searchParams
  const supabase = await createClient()

  let query = supabase
    .from('clubs')
    .select('*')
    .order('member_count', { ascending: false })

  if (params.category && params.category !== '전체') {
    query = query.eq('category', params.category)
  }

  if (params.q) {
    query = query.ilike('name', `%${params.q}%`)
  }

  const { data: clubs } = await query

  return <ClubsClient clubs={clubs ?? []} currentCategory={params.category ?? '전체'} currentQuery={params.q ?? ''} />
}

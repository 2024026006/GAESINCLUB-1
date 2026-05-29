import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import DuesClient from './dues-client'

export default async function DuesPage({ params }: { params: Promise<{ id: string }> }) {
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
    return <div className="text-center py-16 text-muted-foreground">동아리 회원만 열람 가능합니다</div>
  }

  const [{ data: incomes }, { data: expenses }, { data: rawMembers }] = await Promise.all([
    supabase.from('dues_income').select(`*, profiles(name)`).eq('club_id', id).order('paid_at', { ascending: false }),
    supabase.from('dues_expense').select('*').eq('club_id', id).order('spent_at', { ascending: false }),
    supabase.from('club_members').select(`user_id, profiles(name)`).eq('club_id', id),
  ])
  const members = (rawMembers ?? []).map(m => ({
    user_id: m.user_id,
    profiles: Array.isArray(m.profiles) ? (m.profiles[0] ?? null) : m.profiles,
  }))

  const totalIncome = (incomes ?? []).reduce((s, i) => s + i.amount, 0)
  const totalExpense = (expenses ?? []).reduce((s, e) => s + e.amount, 0)

  return (
    <DuesClient
      clubId={id}
      incomes={incomes ?? []}
      expenses={expenses ?? []}
      members={members ?? []}
      totalIncome={totalIncome}
      totalExpense={totalExpense}
      myRole={membership.role}
      userId={user.id}
    />
  )
}

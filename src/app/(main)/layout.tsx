import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import MainNav from '@/components/layout/main-nav'

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!profile) redirect('/signup')

  return (
    <div className="min-h-screen bg-gray-50">
      <MainNav profile={profile} />
      <main className="max-w-6xl mx-auto px-4 py-6 pb-24 md:pb-6">
        {children}
      </main>
    </div>
  )
}

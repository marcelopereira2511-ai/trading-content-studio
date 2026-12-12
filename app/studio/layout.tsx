import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import SidebarNav from '@/components/shared/SidebarNav'
import SidebarContext from '@/components/shared/SidebarContext'
import UserBadge from '@/components/shared/UserBadge'

export default async function StudioLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const name =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split('@')[0] ||
    'User'

  const email = user.email ?? ''

  return (
    <div className="flex h-full">
      {/* Sidebar */}
      <aside className="w-[260px] flex-shrink-0 bg-[#111111] border-r border-[#2a2a2a] flex flex-col">

        {/* Logo */}
        <div className="px-6 py-6 border-b border-[#2a2a2a]">
          <span
            className="text-2xl text-[#c9a84c] tracking-widest uppercase"
            style={{ fontFamily: 'var(--font-display), serif' }}
          >
            Studio
          </span>
        </div>

        {/* Tab navigation */}
        <div className="py-4 border-b border-[#2a2a2a]">
          <SidebarNav />
        </div>

        {/* Context area — conversation list / asset library */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <SidebarContext />
        </div>

        {/* User badge */}
        <UserBadge name={name} email={email} />
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-hidden bg-[#0a0a0a]">
        {children}
      </main>
    </div>
  )
}

'use client'

import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

interface UserBadgeProps {
  name: string
  email: string
}

export default function UserBadge({ name, email }: UserBadgeProps) {
  const router = useRouter()
  const initial = name.charAt(0).toUpperCase()

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/auth/login')
    router.refresh()
  }

  return (
    <div className="px-4 py-4 border-t border-[#2a2a2a] flex items-center gap-3">
      <div className="w-7 h-7 bg-[#2a2a2a] border border-[#3a3a3a] flex items-center justify-center text-[#c9a84c] text-xs font-semibold flex-shrink-0">
        {initial}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[#f0ede8] text-xs truncate">{name}</p>
        <p className="text-[#7a7570] text-[10px] truncate">{email}</p>
      </div>
      <button
        onClick={handleSignOut}
        className="text-[#7a7570] hover:text-[#f0ede8] text-[10px] uppercase tracking-widest transition-colors flex-shrink-0"
        title="Sign out"
      >
        Out
      </button>
    </div>
  )
}

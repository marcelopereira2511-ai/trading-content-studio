'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Conversation } from '@/types'

export default function ConversationSidebar() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const activeId = searchParams.get('c')
  const supabase = createClient()

  const [conversations, setConversations] = useState<Conversation[]>([])

  useEffect(() => {
    fetchConversations()

    const channel = supabase
      .channel('conversations-sidebar')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'conversations' },
        () => fetchConversations()
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  async function fetchConversations() {
    const { data } = await supabase
      .from('conversations')
      .select('*')
      .order('updated_at', { ascending: false })
    setConversations((data as Conversation[]) ?? [])
  }

  function handleNew() {
    router.push('/studio/narrative')
  }

  function handleSelect(id: string) {
    router.push(`/studio/narrative?c=${id}`)
  }

  async function handleDelete(e: React.MouseEvent, id: string) {
    e.stopPropagation()
    if (!confirm('Delete this conversation?')) return
    await supabase.from('messages').delete().eq('conversation_id', id)
    await supabase.from('conversations').delete().eq('id', id)
    setConversations(prev => prev.filter(c => c.id !== id))
    if (activeId === id) router.push('/studio/narrative')
  }

  return (
    <div className="flex flex-col h-full">
      {/* New chat button */}
      <div className="px-4 py-3 border-b border-[#2a2a2a]">
        <button
          onClick={handleNew}
          className="w-full flex items-center gap-2 px-3 py-2 text-[#7a7570] hover:text-[#f0ede8] text-xs uppercase tracking-widest transition-colors border border-[#2a2a2a] hover:border-[#c9a84c]"
          style={{ fontFamily: 'var(--font-mono), monospace' }}
        >
          <span className="text-base leading-none">+</span>
          New conversation
        </button>
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto py-2">
        {conversations.length === 0 && (
          <p className="px-6 py-4 text-[#3a3a3a] text-xs">No conversations yet.</p>
        )}
        {conversations.map(conv => (
          <div
            key={conv.id}
            className={`group flex items-center w-full transition-colors ${
              conv.id === activeId
                ? 'bg-[#1a1a1a]'
                : 'hover:bg-[#111111]'
            }`}
          >
            <button
              onClick={() => handleSelect(conv.id)}
              className={`flex-1 text-left px-6 py-2.5 text-xs truncate transition-colors ${
                conv.id === activeId ? 'text-[#c9a84c]' : 'text-[#7a7570] group-hover:text-[#f0ede8]'
              }`}
              style={{ fontFamily: 'var(--font-mono), monospace' }}
            >
              {conv.title}
            </button>
            <button
              onClick={e => handleDelete(e, conv.id)}
              className="opacity-0 group-hover:opacity-100 pr-4 text-[#3a3a3a] hover:text-red-400 text-xs transition-all flex-shrink-0 leading-none"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import ChatMessage from './ChatMessage'
import type { Message } from '@/types'

interface Props {
  userId: string
  initialConversationId: string | null
}

export default function ChatInterface({ userId, initialConversationId }: Props) {
  const router = useRouter()
  const supabase = createClient()
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const [conversationId, setConversationId] = useState<string | null>(initialConversationId)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [streamingContent, setStreamingContent] = useState('')
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [error, setError] = useState('')

  // Load messages when the conversation changes (e.g. clicking sidebar)
  useEffect(() => {
    if (streaming) return
    setConversationId(initialConversationId)
    if (initialConversationId) {
      loadMessages(initialConversationId)
    } else {
      setMessages([])
    }
  }, [initialConversationId])

  // Scroll to bottom on new content
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingContent])

  async function loadMessages(convId: string) {
    setLoadingMessages(true)
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', convId)
      .order('created_at', { ascending: true })
    setMessages((data as Message[]) ?? [])
    setLoadingMessages(false)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  async function handleSubmit() {
    const text = input.trim()
    if (!text || streaming) return

    setInput('')
    setError('')
    setStreaming(true)
    setStreamingContent('')

    let convId = conversationId

    // Create a new conversation if one doesn't exist
    if (!convId) {
      const { data: conv, error: convErr } = await supabase
        .from('conversations')
        .insert({ user_id: userId, title: text.slice(0, 40) })
        .select()
        .single()

      if (convErr || !conv) {
        setError('Failed to create conversation.')
        setStreaming(false)
        return
      }

      convId = conv.id
      setConversationId(convId)
    }

    // Save user message
    const { data: userMsg, error: msgErr } = await supabase
      .from('messages')
      .insert({ conversation_id: convId, role: 'user', content: text })
      .select()
      .single()

    if (msgErr || !userMsg) {
      setError('Failed to save message.')
      setStreaming(false)
      return
    }

    const history = [...messages, userMsg as Message]
    setMessages(history)

    // Stream from API
    let fullContent = ''
    try {
      const response = await fetch('/api/narrative', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: history.map(m => ({ role: m.role, content: m.content })),
        }),
      })

      if (!response.ok || !response.body) throw new Error('Stream failed')

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6).trim()
          if (data === '[DONE]') continue
          try {
            const parsed = JSON.parse(data)
            const chunk = parsed.choices?.[0]?.delta?.content ?? ''
            if (chunk) {
              fullContent += chunk
              setStreamingContent(fullContent)
            }
          } catch {
            // malformed chunk — skip
          }
        }
      }
    } catch {
      setError('Stream interrupted. Please try again.')
      setStreaming(false)
      return
    }

    // Save assistant message
    const { data: assistantMsg } = await supabase
      .from('messages')
      .insert({ conversation_id: convId, role: 'assistant', content: fullContent })
      .select()
      .single()

    // Update conversation timestamp (triggers real-time update in sidebar)
    await supabase
      .from('conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', convId)

    setMessages([...history, assistantMsg as Message])
    setStreamingContent('')
    setStreaming(false)

    // Update URL to reflect the active conversation (after streaming completes)
    router.replace(`/studio/narrative?c=${convId}`, { scroll: false } as Parameters<typeof router.replace>[1])
  }

  const isEmpty = messages.length === 0 && !streaming

  return (
    <div className="flex flex-col h-full">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {loadingMessages && (
          <div className="flex items-center justify-center h-full">
            <span className="w-1.5 h-1.5 bg-[#c9a84c] rounded-full animate-pulse" />
          </div>
        )}

        {isEmpty && !loadingMessages && (
          <div className="flex flex-col items-center justify-center h-full gap-2">
            <p className="text-[#7a7570] text-xs uppercase tracking-widest">New conversation</p>
            <p className="text-[#3a3a3a] text-xs">Ask anything about content, trading stories, or market setups.</p>
          </div>
        )}

        {messages.map(msg => (
          <ChatMessage key={msg.id} message={msg} />
        ))}

        {streaming && streamingContent && (
          <ChatMessage
            message={{ role: 'assistant', content: streamingContent, id: 'streaming' }}
            streaming
          />
        )}

        {streaming && !streamingContent && (
          <div className="flex justify-start mb-6">
            <div className="w-6 h-6 flex-shrink-0 mt-0.5 mr-3 bg-[#1a1a1a] border border-[#2a2a2a] flex items-center justify-center">
              <span className="text-[#c9a84c] text-[9px] font-semibold">AI</span>
            </div>
            <span className="w-1.5 h-1.5 bg-[#c9a84c] rounded-full animate-pulse mt-2" />
          </div>
        )}

        {error && (
          <p className="text-red-400 text-xs text-center uppercase tracking-widest mt-4">{error}</p>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="border-t border-[#2a2a2a] px-4 py-4 bg-[#0a0a0a]">
        <div className="flex gap-3 items-end">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={streaming}
            placeholder="Write a message... (Enter to send, Shift+Enter for new line)"
            rows={1}
            className="flex-1 bg-[#111111] border border-[#2a2a2a] text-[#f0ede8] placeholder-[#3a3a3a] px-4 py-3 text-sm outline-none transition-colors focus:border-[#c9a84c] resize-none disabled:opacity-50"
            style={{
              fontFamily: 'var(--font-mono), monospace',
              maxHeight: '160px',
              overflowY: 'auto',
            }}
            onInput={e => {
              const el = e.currentTarget
              el.style.height = 'auto'
              el.style.height = `${Math.min(el.scrollHeight, 160)}px`
            }}
          />
          <button
            onClick={handleSubmit}
            disabled={streaming || !input.trim()}
            className="px-4 py-3 bg-[#c9a84c] text-[#0a0a0a] text-xs uppercase tracking-widest font-semibold transition-colors hover:bg-[#e0bf72] disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
            style={{ fontFamily: 'var(--font-mono), monospace' }}
          >
            {streaming ? (
              <span className="w-1.5 h-1.5 bg-[#0a0a0a] rounded-full animate-pulse inline-block" />
            ) : (
              'Send'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

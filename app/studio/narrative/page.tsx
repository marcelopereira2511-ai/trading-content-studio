import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import ChatInterface from '@/components/narrative/ChatInterface'

export default async function NarrativePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { c } = await searchParams
  const conversationId = typeof c === 'string' ? c : null

  return (
    <ChatInterface
      userId={user.id}
      initialConversationId={conversationId}
    />
  )
}

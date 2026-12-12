import { createClient } from '@/lib/supabase/server'
import { streamNarrativeResponse } from '@/lib/openrouter/narrative'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return new Response('Unauthorized', { status: 401 })

  const { messages } = await request.json()

  const upstream = await streamNarrativeResponse(messages)

  if (!upstream.ok) {
    const err = await upstream.text()
    return new Response(err, { status: 502 })
  }

  return new Response(upstream.body, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
    },
  })
}

import { createClient } from '@/lib/supabase/server'
import { pollVideoJob } from '@/lib/openrouter/video'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new Response('Unauthorized', { status: 401 })

  const { jobId } = await params

  let videoUrl: string | undefined
  try {
    const result = await pollVideoJob(jobId)
    videoUrl = result.video_url
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Poll failed'
    return new Response(msg, { status: 502 })
  }

  if (!videoUrl) {
    return new Response('Video not ready', { status: 202 })
  }

  const rangeHeader = request.headers.get('range')
  const fetchHeaders: HeadersInit = {
    'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
  }
  if (rangeHeader) fetchHeaders['Range'] = rangeHeader

  const upstream = await fetch(videoUrl, { headers: fetchHeaders })

  const headers = new Headers()
  const contentType = upstream.headers.get('content-type')
  const contentLength = upstream.headers.get('content-length')
  const contentRange = upstream.headers.get('content-range')
  if (contentType) headers.set('content-type', contentType)
  if (contentLength) headers.set('content-length', contentLength)
  if (contentRange) headers.set('content-range', contentRange)
  headers.set('accept-ranges', 'bytes')
  headers.set('cache-control', 'private, max-age=3600')

  return new Response(upstream.body, {
    status: upstream.status,
    headers,
  })
}

import { createClient } from '@/lib/supabase/server'
import { pollVideoJob } from '@/lib/openrouter/video'
import type { VideoScene } from '@/types'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { jobId } = await params

  let result: { status: string; video_url?: string; error?: string }
  try {
    result = await pollVideoJob(jobId)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Poll failed'
    return Response.json({ error: msg }, { status: 502 })
  }

  // On terminal state, persist scene result and roll up overall session status
  if (result.status === 'completed' || result.status === 'failed') {
    try {
      const { data: record } = await supabase
        .from('generated_videos')
        .select('id, scenes')
        .filter('scenes', 'cs', JSON.stringify([{ job_id: jobId }]))
        .maybeSingle()

      if (record) {
        const updatedScenes = (record.scenes as VideoScene[]).map(s =>
          s.job_id === jobId
            ? { ...s, status: result.status, video_url: result.video_url ?? s.video_url ?? null }
            : s
        )

        const allDone = updatedScenes.every(s => s.status === 'completed' || s.status === 'failed')
        const overallStatus = allDone
          ? (updatedScenes.some(s => s.status === 'completed') ? 'completed' : 'failed')
          : 'processing'

        await supabase
          .from('generated_videos')
          .update({ scenes: updatedScenes, status: overallStatus, updated_at: new Date().toISOString() })
          .eq('id', record.id)
      }
    } catch {
      // DB update failure is non-fatal — client still receives the poll result
    }
  }

  return Response.json(result)
}

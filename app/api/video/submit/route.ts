import { createClient } from '@/lib/supabase/server'
import { submitVideoJob } from '@/lib/openrouter/video'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { imageStoragePath, prompt, audioEnabled, aspectRatio } = await request.json()

  // Resolve public URL only when an image was uploaded
  let imageUrl: string | undefined
  if (imageStoragePath) {
    const { data } = supabase.storage.from('studio-assets').getPublicUrl(imageStoragePath)
    imageUrl = data.publicUrl
    console.log('[video submit] imageStoragePath:', imageStoragePath)
    console.log('[video submit] imageUrl (public):', imageUrl)
  }

  let jobId: string
  try {
    jobId = await submitVideoJob(imageUrl, prompt, audioEnabled ?? true, aspectRatio ?? '9:16')
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Submit failed'
    return Response.json({ error: msg }, { status: 502 })
  }

  return Response.json({ jobId })
}

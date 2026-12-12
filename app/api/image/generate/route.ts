import { createClient } from '@/lib/supabase/server'
import { generateImage } from '@/lib/openrouter/image'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { prompt, aspectRatio } = await request.json()

  if (!prompt?.trim()) {
    return Response.json({ error: 'Prompt is required' }, { status: 400 })
  }

  let dataUrl: string
  try {
    dataUrl = await generateImage(prompt, aspectRatio ?? '1:1')
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Generation failed'
    return Response.json({ error: msg }, { status: 502 })
  }

  // Convert data URL to buffer for upload
  const base64 = dataUrl.replace(/^data:image\/\w+;base64,/, '')
  const buffer = Buffer.from(base64, 'base64')

  const imageId = crypto.randomUUID()
  const storagePath = `${user.id}/images/${imageId}.png`

  const { error: uploadError } = await supabase.storage
    .from('studio-assets')
    .upload(storagePath, buffer, { contentType: 'image/png', upsert: false })

  if (uploadError) {
    return Response.json({ error: `Upload failed: ${uploadError.message}` }, { status: 500 })
  }

  const { data: record, error: dbError } = await supabase
    .from('generated_images')
    .insert({
      user_id: user.id,
      prompt: prompt.trim(),
      storage_path: storagePath,
      aspect_ratio: aspectRatio ?? '1:1',
    })
    .select()
    .single()

  if (dbError) {
    return Response.json({ error: `DB error: ${dbError.message}` }, { status: 500 })
  }

  return Response.json({ id: record.id, storagePath, aspectRatio: record.aspect_ratio, dataUri: dataUrl })
}

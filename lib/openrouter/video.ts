export async function submitVideoJob(
  imageUrl: string | undefined,
  prompt: string,
  audioEnabled: boolean,
  aspectRatio: string
): Promise<string> {
  const requestBody: Record<string, unknown> = {
    model: 'bytedance/seedance-1-5-pro',
    prompt,
    duration: 6,
    aspect_ratio: aspectRatio,
    audio: audioEnabled,
  }
  if (imageUrl) requestBody.image = imageUrl
  console.log('[video submit] outbound payload:', JSON.stringify(requestBody, null, 2))

  const response = await fetch('https://openrouter.ai/api/v1/videos', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBody),
  })

  const rawText = await response.text()
  console.log('[video submit] status:', response.status)
  console.log('[video submit] body:', rawText)

  if (!response.ok) {
    throw new Error(`Veo submit ${response.status}: ${rawText}`)
  }

  let data: Record<string, unknown>
  try {
    data = JSON.parse(rawText)
  } catch {
    throw new Error(`Veo submit non-JSON response: ${rawText.slice(0, 300)}`)
  }

  // Try all known job ID field names
  const jobId =
    (data.id as string | undefined) ??
    (data.job_id as string | undefined) ??
    (data.jobId as string | undefined)

  if (!jobId) {
    throw new Error(`No job ID found in submit response: ${JSON.stringify(data).slice(0, 300)}`)
  }

  return jobId
}

export async function pollVideoJob(
  jobId: string
): Promise<{ status: string; video_url?: string; error?: string }> {
  const response = await fetch(`https://openrouter.ai/api/v1/videos/${jobId}`, {
    headers: { 'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}` },
  })

  const rawText = await response.text()
  console.log('[video poll] jobId:', jobId, 'status:', response.status)
  console.log('[video poll] body:', rawText)

  if (!response.ok) {
    throw new Error(`Veo poll ${response.status}: ${rawText}`)
  }

  let data: Record<string, unknown>
  try {
    data = JSON.parse(rawText)
  } catch {
    throw new Error(`Veo poll non-JSON response: ${rawText.slice(0, 300)}`)
  }

  const status = (data.status as string | undefined) ?? 'unknown'
  const error = (data.error as string | undefined)

  // Normalise video URL — OpenRouter returns unsigned_urls array on completion
  const videoUrl: string | undefined =
    (data.video_url as string | undefined) ??
    ((Array.isArray(data.unsigned_urls) && data.unsigned_urls[0]) ? data.unsigned_urls[0] as string : undefined) ??
    ((Array.isArray(data.urls) && data.urls[0]) ? data.urls[0] as string : undefined)

  return { status, video_url: videoUrl, error }
}

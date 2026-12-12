export async function generateImage(
  prompt: string,
  aspectRatio: string
): Promise<string> {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
      'X-Title': 'Trading Content Studio',
    },
    body: JSON.stringify({
      model: 'google/gemini-2.5-flash-image',
      messages: [{ role: 'user', content: prompt }],
      modalities: ['image'],
      image_config: { aspect_ratio: aspectRatio },
    }),
  })

  if (!response.ok) {
    const err = await response.text()
    throw new Error(`OpenRouter error ${response.status}: ${err}`)
  }

  const data = await response.json()
  const message = data.choices?.[0]?.message

  // Log the full images[0] object so we can see the exact structure
  console.log('[image] message.images:', JSON.stringify(message?.images, null, 2))

  const img = message?.images?.[0]
  if (!img) {
    console.log('[image] full message:', JSON.stringify(message, null, 2))
    throw new Error(`No image in message.images. Full message logged to console.`)
  }

  // Try known field shapes for the extracted image object
  if (typeof img === 'string') return img
  if (img.url) return img.url
  if (img.image_url?.url) return img.image_url.url
  if (img.data) {
    const mime = img.mime_type ?? img.media_type ?? 'image/png'
    return `data:${mime};base64,${img.data}`
  }

  throw new Error(`Unknown image shape: ${JSON.stringify(img).slice(0, 300)}`)
}

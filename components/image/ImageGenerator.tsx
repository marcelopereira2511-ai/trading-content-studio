'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import AspectRatioSelector from './AspectRatioSelector'
import ImageLibrary from './ImageLibrary'
import type { GeneratedImage } from '@/types'

interface PreviewImage {
  src: string        // data URI for new generations, signed URL for library picks
  storagePath: string
  aspectRatio: string
}

interface ImageWithUrl extends GeneratedImage {
  signedUrl: string
}

export default function ImageGenerator() {
  const supabase = createClient()

  const [prompt, setPrompt] = useState('')
  const [aspectRatio, setAspectRatio] = useState('1:1')
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<PreviewImage | null>(null)
  const [libraryKey, setLibraryKey] = useState(0)

  async function handleGenerate() {
    if (!prompt.trim() || generating) return
    setError('')
    setPreview(null)
    setGenerating(true)

    const res = await fetch('/api/image/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: prompt.trim(), aspectRatio }),
    })

    const data = await res.json()

    if (!res.ok) {
      setError(data.error ?? 'Generation failed.')
      setGenerating(false)
      return
    }

    // Use the data URI directly — no signed URL round-trip needed
    if (data.dataUri) {
      setPreview({ src: data.dataUri, storagePath: data.storagePath, aspectRatio: data.aspectRatio })
    }

    setGenerating(false)
    setLibraryKey(k => k + 1)
  }

  async function handleDownload(storagePath: string) {
    const { data } = await supabase.storage.from('studio-assets').download(storagePath)
    if (!data) return
    const url = URL.createObjectURL(data)
    const a = document.createElement('a')
    a.href = url
    a.download = `studio-image-${Date.now()}.png`
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleLibrarySelect(image: ImageWithUrl) {
    setPreview({ src: image.signedUrl, storagePath: image.storage_path, aspectRatio: image.aspect_ratio })
    setPrompt(image.prompt)
    setAspectRatio(image.aspect_ratio)
  }

  const aspectRatioCss: Record<string, string> = {
    '9:16': 'aspect-[9/16]',
    '4:5': 'aspect-[4/5]',
    '1:1': 'aspect-square',
    '16:9': 'aspect-video',
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="flex-1 px-6 py-6 flex flex-col gap-6 max-w-3xl w-full mx-auto">

        {/* Prompt */}
        <div className="flex flex-col gap-3">
          <label className="text-[#7a7570] text-xs uppercase tracking-widest">
            Image prompt
          </label>
          <textarea
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            placeholder="Describe the image — mood, style, composition, lighting..."
            rows={4}
            className="bg-[#111111] border border-[#2a2a2a] text-[#f0ede8] placeholder-[#3a3a3a] px-4 py-3 text-sm outline-none transition-colors focus:border-[#c9a84c] resize-none"
            style={{ fontFamily: 'var(--font-mono), monospace' }}
          />
        </div>

        {/* Aspect ratio + generate */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <AspectRatioSelector value={aspectRatio} onChange={setAspectRatio} />
          <button
            onClick={handleGenerate}
            disabled={generating || !prompt.trim()}
            className="px-5 py-2.5 bg-[#c9a84c] text-[#0a0a0a] text-xs uppercase tracking-widest font-semibold transition-colors hover:bg-[#e0bf72] disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ fontFamily: 'var(--font-mono), monospace' }}
          >
            {generating ? (
              <span className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#0a0a0a] rounded-full animate-pulse" />
                Generating
              </span>
            ) : (
              'Generate'
            )}
          </button>
        </div>

        {error && (
          <p className="text-red-400 text-xs uppercase tracking-widest">{error}</p>
        )}

        {/* Preview */}
        {preview && (
          <div className="flex flex-col gap-3">
            <p className="text-[#7a7570] text-xs uppercase tracking-widest">Preview</p>
            <div className={`relative overflow-hidden border border-[#2a2a2a] w-full max-w-md mx-auto ${aspectRatioCss[preview.aspectRatio] ?? 'aspect-square'}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview.src}
                alt="Generated"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => handleDownload(preview.storagePath)}
                className="px-4 py-2 border border-[#c9a84c] text-[#c9a84c] text-xs uppercase tracking-widest hover:bg-[#c9a84c] hover:text-[#0a0a0a] transition-colors"
                style={{ fontFamily: 'var(--font-mono), monospace' }}
              >
                Download
              </button>
            </div>
          </div>
        )}

        {/* Divider */}
        <div className="border-t border-[#2a2a2a] pt-4">
          <p className="text-[#7a7570] text-xs uppercase tracking-widest mb-4">Library</p>
          <ImageLibrary refreshKey={libraryKey} onSelect={handleLibrarySelect} />
        </div>

      </div>
    </div>
  )
}

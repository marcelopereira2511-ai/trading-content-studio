'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { GeneratedImage } from '@/types'

interface ImageWithUrl extends GeneratedImage {
  signedUrl: string
}

interface Props {
  onSelect?: (image: ImageWithUrl) => void
  refreshKey?: number
}

export default function ImageLibrary({ onSelect, refreshKey }: Props) {
  const [images, setImages] = useState<ImageWithUrl[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    loadImages()
  }, [refreshKey])

  async function loadImages() {
    setLoading(true)

    const { data: rows } = await supabase
      .from('generated_images')
      .select('*')
      .order('created_at', { ascending: false })

    if (!rows || rows.length === 0) {
      setImages([])
      setLoading(false)
      return
    }

    const paths = (rows as GeneratedImage[]).map(r => r.storage_path)
    const { data: urls } = await supabase.storage
      .from('studio-assets')
      .createSignedUrls(paths, 3600)

    const urlMap: Record<string, string> = {}
    urls?.forEach(item => {
      if (item.signedUrl && item.path) urlMap[item.path] = item.signedUrl
    })

    setImages(
      (rows as GeneratedImage[])
        .filter(r => urlMap[r.storage_path])
        .map(r => ({ ...r, signedUrl: urlMap[r.storage_path] }))
    )
    setLoading(false)
  }

  async function handleDownload(image: ImageWithUrl) {
    const { data } = await supabase.storage
      .from('studio-assets')
      .download(image.storage_path)
    if (!data) return
    const url = URL.createObjectURL(data)
    const a = document.createElement('a')
    a.href = url
    a.download = `studio-image-${image.id}.png`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-4">
        <span className="w-1.5 h-1.5 bg-[#c9a84c] rounded-full animate-pulse" />
        <span className="text-[#7a7570] text-xs uppercase tracking-widest">Loading library</span>
      </div>
    )
  }

  if (images.length === 0) {
    return (
      <p className="text-[#3a3a3a] text-xs py-4">No images generated yet.</p>
    )
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
      {images.map(img => (
        <div
          key={img.id}
          className="group relative border border-[#2a2a2a] overflow-hidden bg-[#111111] cursor-pointer hover:border-[#c9a84c] transition-colors"
          onClick={() => onSelect?.(img)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={img.signedUrl}
            alt={img.prompt}
            className="w-full object-cover"
          />
          <div className="absolute inset-0 bg-[#0a0a0a]/80 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-2">
            <p className="text-[#f0ede8] text-[10px] text-center line-clamp-3">{img.prompt}</p>
            <button
              onClick={e => { e.stopPropagation(); handleDownload(img) }}
              className="text-[#c9a84c] text-[10px] uppercase tracking-widest border border-[#c9a84c] px-2 py-1 hover:bg-[#c9a84c] hover:text-[#0a0a0a] transition-colors"
            >
              Download
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

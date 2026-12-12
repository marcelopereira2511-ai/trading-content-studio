'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { GeneratedImage } from '@/types'

type ImageWithUrl = GeneratedImage & { signedUrl: string }

export default function ImageLibrarySidebar() {
  const supabase = createClient()
  const [images, setImages] = useState<ImageWithUrl[]>([])

  useEffect(() => {
    loadImages()

    const channel = supabase
      .channel('images-sidebar')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'generated_images' }, () => loadImages())
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  async function loadImages() {
    const { data: rows } = await supabase
      .from('generated_images')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20)

    if (!rows || rows.length === 0) { setImages([]); return }

    const paths = (rows as GeneratedImage[]).map(r => r.storage_path)
    const { data: urls } = await supabase.storage
      .from('studio-assets')
      .createSignedUrls(paths, 3600)

    const urlMap: Record<string, string> = {}
    urls?.forEach(item => { if (item.signedUrl && item.path) urlMap[item.path] = item.signedUrl })

    setImages(
      (rows as GeneratedImage[])
        .filter(r => urlMap[r.storage_path])
        .map(r => ({ ...r, signedUrl: urlMap[r.storage_path] }))
    )
  }

  async function handleDelete(img: ImageWithUrl) {
    if (!confirm('Delete this image?')) return
    await supabase.storage.from('studio-assets').remove([img.storage_path])
    await supabase.from('generated_images').delete().eq('id', img.id)
    setImages(prev => prev.filter(i => i.id !== img.id))
  }

  if (images.length === 0) {
    return <p className="px-6 py-4 text-[#3a3a3a] text-xs">No images yet.</p>
  }

  return (
    <div className="p-3 grid grid-cols-2 gap-1.5">
      {images.map(img => (
        <div key={img.id} className="relative aspect-square group overflow-hidden border border-[#2a2a2a]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img.signedUrl} alt={img.prompt} className="w-full h-full object-cover" />
          <button
            onClick={() => handleDelete(img)}
            className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 w-5 h-5 bg-[#0a0a0a]/80 text-[#7a7570] hover:text-red-400 text-[10px] flex items-center justify-center transition-all leading-none"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  )
}

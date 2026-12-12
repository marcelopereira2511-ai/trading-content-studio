'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { GeneratedVideo } from '@/types'

export default function VideoLibrarySidebar() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const activeId = searchParams.get('v')
  const supabase = createClient()
  const [videos, setVideos] = useState<GeneratedVideo[]>([])

  useEffect(() => {
    loadVideos()

    const channel = supabase
      .channel('videos-sidebar')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'generated_videos' }, () => loadVideos())
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  async function loadVideos() {
    const { data } = await supabase
      .from('generated_videos')
      .select('id, status, created_at, scenes')
      .order('created_at', { ascending: false })
      .limit(20)
    setVideos((data as GeneratedVideo[]) ?? [])
  }

  function getThumbUrl(v: GeneratedVideo): string | null {
    const path = v.scenes?.[0]?.image_storage_path
    if (!path) return null
    const { data } = supabase.storage.from('studio-assets').getPublicUrl(path)
    return data.publicUrl
  }

  async function handleDelete(e: React.MouseEvent, v: GeneratedVideo) {
    e.stopPropagation()
    if (!confirm('Delete this video session?')) return

    const imagePaths = (v.scenes ?? [])
      .map(s => s.image_storage_path)
      .filter(Boolean) as string[]
    if (imagePaths.length > 0) {
      await supabase.storage.from('studio-assets').remove(imagePaths)
    }
    await supabase.from('generated_videos').delete().eq('id', v.id)
    setVideos(prev => prev.filter(x => x.id !== v.id))
    if (activeId === v.id) router.push('/studio/video')
  }

  if (videos.length === 0) {
    return <p className="px-6 py-4 text-[#3a3a3a] text-xs">No video sessions yet.</p>
  }

  return (
    <div className="py-2">
      {videos.map(v => {
        const thumbUrl = getThumbUrl(v)
        const isActive = v.id === activeId
        return (
          <div
            key={v.id}
            onClick={() => router.push(`/studio/video?v=${v.id}`)}
            className={`group flex items-center gap-3 px-4 py-2.5 border-b border-[#2a2a2a] last:border-0 cursor-pointer transition-colors ${
              isActive ? 'bg-[#1a1a1a]' : 'hover:bg-[#111111]'
            }`}
          >
            {/* Thumbnail */}
            <div className="w-10 h-10 flex-shrink-0 border border-[#2a2a2a] overflow-hidden bg-[#1a1a1a]">
              {thumbUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={thumbUrl} alt="" className="w-full h-full object-cover" />
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[#7a7570] text-[10px]">
                  {new Date(v.created_at).toLocaleDateString()}
                </span>
                <span className={`text-[10px] uppercase tracking-widest flex-shrink-0 ${
                  v.status === 'completed' ? 'text-green-400' :
                  v.status === 'failed' ? 'text-red-400' :
                  'text-[#c9a84c]'
                }`}>
                  {v.status === 'completed' ? 'DONE' : v.status === 'failed' ? 'FAILED' : 'PROCESSING'}
                </span>
              </div>
              <p className={`text-[10px] mt-0.5 truncate ${isActive ? 'text-[#c9a84c]' : 'text-[#f0ede8]'}`}>
                {Array.isArray(v.scenes) ? v.scenes.length : 0} scene{(Array.isArray(v.scenes) && v.scenes.length !== 1) ? 's' : ''}
              </p>
            </div>

            {/* Delete */}
            <button
              onClick={e => handleDelete(e, v)}
              className="opacity-0 group-hover:opacity-100 text-[#3a3a3a] hover:text-red-400 text-xs transition-all flex-shrink-0 leading-none"
            >
              ✕
            </button>
          </div>
        )
      })}
    </div>
  )
}

'use client'

import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { GeneratedVideo, VideoScene } from '@/types'

interface Props {
  refreshKey?: number
  activeId?: string
}

export default function VideoLibrary({ refreshKey, activeId }: Props) {
  const supabase = createClient()
  const [videos, setVideos] = useState<GeneratedVideo[]>([])
  const [loading, setLoading] = useState(true)
  const activeRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    loadVideos()
  }, [refreshKey])

  useEffect(() => {
    if (activeId && activeRef.current) {
      activeRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, [activeId, videos])

  async function loadVideos() {
    setLoading(true)
    const { data } = await supabase
      .from('generated_videos')
      .select('*')
      .order('created_at', { ascending: false })
    setVideos((data as GeneratedVideo[]) ?? [])
    setLoading(false)
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-4">
        <span className="w-1.5 h-1.5 bg-[#c9a84c] rounded-full animate-pulse" />
        <span className="text-[#7a7570] text-xs uppercase tracking-widest">Loading</span>
      </div>
    )
  }

  if (videos.length === 0) {
    return <p className="text-[#3a3a3a] text-xs py-4">No video sessions yet.</p>
  }

  return (
    <div className="flex flex-col gap-6">
      {videos.map(video => (
        <div
          key={video.id}
          ref={video.id === activeId ? activeRef : undefined}
          className={`border p-4 transition-colors ${
            video.id === activeId ? 'border-[#c9a84c]' : 'border-[#2a2a2a]'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[#7a7570] text-[10px] uppercase tracking-widest">
              {new Date(video.created_at).toLocaleDateString()} — {video.scenes.length} scene{video.scenes.length !== 1 ? 's' : ''}
            </span>
            <span className={`text-[10px] uppercase tracking-widest ${
              video.status === 'completed' ? 'text-green-400' :
              video.status === 'failed' ? 'text-red-400' :
              'text-[#c9a84c]'
            }`}>{video.status}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(video.scenes as VideoScene[]).filter(s => s.job_id).map((scene, i) => (
              <div key={i} className="flex flex-col gap-2">
                <video
                  src={`/api/video/content/${scene.job_id}`}
                  controls
                  loop
                  className="w-full border border-[#2a2a2a]"
                />
                <p className="text-[#7a7570] text-[10px] line-clamp-2">{scene.prompt}</p>
                <a
                  href={`/api/video/content/${scene.job_id}`}
                  download
                  className="self-start text-[#c9a84c] text-[10px] uppercase tracking-widest border border-[#c9a84c] px-2 py-1 hover:bg-[#c9a84c] hover:text-[#0a0a0a] transition-colors"
                >
                  Download
                </a>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

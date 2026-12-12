'use client'

import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import SceneCard, { type Scene } from './SceneCard'
import AspectRatioSelector from '@/components/image/AspectRatioSelector'
import VideoLibrary from './VideoLibrary'

interface Props {
  userId: string
  activeVideoId?: string
}

function makeScene(): Scene {
  return { id: crypto.randomUUID(), prompt: '', status: 'idle' }
}

export default function SceneManager({ userId, activeVideoId }: Props) {
  const supabase = createClient()

  const [scenes, setScenes] = useState<Scene[]>([makeScene()])
  const [audioEnabled, setAudioEnabled] = useState(true)
  const [aspectRatio, setAspectRatio] = useState('9:16')
  const [generating, setGenerating] = useState(false)
  const [videoRecordId, setVideoRecordId] = useState<string | null>(null)
  const [libraryKey, setLibraryKey] = useState(0)
  const [error, setError] = useState('')

  // Refs so polling closure always sees current values
  const scenesRef = useRef(scenes)
  const videoRecordIdRef = useRef(videoRecordId)
  scenesRef.current = scenes
  videoRecordIdRef.current = videoRecordId

  const anyGenerating = scenes.some(s => s.status === 'generating')

  // Polling — runs while any scene is generating
  useEffect(() => {
    if (!anyGenerating) {
      if (generating && scenes.every(s => s.status !== 'pending')) {
        setGenerating(false)
        setLibraryKey(k => k + 1)
      }
      return
    }

    const interval = setInterval(async () => {
      const active = scenesRef.current.filter(s => s.status === 'generating' && s.jobId)
      if (active.length === 0) return

      const results = await Promise.allSettled(
        active.map(async scene => {
          const res = await fetch(`/api/video/status/${scene.jobId}`)
          const data = await res.json()
          return { sceneId: scene.id, ...data }
        })
      )

      const updates: { sceneId: string; status: string; videoUrl?: string; error?: string }[] = []
      results.forEach(r => {
        if (r.status !== 'fulfilled') return
        const { sceneId, status, video_url, error } = r.value
        if (status === 'completed' && video_url) updates.push({ sceneId, status: 'completed', videoUrl: video_url })
        else if (status === 'failed') updates.push({ sceneId, status: 'failed', error: error ?? 'Generation failed' })
      })

      if (updates.length === 0) return

      setScenes(prev => prev.map(s => {
        const u = updates.find(x => x.sceneId === s.id)
        return u ? { ...s, status: u.status as Scene['status'], videoUrl: u.videoUrl, error: u.error } : s
      }))

      // Persist to DB
      const recId = videoRecordIdRef.current
      if (recId) {
        const dbScenes = scenesRef.current.map(s => {
          const u = updates.find(x => x.sceneId === s.id)
          return {
            prompt: s.prompt,
            image_storage_path: s.imageStoragePath ?? null,
            video_url: u?.videoUrl ?? s.videoUrl ?? null,
            job_id: s.jobId ?? null,
            status: u ? u.status : (s.status === 'generating' ? 'processing' : s.status),
          }
        })
        const allDone = dbScenes.every(s => s.status === 'completed' || s.status === 'failed')
        const overallStatus = allDone
          ? (dbScenes.some(s => s.status === 'completed') ? 'completed' : 'failed')
          : 'processing'
        await supabase
          .from('generated_videos')
          .update({ scenes: dbScenes, status: overallStatus, updated_at: new Date().toISOString() })
          .eq('id', recId)
      }
    }, 5000)

    return () => clearInterval(interval)
  }, [anyGenerating])

  function updateScene(id: string, updates: Partial<Scene>) {
    setScenes(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s))
  }

  async function handleGenerateAll() {
    setError('')
    const ready = scenes.filter(s => s.prompt.trim())
    if (ready.length === 0) {
      setError('Add a prompt to at least one scene.')
      return
    }

    setGenerating(true)

    // Create DB record
    const { data: record, error: dbErr } = await supabase
      .from('generated_videos')
      .insert({
        user_id: userId,
        scenes: scenes.map(s => ({ prompt: s.prompt, image_storage_path: s.imageStoragePath ?? null, status: 'pending' })),
        audio_enabled: audioEnabled,
        status: 'processing',
      })
      .select()
      .single()

    if (dbErr || !record) {
      setError('Failed to create video record.')
      setGenerating(false)
      return
    }

    setVideoRecordId(record.id)

    // Submit each ready scene
    const submittedJobIds: Record<string, string> = {}

    for (const scene of scenes) {
      if (!scene.prompt.trim()) continue

      updateScene(scene.id, { status: 'pending' })

      try {
        const res = await fetch('/api/video/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageStoragePath: scene.imageStoragePath,
            prompt: scene.prompt.trim(),
            audioEnabled,
            aspectRatio,
          }),
        })
        const data = await res.json()

        if (!res.ok || !data.jobId) {
          updateScene(scene.id, { status: 'failed', error: data.error ?? 'Submit failed' })
        } else {
          submittedJobIds[scene.id] = data.jobId
          updateScene(scene.id, { status: 'generating', jobId: data.jobId })
        }
      } catch {
        updateScene(scene.id, { status: 'failed', error: 'Network error' })
      }
    }

    // Persist job_ids to DB so the poll route can find records by job_id
    if (Object.keys(submittedJobIds).length > 0) {
      const dbScenes = scenes.map(s => ({
        prompt: s.prompt,
        image_storage_path: s.imageStoragePath ?? null,
        video_url: null,
        job_id: submittedJobIds[s.id] ?? null,
        status: submittedJobIds[s.id] ? 'processing' : 'pending',
      }))
      await supabase
        .from('generated_videos')
        .update({ scenes: dbScenes })
        .eq('id', record.id)
    }
  }

  function handleReset() {
    setScenes([makeScene()])
    setVideoRecordId(null)
    setGenerating(false)
    setError('')
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="flex-1 px-6 py-6 flex flex-col gap-6 max-w-4xl w-full mx-auto">

        {/* Scene cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {scenes.map((scene, i) => (
            <SceneCard
              key={scene.id}
              scene={scene}
              index={i}
              userId={userId}
              disabled={generating}
              onUpdate={updateScene}
              onRemove={id => setScenes(prev => prev.filter(s => s.id !== id))}
            />
          ))}

          {!generating && (
            <button
              onClick={() => setScenes(prev => [...prev, makeScene()])}
              className="border border-dashed border-[#2a2a2a] hover:border-[#c9a84c] text-[#3a3a3a] hover:text-[#c9a84c] flex items-center justify-center gap-2 min-h-[200px] text-xs uppercase tracking-widest transition-colors"
            >
              + Add scene
            </button>
          )}
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-6 border-t border-[#2a2a2a] pt-5">

          {/* Audio toggle */}
          <label className="flex items-center gap-2 cursor-pointer">
            <div
              onClick={() => !generating && setAudioEnabled(v => !v)}
              className={`w-8 h-4 border transition-colors relative flex-shrink-0 cursor-pointer ${
                audioEnabled ? 'border-[#c9a84c] bg-[#1a1a1a]' : 'border-[#2a2a2a] bg-[#111111]'
              }`}
            >
              <div className={`absolute top-0.5 w-3 h-3 transition-all ${
                audioEnabled ? 'bg-[#c9a84c] left-4' : 'bg-[#3a3a3a] left-0.5'
              }`} />
            </div>
            <span className="text-[#7a7570] text-xs uppercase tracking-widest">
              Native audio {audioEnabled ? 'on' : 'off'}
            </span>
          </label>

          {/* Aspect ratio */}
          <AspectRatioSelector
            value={aspectRatio}
            onChange={v => !generating && setAspectRatio(v)}
          />

          {/* Generate / Reset */}
          <div className="ml-auto flex gap-3">
            {generating && (
              <button
                onClick={handleReset}
                className="px-4 py-2.5 border border-[#2a2a2a] text-[#7a7570] text-xs uppercase tracking-widest hover:border-[#7a7570] hover:text-[#f0ede8] transition-colors"
                style={{ fontFamily: 'var(--font-mono), monospace' }}
              >
                New session
              </button>
            )}
            <button
              onClick={generating ? undefined : handleGenerateAll}
              disabled={generating}
              className="px-5 py-2.5 bg-[#c9a84c] text-[#0a0a0a] text-xs uppercase tracking-widest font-semibold transition-colors hover:bg-[#e0bf72] disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ fontFamily: 'var(--font-mono), monospace' }}
            >
              {generating ? (
                <span className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-[#0a0a0a] rounded-full animate-pulse" />
                  Generating
                </span>
              ) : (
                'Generate all scenes'
              )}
            </button>
          </div>
        </div>

        {error && <p className="text-red-400 text-xs uppercase tracking-widest">{error}</p>}

        {/* Library */}
        <div className="border-t border-[#2a2a2a] pt-5">
          <p className="text-[#7a7570] text-xs uppercase tracking-widest mb-4">Past sessions</p>
          <VideoLibrary refreshKey={libraryKey} activeId={activeVideoId} />
        </div>

      </div>
    </div>
  )
}

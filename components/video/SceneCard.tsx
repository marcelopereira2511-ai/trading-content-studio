'use client'

import { useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export interface Scene {
  id: string
  imagePreviewUrl?: string
  imageStoragePath?: string
  prompt: string
  status: 'idle' | 'uploading-image' | 'pending' | 'generating' | 'completed' | 'failed'
  jobId?: string
  videoUrl?: string
  error?: string
}

interface Props {
  scene: Scene
  index: number
  userId: string
  disabled: boolean
  onUpdate: (id: string, updates: Partial<Scene>) => void
  onRemove: (id: string) => void
}

const STATUS_LABEL: Record<Scene['status'], string> = {
  'idle': 'Ready',
  'uploading-image': 'Uploading image...',
  'pending': 'Queued',
  'generating': 'Generating...',
  'completed': 'Done',
  'failed': 'Failed',
}

const STATUS_COLOR: Record<Scene['status'], string> = {
  'idle': 'text-[#7a7570]',
  'uploading-image': 'text-[#c9a84c]',
  'pending': 'text-[#7a7570]',
  'generating': 'text-[#c9a84c]',
  'completed': 'text-green-400',
  'failed': 'text-red-400',
}

export default function SceneCard({ scene, index, userId, disabled, onUpdate, onRemove }: Props) {
  const supabase = createClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)

  async function handleFile(file: File) {
    if (!file.type.startsWith('image/')) return
    const previewUrl = URL.createObjectURL(file)
    onUpdate(scene.id, { imagePreviewUrl: previewUrl, status: 'uploading-image' })

    const ext = file.name.split('.').pop() ?? 'jpg'
    const storagePath = `${userId}/video-images/${crypto.randomUUID()}.${ext}`

    const { error } = await supabase.storage
      .from('studio-assets')
      .upload(storagePath, file, { contentType: file.type, upsert: false })

    if (error) {
      onUpdate(scene.id, { status: 'failed', error: `Image upload failed: ${error.message}` })
      return
    }

    onUpdate(scene.id, { imageStoragePath: storagePath, status: 'idle' })
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  return (
    <div className="border border-[#2a2a2a] bg-[#111111] p-4 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-[#7a7570] text-xs uppercase tracking-widest">Scene {index + 1}</span>
        <div className="flex items-center gap-3">
          <span className={`text-[10px] uppercase tracking-widest ${STATUS_COLOR[scene.status]}`}>
            {STATUS_LABEL[scene.status]}
            {(scene.status === 'generating' || scene.status === 'uploading-image') && (
              <span className="inline-block w-1 h-1 bg-[#c9a84c] rounded-full animate-pulse ml-1.5 align-middle" />
            )}
          </span>
          {!disabled && (
            <button
              onClick={() => onRemove(scene.id)}
              className="text-[#3a3a3a] hover:text-red-400 text-xs transition-colors"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Image upload (optional) */}
      <div className="relative">
        <div
          onClick={() => !disabled && fileInputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`relative aspect-video overflow-hidden border transition-colors ${
            dragOver ? 'border-[#c9a84c]' : 'border-[#2a2a2a]'
          } ${disabled ? 'cursor-default' : 'cursor-pointer hover:border-[#7a7570]'}`}
        >
          {scene.imagePreviewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={scene.imagePreviewUrl} alt="Scene image" className="w-full h-full object-cover" />
          ) : (
            <div className="flex flex-col items-center justify-center h-full gap-2 text-[#3a3a3a]">
              <span className="text-2xl">+</span>
              <span className="text-[10px] uppercase tracking-widest">Image (optional)</span>
              <span className="text-[9px] text-[#2a2a2a] uppercase tracking-widest">Click or drop · image-to-video</span>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
          />
        </div>
        {/* Clear image button */}
        {scene.imagePreviewUrl && !disabled && (
          <button
            onClick={() => onUpdate(scene.id, { imagePreviewUrl: undefined, imageStoragePath: undefined })}
            className="absolute top-1.5 right-1.5 bg-[#0a0a0a] border border-[#2a2a2a] text-[#7a7570] hover:text-red-400 hover:border-red-400 text-[10px] px-1.5 py-0.5 transition-colors"
          >
            ✕
          </button>
        )}
      </div>

      {/* Prompt */}
      <textarea
        value={scene.prompt}
        onChange={e => onUpdate(scene.id, { prompt: e.target.value })}
        disabled={disabled}
        placeholder="Describe the motion, camera movement, and mood for this scene..."
        rows={3}
        className="bg-[#0a0a0a] border border-[#2a2a2a] text-[#f0ede8] placeholder-[#3a3a3a] px-3 py-2 text-xs outline-none transition-colors focus:border-[#c9a84c] resize-none disabled:opacity-50"
        style={{ fontFamily: 'var(--font-mono), monospace' }}
      />

      {/* Video player */}
      {scene.status === 'completed' && scene.jobId && (
        <div className="flex flex-col gap-2">
          <video
            src={`/api/video/content/${scene.jobId}`}
            controls
            loop
            className="w-full border border-[#2a2a2a]"
          />
          <div className="flex gap-2">
            <a
              href={`/api/video/content/${scene.jobId}`}
              download
              className="px-3 py-1.5 border border-[#c9a84c] text-[#c9a84c] text-[10px] uppercase tracking-widest hover:bg-[#c9a84c] hover:text-[#0a0a0a] transition-colors"
            >
              Download
            </a>
          </div>
        </div>
      )}

      {scene.error && (
        <p className="text-red-400 text-[10px]">{scene.error}</p>
      )}
    </div>
  )
}

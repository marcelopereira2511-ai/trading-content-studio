export interface Conversation {
  id: string
  user_id: string
  title: string
  created_at: string
  updated_at: string
}

export interface Message {
  id: string
  conversation_id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

export interface GeneratedImage {
  id: string
  user_id: string
  prompt: string
  storage_path: string
  aspect_ratio: string
  created_at: string
}

export type VideoStatus = 'pending' | 'processing' | 'completed' | 'failed'

export interface VideoScene {
  image_storage_path?: string
  prompt: string
  video_url?: string
  job_id?: string
  status: VideoStatus
}

export interface GeneratedVideo {
  id: string
  user_id: string
  scenes: VideoScene[]
  audio_enabled: boolean
  status: VideoStatus
  created_at: string
  updated_at: string
}

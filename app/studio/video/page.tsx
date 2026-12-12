import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import SceneManager from '@/components/video/SceneManager'

interface Props {
  searchParams: Promise<{ v?: string }>
}

export default async function VideoPage({ searchParams }: Props) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { v } = await searchParams

  return <SceneManager userId={user.id} activeVideoId={v} />
}

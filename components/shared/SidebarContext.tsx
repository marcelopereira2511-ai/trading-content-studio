'use client'

import { Suspense } from 'react'
import { usePathname } from 'next/navigation'
import ConversationSidebar from '@/components/narrative/ConversationSidebar'
import ImageLibrarySidebar from '@/components/image/ImageLibrarySidebar'
import VideoLibrarySidebar from '@/components/video/VideoLibrarySidebar'

export default function SidebarContext() {
  const pathname = usePathname()

  if (pathname.startsWith('/studio/narrative')) {
    return (
      <Suspense fallback={null}>
        <ConversationSidebar />
      </Suspense>
    )
  }

  if (pathname.startsWith('/studio/image')) {
    return (
      <Suspense fallback={null}>
        <ImageLibrarySidebar />
      </Suspense>
    )
  }

  if (pathname.startsWith('/studio/video')) {
    return (
      <Suspense fallback={null}>
        <VideoLibrarySidebar />
      </Suspense>
    )
  }

  return null
}

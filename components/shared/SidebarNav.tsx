'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const tabs = [
  { label: 'Narrative', href: '/studio/narrative' },
  { label: 'Image', href: '/studio/image' },
  { label: 'Video', href: '/studio/video' },
]

export default function SidebarNav() {
  const pathname = usePathname()

  return (
    <nav className="flex flex-col gap-0.5 px-3">
      {tabs.map(({ label, href }) => {
        const active = pathname.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            className={`px-3 py-2.5 text-xs uppercase tracking-widest transition-colors ${
              active
                ? 'text-[#c9a84c] border-l border-[#c9a84c] pl-[11px]'
                : 'text-[#7a7570] hover:text-[#f0ede8] border-l border-transparent pl-[11px]'
            }`}
          >
            {label}
          </Link>
        )
      })}
    </nav>
  )
}

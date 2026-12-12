import type { Metadata } from 'next'
import { DM_Serif_Display, IBM_Plex_Mono } from 'next/font/google'
import './globals.css'

const dmSerifDisplay = DM_Serif_Display({
  variable: '--font-display',
  subsets: ['latin'],
  weight: '400',
})

const ibmPlexMono = IBM_Plex_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
})

export const metadata: Metadata = {
  title: 'Studio',
  description: 'Trading Content Studio',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${dmSerifDisplay.variable} ${ibmPlexMono.variable} h-full`}>
      <body className="h-full bg-[#0a0a0a] text-[#f0ede8] antialiased" style={{ fontFamily: 'var(--font-mono), monospace' }}>
        {children}
      </body>
    </html>
  )
}

'use client'

import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

function LoginContent() {
  const searchParams = useSearchParams()
  const unauthorized = searchParams.get('error') === 'unauthorized'
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleGoogleSignIn() {
    setError('')
    setLoading(true)

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
      },
    })

    if (error) {
      setError('Could not connect to Google. Try again.')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">

        {/* Brand */}
        <div className="mb-12 text-center">
          <h1
            className="text-5xl text-[#c9a84c] tracking-widest uppercase"
            style={{ fontFamily: 'var(--font-display), serif' }}
          >
            Studio
          </h1>
          <p className="mt-3 text-[#7a7570] text-xs uppercase tracking-widest">
            Trading Content Studio
          </p>
        </div>

        {/* Google Sign In */}
        <button
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 bg-[#111111] border border-[#2a2a2a] text-[#f0ede8] px-4 py-3.5 text-xs uppercase tracking-widest transition-colors hover:border-[#c9a84c] disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ fontFamily: 'var(--font-mono), monospace' }}
        >
          {loading ? (
            <span className="inline-block w-1.5 h-1.5 bg-[#c9a84c] rounded-full animate-pulse" />
          ) : (
            <GoogleIcon />
          )}
          {loading ? 'Connecting...' : 'Continue with Google'}
        </button>

        {unauthorized && (
          <p className="mt-4 text-center text-red-400 text-xs uppercase tracking-widest">
            Access restricted
          </p>
        )}

        {error && (
          <p className="mt-4 text-center text-red-400 text-xs uppercase tracking-widest">
            {error}
          </p>
        )}

        <p className="mt-8 text-center text-[#7a7570] text-xs">
          Access is by invitation only.
        </p>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  )
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  )
}

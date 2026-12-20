'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin() {
    setLoading(true)
    setMessage('')
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    setLoading(false)
    if (error) {
      setMessage(error.message)
    } else {
      router.push('/')
    }
  }

  return (
    <main className="mx-auto mt-16 max-w-sm p-6">
      <h1 className="text-2xl font-bold">Log in</h1>

      <div className="mt-6 flex flex-col gap-3">
        <input
          className="rounded border p-2"
          placeholder="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          className="rounded border p-2"
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button
          className="rounded bg-black p-2 text-white disabled:opacity-50"
          onClick={handleLogin}
          disabled={loading}
        >
          {loading ? 'Please wait...' : 'Log in'}
        </button>
      </div>

      {message && <p className="mt-4 text-sm text-red-600">{message}</p>}

      <p className="mt-6 text-sm">
        <Link className="underline" href="/forgot-password">Forgot password?</Link>
      </p>
      <p className="mt-2 text-sm">
        No account? <Link className="underline" href="/signup">Sign up</Link>
      </p>
    </main>
  )
}
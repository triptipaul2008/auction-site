'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function SignupPage() {
  const router = useRouter()
  const [step, setStep] = useState<'form' | 'code'>('form')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSignup() {
    setLoading(true)
    setMessage('')
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    })
    setLoading(false)
    if (error) {
      setMessage(error.message)
    } else {
      setStep('code')
      setMessage('We sent a 6-digit code to your email.')
    }
  }

  async function handleVerify() {
    setLoading(true)
    setMessage('')
    const { error } = await supabase.auth.verifyOtp({
      email,
      token: code,
      type: 'email',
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
      <h1 className="text-2xl font-bold">Create account</h1>

      {step === 'form' ? (
        <div className="mt-6 flex flex-col gap-3">
          <input
            className="rounded border p-2"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            className="rounded border p-2"
            placeholder="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            className="rounded border p-2"
            placeholder="Password (at least 6 characters)"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            className="rounded bg-black p-2 text-white disabled:opacity-50"
            onClick={handleSignup}
            disabled={loading}
          >
            {loading ? 'Please wait...' : 'Sign up'}
          </button>
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-3">
          <input
            className="rounded border p-2 text-center text-xl tracking-widest"
            placeholder="6-digit code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button
            className="rounded bg-black p-2 text-white disabled:opacity-50"
            onClick={handleVerify}
            disabled={loading}
          >
            {loading ? 'Please wait...' : 'Verify'}
          </button>
        </div>
      )}

      {message && <p className="mt-4 text-sm">{message}</p>}
    </main>
  )
}
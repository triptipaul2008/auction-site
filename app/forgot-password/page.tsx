'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function ForgotPasswordPage() {
  const router = useRouter()
  const [step, setStep] = useState<'email' | 'reset'>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSendCode() {
    setLoading(true)
    setMessage('')
    const { error } = await supabase.auth.resetPasswordForEmail(email)
    setLoading(false)
    if (error) {
      setMessage(error.message)
    } else {
      setStep('reset')
      setMessage('We sent a 6-digit code to your email.')
    }
  }

  async function handleReset() {
    setLoading(true)
    setMessage('')
    const { error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token: code,
      type: 'recovery',
    })
    if (verifyError) {
      setLoading(false)
      setMessage(verifyError.message)
      return
    }
    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    })
    setLoading(false)
    if (updateError) {
      setMessage(updateError.message)
    } else {
      router.push('/')
    }
  }

  return (
    <main className="mx-auto mt-16 max-w-sm p-6">
      <h1 className="text-2xl font-bold">Forgot password</h1>

      {step === 'email' ? (
        <div className="mt-6 flex flex-col gap-3">
          <input
            className="rounded border p-2"
            placeholder="Your email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button
            className="rounded bg-black p-2 text-white disabled:opacity-50"
            onClick={handleSendCode}
            disabled={loading}
          >
            {loading ? 'Please wait...' : 'Send code'}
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
          <input
            className="rounded border p-2"
            placeholder="New password (at least 6 characters)"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <button
            className="rounded bg-black p-2 text-white disabled:opacity-50"
            onClick={handleReset}
            disabled={loading}
          >
            {loading ? 'Please wait...' : 'Set new password'}
          </button>
        </div>
      )}

      {message && <p className="mt-4 text-sm">{message}</p>}

      <p className="mt-6 text-sm">
        <Link className="underline" href="/login">Back to log in</Link>
      </p>
    </main>
  )
}
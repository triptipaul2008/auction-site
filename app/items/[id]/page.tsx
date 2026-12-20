'use client'
import { Suspense, useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'

type Item = {
  id: number
  title: string
  description: string | null
  base_price: number
  status: string
  current_bid: number | null
  highest_bidder: string | null
  auction_ends_at: string | null
  seller_id: string
  listing_images: { url: string }[]
}

type Bid = {
  id: number
  amount: number
  created_at: string
  profiles: { name: string | null } | null
}

function ItemContent() {
  const params = useParams<{ id: string }>()
  const id = Number(params.id)
  const [item, setItem] = useState<Item | null>(null)
  const [bids, setBids] = useState<Bid[]>([])
  const [userId, setUserId] = useState<string | null>(null)
  const [joined, setJoined] = useState(false)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [bidAmount, setBidAmount] = useState('')
  const [timeLeft, setTimeLeft] = useState('')

  const loadAll = useCallback(async () => {
    const { data: itemData } = await supabase
      .from('listings')
      .select(
        'id, title, description, base_price, status, current_bid, highest_bidder, auction_ends_at, seller_id, listing_images(url)'
      )
      .eq('id', id)
      .single()
    setItem(itemData as Item | null)

    const { data: bidData } = await supabase
      .from('bids')
      .select('id, amount, created_at, profiles(name)')
      .eq('listing_id', id)
      .order('amount', { ascending: false })
    setBids((bidData as unknown as Bid[]) ?? [])

    const { data: userData } = await supabase.auth.getUser()
    const uid = userData.user?.id ?? null
    setUserId(uid)
    if (uid) {
      const { data: interest } = await supabase
        .from('interests')
        .select('id')
        .eq('listing_id', id)
        .eq('user_id', uid)
        .eq('status', 'in')
        .maybeSingle()
      setJoined(!!interest)
    } else {
      setJoined(false)
    }
    setLoading(false)
  }, [id])

  // Load data and listen for live changes
  useEffect(() => {
    loadAll()
    const channel = supabase
      .channel('item-' + id)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'listings', filter: `id=eq.${id}` },
        () => loadAll()
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'bids', filter: `listing_id=eq.${id}` },
        () => loadAll()
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [id, loadAll])

  // Countdown timer
  useEffect(() => {
    if (item?.status !== 'auction' || !item.auction_ends_at) {
      setTimeLeft('')
      return
    }
    const end = new Date(item.auction_ends_at).getTime()
    const tick = () => {
      const diff = end - Date.now()
      if (diff <= 0) {
        setTimeLeft('Auction ended')
        return
      }
      const h = Math.floor(diff / 3600000)
      const m = Math.floor((diff % 3600000) / 60000)
      const s = Math.floor((diff % 60000) / 1000)
      setTimeLeft(`${h}h ${m}m ${s}s left`)
    }
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [item?.status, item?.auction_ends_at])

  async function handleJoin() {
    setBusy(true)
    setMessage('')
    const { error } = await supabase.rpc('express_interest', {
      p_listing: id,
    })
    setBusy(false)
    if (error) {
      setMessage(error.message)
    } else {
      setMessage(
        "You're in! If another person also joins, a 24-hour auction starts."
      )
      loadAll()
    }
  }

  async function handleBid() {
    const amount = Number(bidAmount)
    if (!amount) {
      setMessage('Enter a bid amount.')
      return
    }
    setBusy(true)
    setMessage('')
    const { error } = await supabase.rpc('place_bid', {
      p_listing: id,
      p_amount: amount,
    })
    setBusy(false)
    if (error) {
      setMessage(error.message)
    } else {
      setBidAmount('')
      setMessage('Your bid has been placed! ✅')
    }
  }

  if (loading) return <main className="p-6">Loading...</main>
  if (!item) return <main className="p-6">Item not found.</main>

  const isSeller = userId === item.seller_id
  const auctionEnded = timeLeft === 'Auction ended'

  return (
    <main className="mx-auto max-w-2xl p-6">
      <Link className="text-sm underline" href="/">
        ← Back to all items
      </Link>

      {item.listing_images[0] ? (
        <img
          src={item.listing_images[0].url}
          alt={item.title}
          className="mt-4 h-80 w-full rounded-lg object-cover"
        />
      ) : (
        <div className="mt-4 flex h-80 w-full items-center justify-center rounded-lg bg-gray-500/20">
          No photo
        </div>
      )}

      <h1 className="mt-4 text-2xl font-bold">{item.title}</h1>
      <p className="mt-2">{item.description}</p>
      <p className="mt-4 text-lg font-semibold">
        Base price: ₹{item.base_price}
      </p>
      <p className="text-sm opacity-70">Status: {item.status}</p>

      {/* Join button */}
      {(item.status === 'open' || item.status === 'auction') &&
        !isSeller &&
        !joined &&
        userId && (
          <button
            className="mt-6 rounded bg-black p-3 text-white disabled:opacity-50"
            onClick={handleJoin}
            disabled={busy}
          >
            {busy ? 'Please wait...' : 'Buy / Join auction'}
          </button>
        )}

      {!userId && (
        <p className="mt-6 text-sm">
          <Link className="underline" href="/login">
            Log in
          </Link>{' '}
          to buy or join the auction.
        </p>
      )}

      {joined && item.status === 'open' && (
        <p className="mt-6 text-sm">
          You've joined. Waiting for one more person to start the auction.
        </p>
      )}

      {isSeller && (
        <p className="mt-6 text-sm">This is your item.</p>
      )}

      {/* Auction section */}
      {item.status === 'auction' && (
        <section className="mt-6 rounded-lg border p-4">
          <h2 className="text-lg font-semibold">🔨 Live auction</h2>
          <p className="mt-1 text-sm font-medium">{timeLeft}</p>
          <p className="mt-2">
            Current bid:{' '}
            <strong>
              {item.current_bid ? `₹${item.current_bid}` : 'No bids yet'}
            </strong>
          </p>
          {item.highest_bidder && item.highest_bidder === userId && (
            <p className="text-sm text-green-600">
              You are the highest bidder!
            </p>
          )}

          {joined && !isSeller && !auctionEnded && (
            <div className="mt-4 flex gap-2">
              <input
                className="flex-1 rounded border p-2"
                type="number"
                placeholder={`Your bid (min ₹${
                  item.current_bid ? item.current_bid + 1 : item.base_price
                })`}
                value={bidAmount}
                onChange={(e) => setBidAmount(e.target.value)}
              />
              <button
                className="rounded bg-black px-4 text-white disabled:opacity-50"
                onClick={handleBid}
                disabled={busy}
              >
                Place bid
              </button>
            </div>
          )}

          <h3 className="mt-4 font-semibold">Bids</h3>
          {bids.length === 0 && (
            <p className="text-sm opacity-70">No bids yet.</p>
          )}
          <ul className="mt-1 text-sm">
            {bids.map((b) => (
              <li key={b.id} className="border-b py-1">
                ₹{b.amount} by {b.profiles?.name ?? 'Someone'} at{' '}
                {new Date(b.created_at).toLocaleTimeString()}
              </li>
            ))}
          </ul>
        </section>
      )}

      {message && <p className="mt-4 text-sm">{message}</p>}
    </main>
  )
}

export default function ItemPage() {
  return (
    <Suspense fallback={<main className="p-6">Loading...</main>}>
      <ItemContent />
    </Suspense>
  )
}
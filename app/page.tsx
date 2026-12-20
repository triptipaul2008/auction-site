'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'

type Listing = {
  id: number
  title: string
  base_price: number
  status: string
  listing_images: { url: string }[]
}

export default function Home() {
  const [items, setItems] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('listings')
      .select('id, title, base_price, status, listing_images(url)')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setItems((data as Listing[]) ?? [])
        setLoading(false)
      })
  }, [])

  return (
    <main className="mx-auto max-w-5xl p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Auction Site</h1>
        <nav className="flex gap-4 text-sm">
          <Link className="underline" href="/sell">Sell an item</Link>
          <Link className="underline" href="/login">Log in</Link>
          <Link className="underline" href="/signup">Sign up</Link>
        </nav>
      </header>

      <h2 className="mt-8 text-xl font-semibold">Items for sale</h2>

      {loading && <p className="mt-4">Loading...</p>}
      {!loading && items.length === 0 && (
        <p className="mt-4">No items yet.</p>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <Link
            key={item.id}
            href={`/items/${item.id}`}
            className="rounded-lg border p-3 hover:bg-gray-500/10"
          >
            {item.listing_images[0] ? (
              <img
                src={item.listing_images[0].url}
                alt={item.title}
                className="h-48 w-full rounded object-cover"
              />
            ) : (
              <div className="flex h-48 w-full items-center justify-center rounded bg-gray-500/20 text-sm">
                No photo
              </div>
            )}
            <h3 className="mt-3 font-semibold">{item.title}</h3>
            <p className="text-sm">Base price: ₹{item.base_price}</p>
            <p className="text-xs opacity-70">Status: {item.status}</p>
          </Link>
        ))}
      </div>
    </main>
  )
}
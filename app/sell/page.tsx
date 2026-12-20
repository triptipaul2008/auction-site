'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function SellPage() {
  const router = useRouter()
  const [userId, setUserId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [basePrice, setBasePrice] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        router.push('/login')
      } else {
        setUserId(data.user.id)
      }
    })
  }, [router])

  async function handleSubmit() {
    if (!userId) return
    if (!title || !basePrice) {
      setMessage('Please enter a title and a base price.')
      return
    }
    if (Number(basePrice) <= 0) {
      setMessage('Base price must be more than 0.')
      return
    }

    setLoading(true)
    setMessage('')

    // 1. Save the item
    const { data: listing, error } = await supabase
      .from('listings')
      .insert({
        seller_id: userId,
        title,
        description,
        base_price: Number(basePrice),
      })
      .select()
      .single()

    if (error || !listing) {
      setLoading(false)
      setMessage(error?.message ?? 'Could not save the item.')
      return
    }

    // 2. Upload each photo to storage and save its link
    for (const file of files) {
      const path = `${userId}/${crypto.randomUUID()}-${file.name}`
      const { error: uploadError } = await supabase.storage
        .from('listing-images')
        .upload(path, file)

      if (uploadError) {
        setLoading(false)
        setMessage('Photo upload failed: ' + uploadError.message)
        return
      }

      const { data: urlData } = supabase.storage
        .from('listing-images')
        .getPublicUrl(path)

      await supabase.from('listing_images').insert({
        listing_id: listing.id,
        url: urlData.publicUrl,
      })
    }

    setLoading(false)
    setTitle('')
    setDescription('')
    setBasePrice('')
    setFiles([])
    setMessage('Your item has been listed! ✅')
  }

  return (
    <main className="mx-auto mt-10 max-w-lg p-6">
      <h1 className="text-2xl font-bold">Sell an item</h1>

      <div className="mt-6 flex flex-col gap-3">
        <input
          className="rounded border p-2"
          placeholder="Item title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          className="rounded border p-2"
          placeholder="Description"
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <input
          className="rounded border p-2"
          placeholder="Base price (₹)"
          type="number"
          min="1"
          value={basePrice}
          onChange={(e) => setBasePrice(e.target.value)}
        />
                <label className="cursor-pointer rounded-lg border-2 border-dashed p-6 text-center hover:bg-gray-500/10">
          <span className="block text-lg">📷 Click here to add photos</span>
          <span className="block text-sm opacity-70">
            You can choose more than one
          </span>
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          />
        </label>
        {files.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {files.map((file) => (
              <img
                key={file.name + file.size}
                src={URL.createObjectURL(file)}
                alt={file.name}
                className="h-20 w-20 rounded object-cover"
              />
            ))}
          </div>
        )}
        <button
          className="rounded bg-black p-2 text-white disabled:opacity-50"
          onClick={handleSubmit}
          disabled={loading || !userId}
        >
          {loading ? 'Listing...' : 'List item'}
        </button>
      </div>

      {message && <p className="mt-4 text-sm">{message}</p>}
    </main>
  )
}
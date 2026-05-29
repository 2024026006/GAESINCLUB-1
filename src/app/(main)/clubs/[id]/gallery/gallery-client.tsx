'use client'

import { useState, useRef } from 'react'
import Image from 'next/image'
import { toast } from 'sonner'
import { Upload, ImageIcon } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface GalleryItemWithProfile {
  id: string
  club_id: string
  uploader_id: string
  album_id: string | null
  storage_path: string
  caption: string | null
  type: 'image' | 'video'
  created_at: string
  profiles: { name: string } | null
}

interface Props {
  clubId: string
  items: GalleryItemWithProfile[]
  userId: string
  canUpload: boolean
}

export default function GalleryClient({ clubId, items: initialItems, userId, canUpload }: Props) {
  const [items, setItems] = useState(initialItems)
  const [uploading, setUploading] = useState(false)
  const [selectedItem, setSelectedItem] = useState<GalleryItemWithProfile | null>(null)
  const [caption, setCaption] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!

  function getImageUrl(path: string, width = 300) {
    return `${supabaseUrl}/storage/v1/object/public/gallery/${path}?width=${width}&resize=cover`
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 10 * 1024 * 1024) {
      toast.error('파일 크기는 10MB 이하여야 합니다')
      return
    }

    setUploading(true)
    const supabase = createClient()
    const ext = file.name.split('.').pop()
    const path = `${clubId}/${crypto.randomUUID()}.${ext}`

    const { error: uploadError } = await supabase.storage.from('gallery').upload(path, file)
    if (uploadError) { toast.error(uploadError.message); setUploading(false); return }

    const { data: item, error } = await supabase
      .from('gallery_items')
      .insert({
        club_id: clubId,
        uploader_id: userId,
        storage_path: path,
        type: file.type.startsWith('video') ? 'video' : 'image',
        caption: caption || null,
      })
      .select(`*, profiles(name)`)
      .single()

    if (error) { toast.error(error.message); setUploading(false); return }
    setItems((prev) => [item, ...prev])
    setCaption('')
    if (fileInputRef.current) fileInputRef.current.value = ''
    toast.success('업로드 완료')
    setUploading(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">갤러리</h2>
        {canUpload && (
          <div className="flex items-center gap-2">
            <Input
              placeholder="캡션 (선택)"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-40 h-8 text-sm"
            />
            <Button size="sm" onClick={() => fileInputRef.current?.click()} disabled={uploading} className="gap-1">
              <Upload className="h-4 w-4" />
              {uploading ? '업로드 중...' : '사진 추가'}
            </Button>
            <input ref={fileInputRef} type="file" accept="image/*,video/*" className="hidden" onChange={handleUpload} />
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <ImageIcon className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p>아직 등록된 사진이 없습니다</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => setSelectedItem(item)}
              className="aspect-square relative rounded-lg overflow-hidden bg-gray-100 hover:opacity-90 transition-opacity"
            >
              <Image
                src={getImageUrl(item.storage_path, 300)}
                alt={item.caption ?? '갤러리 이미지'}
                fill
                className="object-cover"
                unoptimized
              />
            </button>
          ))}
        </div>
      )}

      <Dialog open={!!selectedItem} onOpenChange={(open) => !open && setSelectedItem(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedItem?.caption ?? '갤러리 이미지'}</DialogTitle>
          </DialogHeader>
          {selectedItem && (
            <div className="space-y-2">
              <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-black">
                <Image
                  src={getImageUrl(selectedItem.storage_path, 1200)}
                  alt={selectedItem.caption ?? ''}
                  fill
                  className="object-contain"
                  unoptimized
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {selectedItem.profiles?.name} · {new Date(selectedItem.created_at).toLocaleDateString('ko-KR')}
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

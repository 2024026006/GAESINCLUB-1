'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'
import { Pin, Heart, MessageCircle, Trash2, Plus } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import type { ClubMember } from '@/types/database'

const postSchema = z.object({
  title: z.string().min(1, '제목을 입력하세요'),
  content: z.string().min(1, '내용을 입력하세요'),
  is_pinned: z.boolean(),
})

type PostFormData = z.infer<typeof postSchema>

interface PostWithProfile {
  id: string
  club_id: string
  author_id: string
  title: string
  content: string
  is_pinned: boolean
  like_count: number
  image_urls: string[] | null
  created_at: string
  updated_at: string
  profiles: { name: string; avatar_url: string | null } | null
}

interface Props {
  clubId: string
  posts: PostWithProfile[]
  membership: Pick<ClubMember, 'role'> | null
  userId: string
  userLikes: string[]
}

export default function BoardClient({ clubId, posts: initialPosts, membership, userId, userLikes: initialLikes }: Props) {
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [posts, setPosts] = useState(initialPosts)
  const [likedSet, setLikedSet] = useState(new Set(initialLikes))
  const { register, handleSubmit, reset, formState: { errors } } = useForm<PostFormData>({
    resolver: zodResolver(postSchema),
    defaultValues: { is_pinned: false },
  })

  const isStaff = membership?.role === 'staff' || membership?.role === 'president'

  async function onSubmit(data: PostFormData) {
    setLoading(true)
    const supabase = createClient()
    const { data: post, error } = await supabase
      .from('posts')
      .insert({ ...data, club_id: clubId, author_id: userId })
      .select(`*, profiles(name, avatar_url)`)
      .single()

    if (error) { toast.error(error.message); setLoading(false); return }
    setPosts([post, ...posts])
    reset()
    setShowForm(false)
    toast.success('게시글이 작성되었습니다')
    setLoading(false)
  }

  async function handleLike(postId: string) {
    const supabase = createClient()
    const isLiked = likedSet.has(postId)
    if (isLiked) {
      await supabase.from('likes').delete().eq('user_id', userId).eq('post_id', postId)
      setLikedSet((s) => { const n = new Set(s); n.delete(postId); return n })
      setPosts((ps) => ps.map((p) => p.id === postId ? { ...p, like_count: p.like_count - 1 } : p))
    } else {
      await supabase.from('likes').insert({ user_id: userId, post_id: postId })
      setLikedSet((s) => { const n = new Set(s); n.add(postId); return n })
      setPosts((ps) => ps.map((p) => p.id === postId ? { ...p, like_count: p.like_count + 1 } : p))
    }
  }

  async function handleDelete(postId: string) {
    if (!confirm('게시글을 삭제하시겠습니까?')) return
    const supabase = createClient()
    const { error } = await supabase.from('posts').delete().eq('id', postId)
    if (error) { toast.error(error.message); return }
    setPosts((ps) => ps.filter((p) => p.id !== postId))
    toast.success('게시글이 삭제되었습니다')
  }

  const pinnedPosts = posts.filter((p) => p.is_pinned)
  const normalPosts = posts.filter((p) => !p.is_pinned)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">게시판</h2>
        {membership && (
          <Button size="sm" onClick={() => setShowForm(true)} className="gap-1">
            <Plus className="h-4 w-4" />글쓰기
          </Button>
        )}
      </div>

      {pinnedPosts.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground flex items-center gap-1"><Pin className="h-3 w-3" />고정 공지</p>
          {pinnedPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              userId={userId}
              isLiked={likedSet.has(post.id)}
              isStaff={!!isStaff}
              onLike={handleLike}
              onDelete={handleDelete}
              pinned
            />
          ))}
        </div>
      )}

      <div className="space-y-2">
        {normalPosts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            userId={userId}
            isLiked={likedSet.has(post.id)}
            isStaff={!!isStaff}
            onLike={handleLike}
            onDelete={handleDelete}
          />
        ))}
        {normalPosts.length === 0 && pinnedPosts.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <MessageCircle className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>아직 게시글이 없습니다</p>
          </div>
        )}
      </div>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader><DialogTitle>게시글 작성</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>제목</Label>
              <Input placeholder="제목을 입력하세요" {...register('title')} />
              {errors.title && <p className="text-sm text-red-500">{errors.title.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>내용</Label>
              <Textarea placeholder="내용을 입력하세요" rows={6} {...register('content')} />
              {errors.content && <p className="text-sm text-red-500">{errors.content.message}</p>}
            </div>
            {isStaff && (
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" {...register('is_pinned')} className="rounded" />
                공지 고정
              </label>
            )}
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>취소</Button>
              <Button type="submit" disabled={loading}>{loading ? '등록 중...' : '등록'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function PostCard({ post, userId, isLiked, isStaff, onLike, onDelete, pinned }: {
  post: PostWithProfile
  userId: string
  isLiked: boolean
  isStaff: boolean
  onLike: (id: string) => void
  onDelete: (id: string) => void
  pinned?: boolean
}) {
  const [expanded, setExpanded] = useState(false)
  const canDelete = isStaff || post.author_id === userId

  return (
    <Card className={pinned ? 'border-green-200 bg-green-50' : ''}>
      <CardHeader className="pb-2 cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {pinned && <Pin className="h-3.5 w-3.5 text-green-600 shrink-0" />}
            <span className="font-medium text-sm line-clamp-1">{post.title}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {canDelete && (
              <button
                onClick={(e) => { e.stopPropagation(); onDelete(post.id) }}
                className="text-muted-foreground hover:text-red-500 p-1"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Avatar className="h-4 w-4">
            <AvatarFallback className="text-[8px]">{post.profiles?.name?.slice(0, 1)}</AvatarFallback>
          </Avatar>
          <span>{post.profiles?.name}</span>
          <span>{format(new Date(post.created_at), 'MM.dd HH:mm', { locale: ko })}</span>
        </div>
      </CardHeader>
      {expanded && (
        <CardContent className="pt-0 space-y-3">
          <Separator />
          <p className="text-sm whitespace-pre-wrap">{post.content}</p>
          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={() => onLike(post.id)}
              className={`flex items-center gap-1 text-sm transition-colors ${isLiked ? 'text-red-500' : 'text-muted-foreground hover:text-red-500'}`}
            >
              <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
              {post.like_count}
            </button>
          </div>
        </CardContent>
      )}
    </Card>
  )
}

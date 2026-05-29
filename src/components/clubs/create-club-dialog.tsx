'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { CLUB_CATEGORIES } from '@/lib/constants'

const schema = z.object({
  name: z.string().min(1, '동아리 이름을 입력하세요'),
  category: z.enum(['교양', '학술', '문화', '봉사', '체육', '종교']),
  tagline: z.string().min(1, '한 줄 소개를 입력하세요').max(100),
  description: z.string().min(10, '상세 소개는 10자 이상이어야 합니다'),
  recruit_status: z.enum(['open', 'closed']),
})

type FormData = z.infer<typeof schema>

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function CreateClubDialog({ open, onOpenChange }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, setValue, formState: { errors }, reset } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { recruit_status: 'open' },
  })

  async function onSubmit(data: FormData) {
    setLoading(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { toast.error('로그인이 필요합니다'); setLoading(false); return }

    const { data: club, error } = await supabase
      .from('clubs')
      .insert({ ...data, president_id: user.id })
      .select()
      .single()

    if (error) { toast.error(error.message); setLoading(false); return }

    await supabase.from('club_members').insert({
      club_id: club.id,
      user_id: user.id,
      role: 'president',
    })

    toast.success('동아리가 개설되었습니다!')
    reset()
    onOpenChange(false)
    router.push(`/clubs/${club.id}`)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>동아리 개설</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>동아리 이름</Label>
            <Input placeholder="동아리 이름" {...register('name')} />
            {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>분야</Label>
              <Select onValueChange={(v: string | null) => { if (v) setValue('category', v as typeof CLUB_CATEGORIES[number]) }}>
                <SelectTrigger><SelectValue placeholder="분야 선택" /></SelectTrigger>
                <SelectContent>
                  {CLUB_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category && <p className="text-sm text-red-500">{errors.category.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>모집 상태</Label>
              <Select onValueChange={(v: string | null) => { if (v) setValue('recruit_status', v as 'open' | 'closed') }} defaultValue="open">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">모집 중</SelectItem>
                  <SelectItem value="closed">마감</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>한 줄 소개</Label>
            <Input placeholder="동아리를 한 줄로 소개해주세요" {...register('tagline')} />
            {errors.tagline && <p className="text-sm text-red-500">{errors.tagline.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>상세 소개</Label>
            <Textarea placeholder="동아리 활동, 목표 등을 자세히 소개해주세요" rows={4} {...register('description')} />
            {errors.description && <p className="text-sm text-red-500">{errors.description.message}</p>}
          </div>
          <div className="flex gap-2 justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>취소</Button>
            <Button type="submit" disabled={loading}>{loading ? '개설 중...' : '개설하기'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

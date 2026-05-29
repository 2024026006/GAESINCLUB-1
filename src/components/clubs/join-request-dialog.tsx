'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'

const schema = z.object({
  message: z.string().max(500, '500자 이하로 입력해주세요').optional(),
})

type FormData = z.infer<typeof schema>

interface Props {
  clubId: string
  clubName: string
}

export default function JoinRequestDialog({ clubId, clubName }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function onSubmit(data: FormData) {
    setLoading(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { toast.error('로그인이 필요합니다'); setLoading(false); return }

    const { error } = await supabase.from('join_requests').insert({
      club_id: clubId,
      user_id: user.id,
      message: data.message || null,
    })

    if (error) {
      toast.error(error.code === '23505' ? '이미 신청한 동아리입니다' : error.message)
      setLoading(false)
      return
    }

    toast.success('가입 신청이 완료되었습니다. 승인을 기다려주세요.')
    setOpen(false)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button>가입 신청</Button>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{clubName} 가입 신청</DialogTitle>
          <DialogDescription>지원 동기를 작성하면 방장이 검토 후 승인합니다</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>지원 동기 (선택)</Label>
            <Textarea
              placeholder="이 동아리에 지원하는 이유를 작성해주세요"
              rows={4}
              {...register('message')}
            />
            {errors.message && <p className="text-sm text-red-500">{errors.message.message}</p>}
          </div>
          <div className="flex gap-2 justify-end">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>취소</Button>
            <Button type="submit" disabled={loading}>{loading ? '제출 중...' : '신청하기'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

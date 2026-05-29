'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { ALLOWED_EMAIL_DOMAINS } from '@/lib/constants'

const schema = z.object({
  email: z.string().email('올바른 이메일 형식이 아닙니다').refine(
    (email) => ALLOWED_EMAIL_DOMAINS.some((domain) => email.endsWith(domain)),
    { message: '충북대학교 이메일만 가능합니다' }
  ),
})

type FormData = z.infer<typeof schema>

export default function ResetPasswordPage() {
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function onSubmit(data: FormData) {
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.resetPasswordForEmail(data.email)
    if (error) {
      toast.error(error.message)
      setLoading(false)
      return
    }
    setSent(true)
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-blue-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">비밀번호 재설정</CardTitle>
          <CardDescription>가입하신 이메일로 재설정 링크를 보내드립니다</CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="text-center space-y-4">
              <div className="text-5xl">📧</div>
              <p className="text-sm text-muted-foreground">이메일로 비밀번호 재설정 링크를 발송했습니다. 받은 편지함을 확인해주세요.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">충북대 이메일</Label>
                <Input id="email" type="email" placeholder="student@chungbuk.ac.kr" {...register('email')} />
                {errors.email && <p className="text-sm text-red-500">{errors.email.message}</p>}
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? '발송 중...' : '재설정 링크 발송'}
              </Button>
            </form>
          )}
        </CardContent>
        <CardFooter className="text-sm text-center text-muted-foreground">
          <p className="w-full"><Link href="/login" className="text-primary font-medium hover:underline">로그인으로 돌아가기</Link></p>
        </CardFooter>
      </Card>
    </div>
  )
}

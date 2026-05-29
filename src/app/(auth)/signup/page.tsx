'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ALLOWED_EMAIL_DOMAINS, DEPARTMENTS } from '@/lib/constants'

const emailSchema = z.object({
  email: z.string().email('올바른 이메일 형식이 아닙니다').refine(
    (email) => ALLOWED_EMAIL_DOMAINS.some((domain) => email.endsWith(domain)),
    { message: '충북대학교 이메일(@chungbuk.ac.kr 또는 @cbnu.ac.kr)만 가입 가능합니다' }
  ),
  password: z.string().min(8, '비밀번호는 8자 이상이어야 합니다'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: '비밀번호가 일치하지 않습니다',
  path: ['confirmPassword'],
})

const profileSchema = z.object({
  name: z.string().min(2, '이름은 2자 이상이어야 합니다'),
  student_id: z.string().regex(/^\d{10}$/, '학번은 10자리 숫자여야 합니다'),
  department: z.string().min(1, '학과를 선택해주세요'),
  status: z.enum(['enrolled', 'leave', 'graduated']),
  contact: z.string().regex(/^01[0-9]-\d{4}-\d{4}$/, '연락처 형식: 010-0000-0000'),
})

type EmailFormData = z.infer<typeof emailSchema>
type ProfileFormData = z.infer<typeof profileSchema>

export default function SignupPage() {
  const router = useRouter()
  const [step, setStep] = useState<'email' | 'otp' | 'profile'>('email')
  const [loading, setLoading] = useState(false)
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')

  const emailForm = useForm<EmailFormData>({ resolver: zodResolver(emailSchema) })
  const profileForm = useForm<ProfileFormData>({ resolver: zodResolver(profileSchema) })

  async function onEmailSubmit(data: EmailFormData) {
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: { emailRedirectTo: undefined },
    })
    if (error) {
      toast.error(error.message)
      setLoading(false)
      return
    }
    setEmail(data.email)
    setStep('otp')
    toast.success('인증 코드가 이메일로 발송되었습니다')
    setLoading(false)
  }

  async function onOtpSubmit() {
    if (otp.length !== 6) {
      toast.error('6자리 인증 코드를 입력해주세요')
      return
    }
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.verifyOtp({ email, token: otp, type: 'email' })
    if (error) {
      toast.error('인증 코드가 올바르지 않습니다')
      setLoading(false)
      return
    }
    setStep('profile')
    setLoading(false)
  }

  async function onProfileSubmit(data: ProfileFormData) {
    setLoading(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      toast.error('세션이 만료되었습니다. 다시 시도해주세요.')
      setLoading(false)
      return
    }
    const { error } = await supabase.from('profiles').insert({
      id: user.id,
      name: data.name,
      student_id: data.student_id,
      department: data.department,
      status: data.status,
      contact: data.contact,
    })
    if (error) {
      if (error.code === '23505') {
        toast.error('이미 가입된 학번입니다')
      } else {
        toast.error(error.message)
      }
      setLoading(false)
      return
    }
    toast.success('회원가입이 완료되었습니다!')
    router.push('/clubs')
    router.refresh()
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-blue-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="text-4xl mb-2">🏫</div>
          <CardTitle className="text-2xl">회원가입</CardTitle>
          <CardDescription>
            {step === 'email' && '충북대 이메일로 가입하세요'}
            {step === 'otp' && '이메일로 발송된 인증 코드를 입력하세요'}
            {step === 'profile' && '추가 정보를 입력해주세요'}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {step === 'email' && (
            <form onSubmit={emailForm.handleSubmit(onEmailSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">충북대 이메일</Label>
                <Input id="email" type="email" placeholder="student@chungbuk.ac.kr" {...emailForm.register('email')} />
                {emailForm.formState.errors.email && <p className="text-sm text-red-500">{emailForm.formState.errors.email.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">비밀번호</Label>
                <Input id="password" type="password" placeholder="8자 이상" {...emailForm.register('password')} />
                {emailForm.formState.errors.password && <p className="text-sm text-red-500">{emailForm.formState.errors.password.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">비밀번호 확인</Label>
                <Input id="confirmPassword" type="password" placeholder="비밀번호 재입력" {...emailForm.register('confirmPassword')} />
                {emailForm.formState.errors.confirmPassword && <p className="text-sm text-red-500">{emailForm.formState.errors.confirmPassword.message}</p>}
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? '처리 중...' : '인증 코드 발송'}
              </Button>
            </form>
          )}

          {step === 'otp' && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground text-center">{email}로 발송된 6자리 코드를 입력하세요</p>
              <div className="space-y-2">
                <Label htmlFor="otp">인증 코드</Label>
                <Input
                  id="otp"
                  maxLength={6}
                  placeholder="123456"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  className="text-center text-xl tracking-widest"
                />
              </div>
              <Button className="w-full" onClick={onOtpSubmit} disabled={loading || otp.length !== 6}>
                {loading ? '확인 중...' : '인증 완료'}
              </Button>
            </div>
          )}

          {step === 'profile' && (
            <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">이름</Label>
                <Input id="name" placeholder="홍길동" {...profileForm.register('name')} />
                {profileForm.formState.errors.name && <p className="text-sm text-red-500">{profileForm.formState.errors.name.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="student_id">학번</Label>
                <Input id="student_id" placeholder="2021000000" {...profileForm.register('student_id')} />
                {profileForm.formState.errors.student_id && <p className="text-sm text-red-500">{profileForm.formState.errors.student_id.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>소속 학과</Label>
                <Select onValueChange={(v: string | null) => { if (v) profileForm.setValue('department', v) }}>
                  <SelectTrigger>
                    <SelectValue placeholder="학과 선택" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {DEPARTMENTS.map((college) => (
                      <div key={college.college}>
                        <div className="px-2 py-1 text-xs font-semibold text-muted-foreground bg-muted">{college.college}</div>
                        {college.departments.map((dept) => (
                          <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                        ))}
                      </div>
                    ))}
                  </SelectContent>
                </Select>
                {profileForm.formState.errors.department && <p className="text-sm text-red-500">{profileForm.formState.errors.department.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>재학 상태</Label>
                <Select onValueChange={(v: string | null) => { if (v) profileForm.setValue('status', v as 'enrolled' | 'leave' | 'graduated') }}>
                  <SelectTrigger>
                    <SelectValue placeholder="상태 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="enrolled">재학</SelectItem>
                    <SelectItem value="leave">휴학</SelectItem>
                    <SelectItem value="graduated">졸업</SelectItem>
                  </SelectContent>
                </Select>
                {profileForm.formState.errors.status && <p className="text-sm text-red-500">{profileForm.formState.errors.status.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact">연락처</Label>
                <Input id="contact" placeholder="010-0000-0000" {...profileForm.register('contact')} />
                {profileForm.formState.errors.contact && <p className="text-sm text-red-500">{profileForm.formState.errors.contact.message}</p>}
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? '처리 중...' : '가입 완료'}
              </Button>
            </form>
          )}
        </CardContent>

        <CardFooter className="text-sm text-center text-muted-foreground">
          <p className="w-full">이미 계정이 있으신가요? <Link href="/login" className="text-primary font-medium hover:underline">로그인</Link></p>
        </CardFooter>
      </Card>
    </div>
  )
}

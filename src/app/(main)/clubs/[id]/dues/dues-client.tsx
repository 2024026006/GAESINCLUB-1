'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Plus, TrendingUp, TrendingDown, Wallet } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import type { MemberRole } from '@/types/database'

const incomeSchema = z.object({
  payer_id: z.string().min(1, '납부자를 선택하세요'),
  amount: z.number().positive('금액을 입력하세요'),
  paid_at: z.string().min(1, '날짜를 입력하세요'),
  note: z.string().optional(),
})

const expenseSchema = z.object({
  item: z.string().min(1, '항목을 입력하세요'),
  amount: z.number().positive('금액을 입력하세요'),
  spent_at: z.string().min(1, '날짜를 입력하세요'),
})

type IncomeFormData = z.infer<typeof incomeSchema>
type ExpenseFormData = z.infer<typeof expenseSchema>

interface IncomeWithProfile {
  id: string
  club_id: string
  payer_id: string
  amount: number
  paid_at: string
  note: string | null
  profiles: { name: string } | null
}

interface ExpenseRow {
  id: string
  club_id: string
  item: string
  amount: number
  spent_at: string
  receipt_url: string | null
}

interface MemberRow {
  user_id: string
  profiles: { name: string } | null
}

interface Props {
  clubId: string
  incomes: IncomeWithProfile[]
  expenses: ExpenseRow[]
  members: MemberRow[]
  totalIncome: number
  totalExpense: number
  myRole: MemberRole
  userId: string
}

export default function DuesClient({ clubId, incomes: init_i, expenses: init_e, members, totalIncome, totalExpense, myRole }: Props) {
  const [incomes, setIncomes] = useState(init_i)
  const [expenses, setExpenses] = useState(init_e)
  const [showIncome, setShowIncome] = useState(false)
  const [showExpense, setShowExpense] = useState(false)
  const [loading, setLoading] = useState(false)
  const isStaff = myRole === 'staff' || myRole === 'president'

  const paidUserIds = new Set(incomes.map((i) => i.payer_id))
  const unpaidMembers = members.filter((m) => !paidUserIds.has(m.user_id))

  const incomeForm = useForm<IncomeFormData>({ resolver: zodResolver(incomeSchema) })
  const expenseForm = useForm<ExpenseFormData>({ resolver: zodResolver(expenseSchema) })

  async function onIncomeSubmit(data: IncomeFormData) {
    setLoading(true)
    const supabase = createClient()
    const { data: inc, error } = await supabase
      .from('dues_income')
      .insert({ ...data, club_id: clubId })
      .select(`*, profiles(name)`)
      .single()
    if (error) { toast.error(error.message); setLoading(false); return }
    setIncomes((prev) => [inc, ...prev])
    incomeForm.reset()
    setShowIncome(false)
    toast.success('입금 내역이 등록되었습니다')
    setLoading(false)
  }

  async function onExpenseSubmit(data: ExpenseFormData) {
    setLoading(true)
    const supabase = createClient()
    const { data: exp, error } = await supabase
      .from('dues_expense')
      .insert({ ...data, club_id: clubId })
      .select()
      .single()
    if (error) { toast.error(error.message); setLoading(false); return }
    setExpenses((prev) => [exp, ...prev])
    expenseForm.reset()
    setShowExpense(false)
    toast.success('지출 내역이 등록되었습니다')
    setLoading(false)
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <Card className="bg-green-50 border-green-200">
          <CardContent className="pt-4 text-center">
            <TrendingUp className="h-5 w-5 text-green-600 mx-auto mb-1" />
            <p className="text-xs text-muted-foreground">총 입금</p>
            <p className="font-bold text-green-700">{(totalIncome).toLocaleString()}원</p>
          </CardContent>
        </Card>
        <Card className="bg-red-50 border-red-200">
          <CardContent className="pt-4 text-center">
            <TrendingDown className="h-5 w-5 text-red-600 mx-auto mb-1" />
            <p className="text-xs text-muted-foreground">총 지출</p>
            <p className="font-bold text-red-700">{totalExpense.toLocaleString()}원</p>
          </CardContent>
        </Card>
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-4 text-center">
            <Wallet className="h-5 w-5 text-blue-600 mx-auto mb-1" />
            <p className="text-xs text-muted-foreground">잔액</p>
            <p className="font-bold text-blue-700">{(totalIncome - totalExpense).toLocaleString()}원</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="status">
        <TabsList className="w-full">
          <TabsTrigger value="status" className="flex-1">납부 현황</TabsTrigger>
          <TabsTrigger value="income" className="flex-1">입금 내역</TabsTrigger>
          <TabsTrigger value="expense" className="flex-1">지출 내역</TabsTrigger>
        </TabsList>

        <TabsContent value="status" className="space-y-3 mt-4">
          <div>
            <p className="text-sm font-medium text-green-700 mb-2">납부 완료 ({paidUserIds.size}명)</p>
            <div className="flex flex-wrap gap-2">
              {incomes.map((i) => (
                <Badge key={i.id} variant="secondary" className="bg-green-100 text-green-800">
                  {i.profiles?.name} ({i.amount.toLocaleString()}원)
                </Badge>
              ))}
            </div>
          </div>
          <div>
            <p className="text-sm font-medium text-red-700 mb-2">미납 ({unpaidMembers.length}명)</p>
            <div className="flex flex-wrap gap-2">
              {unpaidMembers.map((m) => (
                <Badge key={m.user_id} variant="outline" className="border-red-300 text-red-700">
                  {m.profiles?.name}
                </Badge>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="income" className="mt-4 space-y-3">
          {isStaff && (
            <Button size="sm" onClick={() => setShowIncome(true)} className="gap-1 w-full">
              <Plus className="h-4 w-4" />입금 등록
            </Button>
          )}
          {incomes.map((i) => (
            <div key={i.id} className="flex justify-between items-center p-3 bg-green-50 rounded-lg text-sm">
              <div>
                <span className="font-medium">{i.profiles?.name}</span>
                {i.note && <span className="text-muted-foreground ml-2 text-xs">{i.note}</span>}
              </div>
              <div className="text-right">
                <p className="font-medium text-green-700">+{i.amount.toLocaleString()}원</p>
                <p className="text-xs text-muted-foreground">{i.paid_at}</p>
              </div>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="expense" className="mt-4 space-y-3">
          {isStaff && (
            <Button size="sm" onClick={() => setShowExpense(true)} className="gap-1 w-full">
              <Plus className="h-4 w-4" />지출 등록
            </Button>
          )}
          {expenses.map((e) => (
            <div key={e.id} className="flex justify-between items-center p-3 bg-red-50 rounded-lg text-sm">
              <span className="font-medium">{e.item}</span>
              <div className="text-right">
                <p className="font-medium text-red-700">-{e.amount.toLocaleString()}원</p>
                <p className="text-xs text-muted-foreground">{e.spent_at}</p>
              </div>
            </div>
          ))}
        </TabsContent>
      </Tabs>

      <Dialog open={showIncome} onOpenChange={setShowIncome}>
        <DialogContent>
          <DialogHeader><DialogTitle>입금 등록</DialogTitle></DialogHeader>
          <form onSubmit={incomeForm.handleSubmit(onIncomeSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>납부자</Label>
              <Select onValueChange={(v: string | null) => { if (v) incomeForm.setValue('payer_id', v) }}>
                <SelectTrigger><SelectValue placeholder="납부자 선택" /></SelectTrigger>
                <SelectContent>
                  {members.map((m) => (
                    <SelectItem key={m.user_id} value={m.user_id}>{m.profiles?.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>금액 (원)</Label>
                <Input type="number" placeholder="10000" {...incomeForm.register('amount', { valueAsNumber: true })} />
              </div>
              <div className="space-y-2">
                <Label>날짜</Label>
                <Input type="date" {...incomeForm.register('paid_at')} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>메모 (선택)</Label>
              <Input placeholder="메모" {...incomeForm.register('note')} />
            </div>
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setShowIncome(false)}>취소</Button>
              <Button type="submit" disabled={loading}>{loading ? '등록 중...' : '등록'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={showExpense} onOpenChange={setShowExpense}>
        <DialogContent>
          <DialogHeader><DialogTitle>지출 등록</DialogTitle></DialogHeader>
          <form onSubmit={expenseForm.handleSubmit(onExpenseSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>항목</Label>
              <Input placeholder="지출 항목" {...expenseForm.register('item')} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>금액 (원)</Label>
                <Input type="number" placeholder="10000" {...expenseForm.register('amount', { valueAsNumber: true })} />
              </div>
              <div className="space-y-2">
                <Label>날짜</Label>
                <Input type="date" {...expenseForm.register('spent_at')} />
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={() => setShowExpense(false)}>취소</Button>
              <Button type="submit" disabled={loading}>{loading ? '등록 중...' : '등록'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

'use client'

import { useState, useEffect, useRef } from 'react'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'
import { Send } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'

interface ChatMessage {
  id: string
  channel: string
  sender_id: string
  content: string
  type: 'text' | 'image'
  image_url: string | null
  created_at: string
  profiles: { name: string; avatar_url: string | null } | null
}

interface Props {
  clubId: string
  userId: string
  userName: string
  initialMessages: ChatMessage[]
}

export default function ChatClient({ clubId, userId, userName, initialMessages }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const channel = `club:${clubId}`

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    const supabase = createClient()
    const realtimeChannel = supabase
      .channel(channel)
      .on('broadcast', { event: 'message' }, ({ payload }) => {
        setMessages((prev) => {
          if (prev.find((m) => m.id === payload.id)) return prev
          return [...prev, payload as ChatMessage]
        })
      })
      .subscribe()

    return () => { supabase.removeChannel(realtimeChannel) }
  }, [channel])

  async function sendMessage() {
    if (!input.trim() || sending) return
    setSending(true)
    const supabase = createClient()

    const msg: ChatMessage = {
      id: crypto.randomUUID(),
      channel,
      sender_id: userId,
      content: input.trim(),
      type: 'text',
      image_url: null,
      created_at: new Date().toISOString(),
      profiles: { name: userName, avatar_url: null },
    }

    setMessages((prev) => [...prev, msg])
    const text = input.trim()
    setInput('')

    const realtimeChannel = supabase.channel(channel)
    await realtimeChannel.send({ type: 'broadcast', event: 'message', payload: msg })

    await supabase.from('messages').insert({
      id: msg.id,
      channel,
      sender_id: userId,
      content: text,
      type: 'text',
    })

    setSending(false)
  }

  return (
    <div className="flex flex-col bg-white border rounded-xl overflow-hidden" style={{ height: 'calc(100vh - 280px)', minHeight: '400px' }}>
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full p-4">
          <div className="space-y-3">
            {messages.map((msg) => {
              const isMe = msg.sender_id === userId
              return (
                <div key={msg.id} className={`flex gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                  <Avatar className="h-8 w-8 shrink-0">
                    <AvatarFallback className="text-xs">
                      {msg.profiles?.name?.slice(0, 1) ?? '?'}
                    </AvatarFallback>
                  </Avatar>
                  <div className={`max-w-[70%] space-y-1 ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                    {!isMe && <span className="text-xs text-muted-foreground">{msg.profiles?.name}</span>}
                    <div className={`rounded-2xl px-3 py-2 text-sm ${isMe ? 'bg-green-600 text-white rounded-tr-sm' : 'bg-gray-100 rounded-tl-sm'}`}>
                      {msg.content}
                    </div>
                    <span className="text-[10px] text-muted-foreground">
                      {format(new Date(msg.created_at), 'HH:mm', { locale: ko })}
                    </span>
                  </div>
                </div>
              )
            })}
            <div ref={bottomRef} />
          </div>
        </ScrollArea>
      </div>

      <div className="border-t p-3 flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
          placeholder="메시지를 입력하세요..."
          className="flex-1"
        />
        <Button size="icon" onClick={sendMessage} disabled={!input.trim() || sending}>
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

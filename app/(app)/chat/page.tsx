'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from 'next-themes'
import { useThemeSync } from '@/lib/hooks/use-theme-sync'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

interface StudyPlan {
  id: string
  subject: string
  task_description: string
  is_completed: boolean
}

const TEACHER_NAMES: Record<string, string> = {
  minimal: 'Alex',
  pixel: '小雅',
  night: 'Shadow',
}

export default function ChatPage() {
  useThemeSync()
  const { theme = 'minimal' } = useTheme()
  const supabase = createClient()

  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [todayPlans, setTodayPlans] = useState<StudyPlan[]>([])
  const [recentScore, setRecentScore] = useState<number | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const teacherName = TEACHER_NAMES[theme] ?? 'Alex'

  useEffect(() => {
    loadSidebar()
    loadHistory()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function loadSidebar() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const today = new Date().toISOString().split('T')[0]
    const [{ data: plans }, { data: logs }] = await Promise.all([
      supabase.from('study_plans').select('*').eq('user_id', user.id).eq('plan_date', today),
      supabase.from('daily_logs').select('score').eq('user_id', user.id).order('log_date', { ascending: false }).limit(1),
    ])
    setTodayPlans(plans ?? [])
    setRecentScore(logs?.[0]?.score ?? null)
  }

  async function loadHistory() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase
      .from('chat_history')
      .select('role, content')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
      .limit(50)
    if (data?.length) setMessages(data as Message[])
  }

  async function sendMessage() {
    if (!input.trim() || loading) return
    const userMsg: Message = { role: 'user', content: input.trim() }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setInput('')
    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      await supabase.from('chat_history').insert({ user_id: user.id, role: 'user', content: userMsg.content })
    }

    const assistantMsg: Message = { role: 'assistant', content: '' }
    setMessages(prev => [...prev, assistantMsg])

    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ theme, stream: true, messages: newMessages }),
    })

    const reader = res.body?.getReader()
    const decoder = new TextDecoder()
    let fullContent = ''

    if (reader) {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value)
        const lines = chunk.split('\n').filter(l => l.startsWith('data: '))
        for (const line of lines) {
          const data = line.slice(6)
          if (data === '[DONE]') break
          try {
            const { text } = JSON.parse(data)
            fullContent += text
            setMessages(prev => {
              const updated = [...prev]
              updated[updated.length - 1] = { role: 'assistant', content: fullContent }
              return updated
            })
          } catch {}
        }
      }
    }

    if (user && fullContent) {
      await supabase.from('chat_history').insert({ user_id: user.id, role: 'assistant', content: fullContent })
    }
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex' }}>
      {/* Chat area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Header */}
        <div style={{
          padding: '1rem 1.5rem',
          borderBottom: '1px solid var(--border)',
          background: 'var(--surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <span style={{ color: 'var(--primary)', fontWeight: 700 }}>{teacherName}</span>
          <button
            onClick={() => setSidebarOpen(v => !v)}
            style={{
              background: 'none',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              color: 'var(--text-muted)',
              padding: '0.3rem 0.7rem',
              cursor: 'pointer',
              fontSize: '0.85rem',
            }}
          >
            {sidebarOpen ? '收起' : '展开'} 面板
          </button>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {messages.length === 0 && (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '4rem' }}>
              <p style={{ fontSize: '1rem' }}>和 {teacherName} 开始对话</p>
              <p style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>可以调整计划、提交错题、快速提问</p>
            </div>
          )}
          {messages.map((msg, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
              <div style={{
                maxWidth: '75%',
                padding: '0.75rem 1rem',
                borderRadius: 'var(--radius)',
                background: msg.role === 'user' ? 'var(--primary)' : 'var(--surface)',
                color: msg.role === 'user' ? '#fff' : 'var(--text)',
                border: msg.role === 'assistant' ? '1px solid var(--border)' : 'none',
                boxShadow: msg.role === 'assistant' ? 'var(--shadow)' : 'none',
                lineHeight: 1.6,
                whiteSpace: 'pre-wrap',
              }}>
                {msg.content || <span style={{ opacity: 0.5 }}>▋</span>}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div style={{
          padding: '1rem 1.5rem',
          borderTop: '1px solid var(--border)',
          background: 'var(--surface)',
          display: 'flex',
          gap: '0.75rem',
        }}>
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
            placeholder="调整计划、提交错题、随便问..."
            disabled={loading}
            style={{
              flex: 1,
              padding: '0.6rem 0.9rem',
              background: 'var(--bg)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              color: 'var(--text)',
              fontSize: '1rem',
              outline: 'none',
            }}
          />
          <button
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            style={{
              padding: '0.6rem 1.2rem',
              background: 'var(--primary)',
              color: '#fff',
              border: 'none',
              borderRadius: 'var(--radius)',
              fontWeight: 600,
              cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
              opacity: loading || !input.trim() ? 0.6 : 1,
              boxShadow: 'var(--shadow)',
            }}
          >
            发送
          </button>
        </div>
      </div>

      {/* Sidebar */}
      {sidebarOpen && (
        <div style={{
          width: '260px',
          borderLeft: '1px solid var(--border)',
          background: 'var(--surface)',
          padding: '1.5rem 1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.5rem',
          overflowY: 'auto',
        }}>
          <div>
            <h3 style={{ color: 'var(--text)', fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.75rem' }}>今日计划</h3>
            {todayPlans.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>暂无任务</p>
            ) : (
              todayPlans.map(p => (
                <div key={p.id} style={{
                  padding: '0.5rem 0.75rem',
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  marginBottom: '0.5rem',
                  opacity: p.is_completed ? 0.5 : 1,
                }}>
                  <p style={{ color: 'var(--text)', fontSize: '0.85rem', fontWeight: 600, textDecoration: p.is_completed ? 'line-through' : 'none' }}>
                    {p.subject}
                  </p>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.2rem' }}>{p.task_description}</p>
                </div>
              ))
            )}
          </div>

          {recentScore !== null && (
            <div>
              <h3 style={{ color: 'var(--text)', fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.5rem' }}>最近得分</h3>
              <p style={{ color: 'var(--primary)', fontSize: '2rem', fontWeight: 700 }}>{recentScore}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

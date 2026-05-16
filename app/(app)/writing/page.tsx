'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from 'next-themes'
import { useThemeSync } from '@/lib/hooks/use-theme-sync'

interface WritingRecord {
  id: string
  task_type: string
  question: string
  score_tr: number
  score_cc: number
  score_lr: number
  score_gra: number
  ai_feedback: string
  teacher_summary: string
  created_at: string
}

interface ScoreResult {
  score_tr: number
  score_cc: number
  score_lr: number
  score_gra: number
  feedback: string
  summary: string
}

export default function WritingPage() {
  useThemeSync()
  const { theme = 'minimal' } = useTheme()
  const supabase = createClient()

  const [taskType, setTaskType] = useState<'task1' | 'task2'>('task2')
  const [question, setQuestion] = useState('')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<ScoreResult | null>(null)
  const [history, setHistory] = useState<WritingRecord[]>([])
  const [tab, setTab] = useState<'submit' | 'history'>('submit')

  useEffect(() => { loadHistory() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function loadHistory() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase
      .from('writing_records')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20)
    setHistory(data ?? [])
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!content.trim()) return
    setLoading(true)
    setResult(null)

    const prompt = `请批改以下雅思${taskType === 'task1' ? 'Task 1' : 'Task 2'}作文，严格按照雅思评分标准（TR/CC/LR/GRA）。

题目：${question || '（未提供）'}

作文内容：
${content}

请返回 JSON 格式：
{
  "score_tr": 6.5,
  "score_cc": 6.0,
  "score_lr": 7.0,
  "score_gra": 6.5,
  "feedback": "逐段点评内容...\\n\\n更好的表达替换：\\n1. 原文：... → 建议：...\\n2. 原文：... → 建议：...\\n3. 原文：... → 建议：...",
  "summary": "总结（用当前老师人格风格）"
}`

    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ theme, stream: false, messages: [{ role: 'user', content: prompt }] }),
    })
    const data = await res.json()
    const jsonMatch = data.content?.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      try {
        const parsed: ScoreResult = JSON.parse(jsonMatch[0])
        setResult(parsed)

        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          await supabase.from('writing_records').insert({
            user_id: user.id,
            task_type: taskType,
            question,
            content,
            score_tr: parsed.score_tr,
            score_cc: parsed.score_cc,
            score_lr: parsed.score_lr,
            score_gra: parsed.score_gra,
            ai_feedback: parsed.feedback,
            teacher_summary: parsed.summary,
          })
          loadHistory()
        }
      } catch {}
    }
    setLoading(false)
  }

  const avgScore = result
    ? ((result.score_tr + result.score_cc + result.score_lr + result.score_gra) / 4).toFixed(1)
    : null

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', padding: '1.5rem', maxWidth: '800px', margin: '0 auto' }}>
      <h1 style={{ color: 'var(--text)', fontSize: '1.4rem', fontWeight: 700, marginBottom: '1.5rem' }}>写作批改</h1>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
        {(['submit', 'history'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: '0.4rem 1rem',
              background: tab === t ? 'var(--primary)' : 'var(--surface)',
              color: tab === t ? '#fff' : 'var(--text-muted)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              cursor: 'pointer',
              fontWeight: tab === t ? 600 : 400,
              boxShadow: tab === t ? 'var(--shadow)' : 'none',
            }}
          >
            {t === 'submit' ? '提交批改' : '历史记录'}
          </button>
        ))}
      </div>

      {tab === 'submit' && (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Task type toggle */}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {(['task1', 'task2'] as const).map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setTaskType(t)}
                style={{
                  padding: '0.4rem 1rem',
                  background: taskType === t ? 'var(--primary)' : 'var(--surface)',
                  color: taskType === t ? '#fff' : 'var(--text)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  cursor: 'pointer',
                  fontWeight: taskType === t ? 600 : 400,
                  boxShadow: taskType === t ? 'var(--shadow)' : 'none',
                }}
              >
                {t === 'task1' ? 'Task 1' : 'Task 2'}
              </button>
            ))}
          </div>

          <div>
            <label style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.4rem' }}>题目（可选）</label>
            <input
              value={question}
              onChange={e => setQuestion(e.target.value)}
              placeholder="粘贴题目..."
              style={{
                width: '100%', padding: '0.6rem 0.8rem',
                background: 'var(--surface)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius)', color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.4rem' }}>
              作文内容 <span style={{ color: 'var(--text-muted)' }}>（{content.split(/\s+/).filter(Boolean).length} 词）</span>
            </label>
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="粘贴你的作文..."
              rows={12}
              required
              style={{
                width: '100%', padding: '0.75rem',
                background: 'var(--surface)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius)', color: 'var(--text)', fontSize: '0.95rem',
                outline: 'none', resize: 'vertical', lineHeight: 1.7,
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading || !content.trim()}
            style={{
              padding: '0.75rem',
              background: 'var(--primary)', color: '#fff',
              border: 'none', borderRadius: 'var(--radius)',
              fontSize: '1rem', fontWeight: 600,
              cursor: loading || !content.trim() ? 'not-allowed' : 'pointer',
              opacity: loading || !content.trim() ? 0.6 : 1,
              boxShadow: 'var(--shadow)',
            }}
          >
            {loading ? 'AI 批改中...' : '提交批改'}
          </button>
        </form>
      )}

      {/* Result */}
      {result && tab === 'submit' && (
        <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Score cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem' }}>
            {[
              { label: 'TR', score: result.score_tr },
              { label: 'CC', score: result.score_cc },
              { label: 'LR', score: result.score_lr },
              { label: 'GRA', score: result.score_gra },
            ].map(({ label, score }) => (
              <div key={label} style={{
                background: 'var(--surface)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center',
                boxShadow: 'var(--shadow)',
              }}>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{label}</p>
                <p style={{ color: 'var(--primary)', fontSize: '1.6rem', fontWeight: 700 }}>{score}</p>
              </div>
            ))}
          </div>
          <div style={{
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius)', padding: '1rem', textAlign: 'center',
            boxShadow: 'var(--shadow)',
          }}>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>综合估分</p>
            <p style={{ color: 'var(--primary)', fontSize: '2rem', fontWeight: 700 }}>{avgScore}</p>
          </div>

          {/* Feedback */}
          <div style={{
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius)', padding: '1.25rem', boxShadow: 'var(--shadow)',
          }}>
            <h3 style={{ color: 'var(--text)', fontWeight: 600, marginBottom: '0.75rem' }}>逐段点评</h3>
            <p style={{ color: 'var(--text)', lineHeight: 1.8, whiteSpace: 'pre-wrap', fontSize: '0.95rem' }}>{result.feedback}</p>
          </div>

          <div style={{
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius)', padding: '1.25rem', boxShadow: 'var(--shadow)',
          }}>
            <h3 style={{ color: 'var(--primary)', fontWeight: 600, marginBottom: '0.5rem' }}>老师总结</h3>
            <p style={{ color: 'var(--text)', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{result.summary}</p>
          </div>
        </div>
      )}

      {/* History */}
      {tab === 'history' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {history.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>还没有批改记录</p>
          ) : (
            history.map(r => (
              <div key={r.id} style={{
                background: 'var(--surface)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius)', padding: '1rem', boxShadow: 'var(--shadow)',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ color: 'var(--text)', fontWeight: 600, fontSize: '0.9rem' }}>
                    {r.task_type === 'task1' ? 'Task 1' : 'Task 2'}
                  </span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                    {new Date(r.created_at).toLocaleDateString('zh-CN')}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  {[['TR', r.score_tr], ['CC', r.score_cc], ['LR', r.score_lr], ['GRA', r.score_gra]].map(([l, s]) => (
                    <span key={l} style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      {l}: <strong style={{ color: 'var(--primary)' }}>{s}</strong>
                    </span>
                  ))}
                </div>
                {r.teacher_summary && (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.5rem', lineHeight: 1.5 }}>
                    {r.teacher_summary.slice(0, 120)}{r.teacher_summary.length > 120 ? '...' : ''}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}

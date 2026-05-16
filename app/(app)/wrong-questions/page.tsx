'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from 'next-themes'
import { useThemeSync } from '@/lib/hooks/use-theme-sync'

interface WrongQuestion {
  id: string
  subject: string
  question_type: string
  question_content: string
  correct_answer: string
  my_answer: string
  ai_analysis: string
  source_label: string
  pending_vocab: { word: string; meaning: string }[]
  created_at: string
}

const SUBJECTS = ['全部', '听力', '阅读', '写作', '口语']

export default function WrongQuestionsPage() {
  useThemeSync()
  const { theme = 'minimal' } = useTheme()
  const supabase = createClient()

  const [questions, setQuestions] = useState<WrongQuestion[]>([])
  const [filterSubject, setFilterSubject] = useState('全部')
  const [tab, setTab] = useState<'list' | 'add-text' | 'add-image'>('list')
  const [textInput, setTextInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => { loadQuestions() }, [filterSubject]) // eslint-disable-line react-hooks/exhaustive-deps

  async function loadQuestions() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    let query = supabase.from('wrong_questions').select('*').eq('user_id', user.id).order('created_at', { ascending: false })
    if (filterSubject !== '全部') query = query.eq('subject', filterSubject)
    const { data } = await query.limit(50)
    setQuestions(data ?? [])
  }

  async function submitText(e: React.FormEvent) {
    e.preventDefault()
    if (!textInput.trim()) return
    setLoading(true)

    const prompt = `用户描述了一道错题，请解析并返回 JSON：
${textInput}

返回格式：
{
  "subject": "听力/阅读/写作/口语",
  "question_type": "题型",
  "question_content": "题目内容",
  "correct_answer": "正确答案",
  "my_answer": "用户的错误答案",
  "ai_analysis": "错误原因分析和改进建议",
  "source_label": "来源（如剑桥真题/模拟题）",
  "pending_vocab": [{"word":"单词","meaning":"释义"}]
}`

    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ theme, stream: false, messages: [{ role: 'user', content: prompt }] }),
    })
    const data = await res.json()
    await saveQuestion(data.content)
    setTextInput('')
    setTab('list')
    setLoading(false)
  }

  async function submitImage() {
    if (!imageFile) return
    setLoading(true)

    const reader = new FileReader()
    reader.onload = async () => {
      const base64 = (reader.result as string).split(',')[1]
      const prompt = `这是一道雅思错题截图，请解析并返回 JSON：
{
  "subject": "听力/阅读/写作/口语",
  "question_type": "题型",
  "question_content": "题目内容",
  "correct_answer": "正确答案",
  "my_answer": "用户的错误答案（如截图中有标注）",
  "ai_analysis": "错误原因分析和改进建议",
  "source_label": "来源（如能识别）",
  "pending_vocab": [{"word":"单词","meaning":"释义"}]
}`

      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          theme,
          stream: false,
          vision: true,
          messages: [{
            role: 'user',
            content: [
              { type: 'image_url', image_url: { url: `data:${imageFile.type};base64,${base64}` } },
              { type: 'text', text: prompt },
            ],
          }],
        }),
      })
      const data = await res.json()
      await saveQuestion(data.content)
      setImageFile(null)
      setImagePreview(null)
      setTab('list')
      setLoading(false)
    }
    reader.readAsDataURL(imageFile)
  }

  async function saveQuestion(aiContent: string) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const jsonMatch = aiContent?.match(/\{[\s\S]*\}/)
    if (!jsonMatch) return
    try {
      const parsed = JSON.parse(jsonMatch[0])
      await supabase.from('wrong_questions').insert({ ...parsed, user_id: user.id })
      loadQuestions()
    } catch {}
  }

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const filtered = filterSubject === '全部' ? questions : questions.filter(q => q.subject === filterSubject)

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', padding: '1.5rem', maxWidth: '800px', margin: '0 auto' }}>
      <h1 style={{ color: 'var(--text)', fontSize: '1.4rem', fontWeight: 700, marginBottom: '1.5rem' }}>错题记录</h1>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        {([['list', '错题列表'], ['add-text', '文字描述'], ['add-image', '截图上传']] as const).map(([t, label]) => (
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
            {label}
          </button>
        ))}
      </div>

      {/* Text input */}
      {tab === 'add-text' && (
        <form onSubmit={submitText} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <textarea
            value={textInput}
            onChange={e => setTextInput(e.target.value)}
            placeholder="描述你的错题，例如：剑桥10 Test 1 听力第5题，我选了B，正确答案是C，因为没听清..."
            rows={8}
            required
            style={{
              width: '100%', padding: '0.75rem',
              background: 'var(--surface)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius)', color: 'var(--text)', fontSize: '0.95rem',
              outline: 'none', resize: 'vertical', lineHeight: 1.7,
            }}
          />
          <button
            type="submit"
            disabled={loading || !textInput.trim()}
            style={{
              padding: '0.7rem', background: 'var(--primary)', color: '#fff',
              border: 'none', borderRadius: 'var(--radius)', fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.6 : 1,
              boxShadow: 'var(--shadow)',
            }}
          >
            {loading ? 'AI 解析中...' : '提交解析'}
          </button>
        </form>
      )}

      {/* Image upload */}
      {tab === 'add-image' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            onClick={() => fileRef.current?.click()}
            style={{
              border: `2px dashed var(--border)`,
              borderRadius: 'var(--radius)',
              padding: '2rem',
              textAlign: 'center',
              cursor: 'pointer',
              background: 'var(--surface)',
            }}
          >
            {imagePreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imagePreview} alt="preview" style={{ maxWidth: '100%', maxHeight: '300px', borderRadius: 'var(--radius)' }} />
            ) : (
              <p style={{ color: 'var(--text-muted)' }}>点击上传截图</p>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" onChange={handleImageChange} style={{ display: 'none' }} />
          <button
            onClick={submitImage}
            disabled={loading || !imageFile}
            style={{
              padding: '0.7rem', background: 'var(--primary)', color: '#fff',
              border: 'none', borderRadius: 'var(--radius)', fontWeight: 600,
              cursor: loading || !imageFile ? 'not-allowed' : 'pointer',
              opacity: loading || !imageFile ? 0.6 : 1,
              boxShadow: 'var(--shadow)',
            }}
          >
            {loading ? 'AI 解析中...' : '上传并解析'}
          </button>
        </div>
      )}

      {/* List */}
      {tab === 'list' && (
        <>
          {/* Subject filter */}
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            {SUBJECTS.map(s => (
              <button
                key={s}
                onClick={() => setFilterSubject(s)}
                style={{
                  padding: '0.3rem 0.8rem',
                  background: filterSubject === s ? 'var(--primary)' : 'var(--surface)',
                  color: filterSubject === s ? '#fff' : 'var(--text-muted)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                  boxShadow: filterSubject === s ? 'var(--shadow)' : 'none',
                }}
              >
                {s}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>暂无错题记录</p>
          ) : (
            filtered.map(q => (
              <div
                key={q.id}
                style={{
                  background: 'var(--surface)', border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)', padding: '1rem', marginBottom: '0.75rem',
                  boxShadow: 'var(--shadow)', cursor: 'pointer',
                }}
                onClick={() => setExpanded(expanded === q.id ? null : q.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <span style={{
                      background: 'var(--primary)', color: '#fff',
                      padding: '0.15rem 0.5rem', borderRadius: 'var(--radius)',
                      fontSize: '0.75rem', fontWeight: 600,
                    }}>{q.subject}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{q.question_type}</span>
                  </div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                    {new Date(q.created_at).toLocaleDateString('zh-CN')}
                  </span>
                </div>
                <p style={{ color: 'var(--text)', fontSize: '0.9rem', marginTop: '0.5rem', lineHeight: 1.5 }}>
                  {q.question_content?.slice(0, 100)}{q.question_content?.length > 100 ? '...' : ''}
                </p>

                {expanded === q.id && (
                  <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <Row label="正确答案" value={q.correct_answer} />
                    <Row label="我的答案" value={q.my_answer} />
                    <Row label="AI 分析" value={q.ai_analysis} />
                    {q.pending_vocab?.length > 0 && (
                      <div>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.3rem' }}>词汇</p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                          {q.pending_vocab.map((v, i) => (
                            <span key={i} style={{
                              background: 'var(--bg)', border: '1px solid var(--border)',
                              borderRadius: 'var(--radius)', padding: '0.2rem 0.5rem',
                              fontSize: '0.8rem', color: 'var(--text)',
                            }}>
                              {v.word} — {v.meaning}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </>
      )}
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.2rem' }}>{label}</p>
      <p style={{ color: 'var(--text)', fontSize: '0.9rem', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{value}</p>
    </div>
  )
}

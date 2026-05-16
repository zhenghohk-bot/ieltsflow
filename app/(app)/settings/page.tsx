'use client'

import { Suspense, useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from 'next-themes'
import { useThemeSync } from '@/lib/hooks/use-theme-sync'

const THEMES = [
  {
    id: 'minimal',
    teacher: 'Alex',
    tagline: '高效备考，直达目标',
    preview: { bg: '#FFFFFF', surface: '#F8F8F6', primary: '#2563EB', text: '#1A1A1A' },
  },
  {
    id: 'pixel',
    teacher: '小雅',
    tagline: '和你一起冲鸭！✨',
    preview: { bg: '#FFF0F6', surface: '#FFE4EF', primary: '#FF6B9D', text: '#2D1B2E' },
  },
  {
    id: 'night',
    teacher: 'Shadow',
    tagline: '// 你以为你在聊天，其实你在被训练',
    preview: { bg: '#030303', surface: '#0f0f0f', primary: '#00ff41', text: '#00ff41' },
  },
]

const WEAK_AREA_OPTIONS = ['听力', '阅读', '写作', '口语']
const EXPERIENCE_OPTIONS = [
  { value: 'beginner', label: '初学者（6分以下）' },
  { value: 'intermediate', label: '中级（6-7分）' },
  { value: 'advanced', label: '进阶（7分以上）' },
]

function SettingsContent() {
  useThemeSync()
  const { theme = 'minimal', setTheme } = useTheme()
  const supabase = createClient()
  const searchParams = useSearchParams()

  const initialTab = searchParams.get('tab') === 'profile' ? 'profile' : 'theme'
  const [activeTab, setActiveTab] = useState<'theme' | 'profile'>(initialTab)

  const [examDate, setExamDate] = useState('')
  const [dailyHours, setDailyHours] = useState('2')
  const [weakAreas, setWeakAreas] = useState<string[]>([])
  const [experienceLevel, setExperienceLevel] = useState('intermediate')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [regenLoading, setRegenLoading] = useState(false)

  useEffect(() => { loadProfile() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function loadProfile() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase.from('user_profiles').select('*').eq('user_id', user.id).single()
    if (data) {
      setExamDate(data.exam_date ?? '')
      setDailyHours(String(data.daily_hours ?? 2))
      setWeakAreas(data.weak_areas ?? [])
      setExperienceLevel(data.experience_level ?? 'intermediate')
    }
  }

  async function saveTheme(newTheme: string) {
    setTheme(newTheme)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('user_settings').update({ theme: newTheme }).eq('user_id', user.id)
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('user_profiles').update({
      exam_date: examDate || null,
      daily_hours: parseFloat(dailyHours),
      weak_areas: weakAreas,
      experience_level: experienceLevel,
    }).eq('user_id', user.id)
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  async function regenPlan() {
    setRegenLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        theme,
        stream: false,
        messages: [{
          role: 'user',
          content: `根据以下信息生成未来7天的学习计划，每天1-3个任务。
考试日期：${examDate || '未设置'}，每日时长：${dailyHours}小时，薄弱项：${weakAreas.join('、') || '未设置'}，水平：${experienceLevel}。
返回 JSON 数组：[{"plan_date":"YYYY-MM-DD","subject":"写作","task_description":"..."},...]`,
        }],
      }),
    })
    const data = await res.json()
    const planJson = data.content?.match(/\[[\s\S]*\]/)
    if (planJson) {
      try {
        const plans = JSON.parse(planJson[0])
        await supabase.from('study_plans').insert(
          plans.map((p: { plan_date: string; subject: string; task_description: string }) => ({
            ...p,
            user_id: user.id,
          }))
        )
      } catch {}
    }
    setRegenLoading(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  function toggleWeakArea(area: string) {
    setWeakAreas(prev => prev.includes(area) ? prev.filter(a => a !== area) : [...prev, area])
  }

  return (
    <div style={{ maxWidth: '720px' }}>
      <h1 style={{ color: 'var(--text)', fontSize: '1.3rem', fontWeight: 700, marginBottom: '1.5rem' }}>设置</h1>

      {/* Tab switcher */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem', borderBottom: '1px solid var(--border)', paddingBottom: '0' }}>
        {([['theme', '主题与老师'], ['profile', '学习档案']] as const).map(([t, label]) => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            style={{
              padding: '0.5rem 1.1rem',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === t ? '2px solid var(--primary)' : '2px solid transparent',
              color: activeTab === t ? 'var(--primary)' : 'var(--text-muted)',
              fontWeight: activeTab === t ? 600 : 400,
              cursor: 'pointer',
              fontSize: '0.92rem',
              marginBottom: '-1px',
              fontFamily: 'var(--font)',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Theme tab */}
      {activeTab === 'theme' && (
        <section style={{ marginBottom: '2.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            {THEMES.map(t => (
              <div
                key={t.id}
                onClick={() => saveTheme(t.id)}
                style={{
                  border: `2px solid ${theme === t.id ? 'var(--primary)' : 'var(--border)'}`,
                  borderRadius: 'var(--radius)',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  boxShadow: theme === t.id ? 'var(--shadow)' : 'none',
                  transition: 'border-color 0.15s',
                }}
              >
                <div style={{ background: t.preview.bg, padding: '1rem', borderBottom: `1px solid ${t.preview.primary}33` }}>
                  <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.5rem' }}>
                    {[t.preview.primary, t.preview.surface, t.preview.text].map((c, i) => (
                      <div key={i} style={{ width: '16px', height: '16px', borderRadius: '50%', background: c, border: '1px solid rgba(0,0,0,0.1)' }} />
                    ))}
                  </div>
                  <div style={{ height: '6px', borderRadius: '3px', background: t.preview.primary, width: '60%' }} />
                  <div style={{ height: '4px', borderRadius: '2px', background: t.preview.text + '44', width: '80%', marginTop: '4px' }} />
                </div>
                <div style={{ background: 'var(--surface)', padding: '0.75rem' }}>
                  <p style={{ color: 'var(--text)', fontWeight: 700, fontSize: '0.95rem' }}>{t.teacher}</p>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginTop: '0.2rem', lineHeight: 1.4 }}>{t.tagline}</p>
                  {theme === t.id && (
                    <p style={{ color: 'var(--primary)', fontSize: '0.75rem', marginTop: '0.4rem', fontWeight: 600 }}>✓ 当前选择</p>
                  )}
                </div>
              </div>
            ))}
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.75rem' }}>
            切换后将在下次对话开始时生效
          </p>
        </section>
      )}

      {/* Profile tab */}
      {activeTab === 'profile' && (
        <section>
          <form onSubmit={saveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <label style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.4rem' }}>考试日期</label>
              <input
                type="date"
                value={examDate}
                onChange={e => setExamDate(e.target.value)}
                style={{
                  padding: '0.6rem 0.8rem', background: 'var(--surface)',
                  border: '1px solid var(--border)', borderRadius: 'var(--radius)',
                  color: 'var(--text)', fontSize: '0.95rem', outline: 'none',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.4rem' }}>
                每日学习时长：{dailyHours} 小时
              </label>
              <input
                type="range" min="0.5" max="8" step="0.5"
                value={dailyHours}
                onChange={e => setDailyHours(e.target.value)}
                style={{ width: '100%', accentColor: 'var(--primary)' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>薄弱项（可多选）</label>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {WEAK_AREA_OPTIONS.map(area => (
                  <button
                    key={area}
                    type="button"
                    onClick={() => toggleWeakArea(area)}
                    style={{
                      padding: '0.35rem 0.9rem',
                      background: weakAreas.includes(area) ? 'var(--primary)' : 'var(--surface)',
                      color: weakAreas.includes(area) ? '#fff' : 'var(--text)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius)',
                      cursor: 'pointer',
                      fontWeight: weakAreas.includes(area) ? 600 : 400,
                      boxShadow: weakAreas.includes(area) ? 'var(--shadow)' : 'none',
                    }}
                  >
                    {area}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>当前水平</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {EXPERIENCE_OPTIONS.map(opt => (
                  <label key={opt.value} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="experience"
                      value={opt.value}
                      checked={experienceLevel === opt.value}
                      onChange={() => setExperienceLevel(opt.value)}
                      style={{ accentColor: 'var(--primary)' }}
                    />
                    <span style={{ color: 'var(--text)', fontSize: '0.9rem' }}>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                type="submit"
                disabled={saving}
                style={{
                  padding: '0.65rem 1.5rem', background: 'var(--primary)', color: '#fff',
                  border: 'none', borderRadius: 'var(--radius)', fontWeight: 600,
                  cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.6 : 1,
                  boxShadow: 'var(--shadow)',
                }}
              >
                {saving ? '保存中...' : '保存档案'}
              </button>
              <button
                type="button"
                onClick={regenPlan}
                disabled={regenLoading}
                style={{
                  padding: '0.65rem 1.5rem', background: 'var(--surface)', color: 'var(--text)',
                  border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontWeight: 600,
                  cursor: regenLoading ? 'not-allowed' : 'pointer', opacity: regenLoading ? 0.6 : 1,
                  boxShadow: 'var(--shadow)',
                }}
              >
                {regenLoading ? '生成中...' : '重新生成学习计划'}
              </button>
            </div>

            {saved && <p style={{ color: 'var(--primary)', fontSize: '0.9rem' }}>已保存</p>}
          </form>
        </section>
      )}
    </div>
  )
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div style={{ padding: '2rem', color: 'var(--text-muted)' }}>加载中...</div>}>
      <SettingsContent />
    </Suspense>
  )
}

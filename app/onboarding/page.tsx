'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'

// ── Tag options ──────────────────────────────────────────────
const EXAM_DATE_OPTIONS = ['1个月内', '2-3个月', '3-6个月', '还没定']
const TARGET_SCORE_OPTIONS = ['5.5', '6.0', '6.5', '7.0', '7.5+']
const LEVEL_OPTIONS = ['零基础', '四六级水平', '考过一次', '有一定基础']
const WEAK_AREA_OPTIONS = ['听力', '阅读', '写作', '口语']
const DAILY_HOURS_OPTIONS = ['1小时', '2小时', '3小时', '4小时+']
const REST_DAY_OPTIONS = ['要，安排一天', '不用，我每天都能学', '看情况，AI帮我判断']

const TEACHERS = [
  {
    id: 'minimal',
    name: 'Alex',
    style: '简约风',
    tagline: '高效备考，直达目标',
    previewBg: '#FFFFFF',
    previewSurface: '#F8F8F6',
    previewPrimary: '#2563EB',
    previewText: '#1A1A1A',
    selectedShadow: '0 0 0 2px #2563EB',
  },
  {
    id: 'pixel',
    name: '小雅',
    style: '像素可爱风',
    tagline: '和你一起冲鸭！✨',
    previewBg: '#FFF0F6',
    previewSurface: '#FFE4EF',
    previewPrimary: '#FF6B9D',
    previewText: '#2D1B2E',
    selectedShadow: '3px 3px 0px #FF6B9D',
  },
  {
    id: 'night',
    name: 'Shadow',
    style: '暗黑绿调',
    tagline: '// 你以为你在聊天',
    previewBg: '#030303',
    previewSurface: '#0f0f0f',
    previewPrimary: '#00ff41',
    previewText: '#00ff41',
    selectedShadow: '0 0 8px #00ff41',
  },
]

export default function OnboardingPage() {
  const router = useRouter()
  const supabase = createClient()
  const { setTheme } = useTheme()

  // form state
  const [examDate, setExamDate] = useState('')
  const [targetScore, setTargetScore] = useState('')
  const [currentLevel, setCurrentLevel] = useState('')
  const [weakAreas, setWeakAreas] = useState<string[]>([])
  const [dailyHours, setDailyHours] = useState('')
  const [restDay, setRestDay] = useState('')
  const [freeText, setFreeText] = useState('')
  const [selectedTeacher, setSelectedTeacher] = useState('minimal')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function toggleWeak(area: string) {
    setWeakAreas(prev =>
      prev.includes(area) ? prev.filter(a => a !== area) : [...prev, area]
    )
  }

  async function handleTeacherSelect(id: string) {
    setSelectedTeacher(id)
    setTheme(id)
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      await supabase.from('user_settings').update({ theme: id }).eq('user_id', user.id)
    }
  }

  async function skipOnboarding() {
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      await supabase.from('user_profiles').update({ onboarding_completed: true }).eq('user_id', user.id)
    }
    router.push('/dashboard')
  }

  async function handleStart() {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/ai/generate-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examDate,
          targetScore,
          currentLevel,
          weakAreas,
          dailyHours,
          restDay,
          freeText,
          theme: selectedTeacher,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? '生成失败')
      router.push('/dashboard')
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : '生成失败，请重试')
      setLoading(false)
    }
  }

  const tagBtn = (
    active: boolean,
    onClick: () => void,
    label: string,
    multi = false
  ) => (
    <button
      key={label}
      type="button"
      onClick={onClick}
      style={{
        padding: '0.35rem 0.85rem',
        background: active ? 'var(--primary)' : 'var(--surface)',
        color: active ? '#fff' : 'var(--text)',
        border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
        borderRadius: 'var(--radius)',
        cursor: 'pointer',
        fontSize: '0.88rem',
        fontWeight: active ? 600 : 400,
        boxShadow: active ? 'var(--shadow)' : 'none',
        transition: 'all 0.1s',
      }}
    >
      {multi && active ? '✓ ' : ''}{label}
    </button>
  )

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', fontFamily: 'var(--font)' }}>
      {/* Header */}
      <div style={{
        padding: '1rem 1.5rem',
        borderBottom: '1px solid var(--border)',
        background: 'var(--surface)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 10,
      }}>
        <span style={{ color: 'var(--primary)', fontWeight: 700, fontSize: '1.1rem' }}>IELTSFlow</span>
        <button
          onClick={skipOnboarding}
          style={{
            background: 'none',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            color: 'var(--text-muted)',
            padding: '0.3rem 0.8rem',
            fontSize: '0.85rem',
            cursor: 'pointer',
          }}
        >
          跳过建档
        </button>
      </div>

      <div style={{ maxWidth: '640px', margin: '0 auto', padding: '2rem 1.5rem 4rem' }}>

        {/* ── Step 1 ── */}
        <div style={{ marginBottom: '2.5rem' }}>
          <h2 style={{ color: 'var(--text)', fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.4rem' }}>
            填写备考情况
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
            选标签或直接描述都可以，也可以一起用
          </p>

          {/* Exam date */}
          <TagGroup label="考试日期">
            {EXAM_DATE_OPTIONS.map(opt => tagBtn(examDate === opt, () => setExamDate(examDate === opt ? '' : opt), opt))}
          </TagGroup>

          {/* Target score */}
          <TagGroup label="目标分数">
            {TARGET_SCORE_OPTIONS.map(opt => tagBtn(targetScore === opt, () => setTargetScore(targetScore === opt ? '' : opt), opt))}
          </TagGroup>

          {/* Current level */}
          <TagGroup label="当前水平">
            {LEVEL_OPTIONS.map(opt => tagBtn(currentLevel === opt, () => setCurrentLevel(currentLevel === opt ? '' : opt), opt))}
          </TagGroup>

          {/* Weak areas - multi select */}
          <TagGroup label="最薄弱科目（可多选）">
            {WEAK_AREA_OPTIONS.map(opt => tagBtn(weakAreas.includes(opt), () => toggleWeak(opt), opt, true))}
          </TagGroup>

          {/* Daily hours */}
          <TagGroup label="每天学习时长">
            {DAILY_HOURS_OPTIONS.map(opt => tagBtn(dailyHours === opt, () => setDailyHours(dailyHours === opt ? '' : opt), opt))}
          </TagGroup>

          {/* Rest day preference */}
          <TagGroup label="每周需要固定轻松日吗？">
            {REST_DAY_OPTIONS.map(opt => tagBtn(restDay === opt, () => setRestDay(restDay === opt ? '' : opt), opt))}
          </TagGroup>

          {/* Free text */}
          <div style={{ marginTop: '1.25rem' }}>
            <textarea
              value={freeText}
              onChange={e => setFreeText(e.target.value)}
              placeholder={`也可以直接描述你的情况，例如：\n六级420分，5月中旬考试，目标7分，写作最差`}
              rows={3}
              style={{
                width: '100%',
                padding: '0.75rem',
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                color: 'var(--text)',
                fontSize: '0.95rem',
                outline: 'none',
                resize: 'vertical',
                lineHeight: 1.6,
                fontFamily: 'var(--font)',
              }}
            />
          </div>
        </div>

        {/* ── Step 2: Teacher selection ── */}
        <div style={{ marginBottom: '2rem' }}>
          <h2 style={{ color: 'var(--text)', fontSize: '1.15rem', fontWeight: 700, marginBottom: '1rem' }}>
            选择陪你备考的老师
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
            {TEACHERS.map(t => {
              const active = selectedTeacher === t.id
              return (
                <div
                  key={t.id}
                  onClick={() => handleTeacherSelect(t.id)}
                  style={{
                    border: `2px solid ${active ? t.previewPrimary : 'var(--border)'}`,
                    borderRadius: 'var(--radius)',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    boxShadow: active ? t.selectedShadow : 'none',
                    transition: 'all 0.15s',
                  }}
                >
                  {/* Color preview */}
                  <div style={{ background: t.previewBg, padding: '0.75rem' }}>
                    <div style={{ display: 'flex', gap: '4px', marginBottom: '6px' }}>
                      {[t.previewPrimary, t.previewSurface, t.previewText].map((c, i) => (
                        <div key={i} style={{
                          width: '12px', height: '12px', borderRadius: '50%',
                          background: c, border: '1px solid rgba(128,128,128,0.2)',
                        }} />
                      ))}
                    </div>
                    <div style={{ height: '5px', borderRadius: '3px', background: t.previewPrimary, width: '55%' }} />
                    <div style={{ height: '3px', borderRadius: '2px', background: t.previewText + '44', width: '75%', marginTop: '4px' }} />
                  </div>
                  {/* Info */}
                  <div style={{ background: 'var(--surface)', padding: '0.6rem 0.75rem' }}>
                    <p style={{ color: 'var(--text)', fontWeight: 700, fontSize: '0.9rem' }}>{t.name}</p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.72rem', marginTop: '1px' }}>{t.style}</p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.72rem', marginTop: '2px', lineHeight: 1.3 }}>{t.tagline}</p>
                    {active && (
                      <p style={{ color: t.previewPrimary, fontSize: '0.72rem', marginTop: '4px', fontWeight: 600 }}>✓ 已选择</p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* ── Step 3: Start button ── */}
        {error && (
          <p style={{ color: '#ef4444', fontSize: '0.85rem', marginBottom: '0.75rem' }}>{error}</p>
        )}
        <button
          onClick={handleStart}
          disabled={loading}
          style={{
            width: '100%',
            padding: '0.9rem',
            background: 'var(--primary)',
            color: '#fff',
            border: 'none',
            borderRadius: 'var(--radius)',
            fontSize: '1.05rem',
            fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1,
            boxShadow: 'var(--shadow)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
          }}
        >
          {loading ? (
            <>
              <span style={{
                display: 'inline-block',
                width: '16px', height: '16px',
                border: '2px solid rgba(255,255,255,0.4)',
                borderTopColor: '#fff',
                borderRadius: '50%',
                animation: 'spin 0.7s linear infinite',
              }} />
              正在生成你的学习计划...
            </>
          ) : '开始备考 →'}
        </button>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  )
}

function TagGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: '1.1rem' }}>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginBottom: '0.45rem', fontWeight: 500 }}>{label}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>{children}</div>
    </div>
  )
}

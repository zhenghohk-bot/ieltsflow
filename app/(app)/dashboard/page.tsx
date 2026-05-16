'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from 'next-themes'
import { useThemeSync } from '@/lib/hooks/use-theme-sync'
import { useRouter } from 'next/navigation'

// ── Types ────────────────────────────────────────────────────
interface TaskMeta {
  title: string
  source: string
  duration_minutes: number
  bullets: string[]
}

interface StudyPlan {
  id: string
  plan_date: string
  subject: string
  task_description: string
  is_completed: boolean
}

interface DailyLog {
  log_date: string
  score: number | null
}

type TimerState = 'idle' | 'running' | 'paused' | 'done'

// ── Helpers ──────────────────────────────────────────────────
function parseMeta(raw: string): TaskMeta {
  try {
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && 'title' in parsed) return parsed as TaskMeta
  } catch {}
  return { title: raw, source: '', duration_minutes: 30, bullets: [] }
}

function fmtTime(secs: number) {
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  const s = secs % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function subjectCategory(subject: string): 'listening' | 'reading' | 'writing' | 'speaking' | 'other' {
  if (/听力/.test(subject)) return 'listening'
  if (/阅读/.test(subject)) return 'reading'
  if (/写作/.test(subject)) return 'writing'
  if (/口语/.test(subject)) return 'speaking'
  return 'other'
}

const TEACHER_NAMES: Record<string, string> = { minimal: 'Alex', pixel: '小雅', night: 'Shadow' }

// ── CSS animations (injected once) ──────────────────────────
const ANIMATIONS = `
@keyframes nightGlow {
  0%,100% { box-shadow: 0 0 8px rgba(0,255,65,0.5), inset 0 0 8px rgba(0,255,65,0.06); }
  50%      { box-shadow: 0 0 20px rgba(0,255,65,0.85), inset 0 0 14px rgba(0,255,65,0.12); }
}
@keyframes timerPulse {
  0%,100% { text-shadow: 0 0 4px #00ff41; }
  50%     { text-shadow: 0 0 16px #00ff41, 0 0 32px rgba(0,255,65,0.5); }
}
@keyframes pixelPop {
  0%   { transform: scale(1); }
  50%  { transform: scale(1.02); }
  100% { transform: scale(1); }
}
`

// ── TaskCard ─────────────────────────────────────────────────
function TaskCard({
  plan,
  theme,
  onComplete,
}: {
  plan: StudyPlan
  theme: string
  onComplete: (id: string, elapsedSecs: number) => void
}) {
  const meta = parseMeta(plan.task_description)
  const router = useRouter()
  const [timerState, setTimerState] = useState<TimerState>(plan.is_completed ? 'done' : 'idle')
  const [elapsed, setElapsed] = useState(0)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const cat = subjectCategory(plan.subject)
  const durationSecs = meta.duration_minutes * 60
  const progress = durationSecs > 0 ? Math.min(elapsed / durationSecs, 1) : 0

  const startTimer = useCallback(() => {
    setTimerState('running')
    intervalRef.current = setInterval(() => setElapsed(e => e + 1), 1000)
  }, [])

  const pauseTimer = useCallback(() => {
    setTimerState('paused')
    if (intervalRef.current) clearInterval(intervalRef.current)
  }, [])

  const finishTimer = useCallback(() => {
    setTimerState('done')
    if (intervalRef.current) clearInterval(intervalRef.current)
    onComplete(plan.id, elapsed)
  }, [elapsed, onComplete, plan.id])

  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current) }, [])

  // ── Card style by state + theme ──
  let cardStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: '1fr 180px 120px',
    gap: '0',
    borderRadius: theme === 'pixel' ? '0' : theme === 'minimal' ? '12px' : '8px',
    overflow: 'hidden',
    marginBottom: '10px',
    transition: 'all 0.2s',
  }

  if (timerState === 'done') {
    if (theme === 'minimal') {
      cardStyle = { ...cardStyle, background: '#dcfce7', border: '2px solid #16a34a' }
    } else if (theme === 'pixel') {
      cardStyle = { ...cardStyle, background: '#c2185b', border: '3px solid #880e4f', animation: 'pixelPop 0.4s ease' }
    } else {
      cardStyle = { ...cardStyle, background: '#030303', border: '1px solid #1a3a1a', opacity: 0.55 }
    }
  } else if (timerState === 'running') {
    if (theme === 'minimal') {
      cardStyle = { ...cardStyle, background: '#fff', border: '2px solid #2563EB' }
    } else if (theme === 'pixel') {
      cardStyle = { ...cardStyle, background: '#fff0f6', border: '2px solid #FF6B9D' }
    } else {
      cardStyle = { ...cardStyle, background: '#0a1a0a', border: '1px solid #00ff41', animation: 'nightGlow 2s ease-in-out infinite' }
    }
  } else {
    // idle / paused
    if (theme === 'pixel') {
      cardStyle = { ...cardStyle, background: '#fff0f6', border: '2px solid #FF6B9D' }
    } else if (theme === 'night') {
      cardStyle = { ...cardStyle, background: 'var(--surface)', border: '1px solid var(--border)' }
    } else {
      cardStyle = { ...cardStyle, background: '#fff', border: '1px solid #e5e7eb' }
    }
  }

  const isDone = timerState === 'done'
  const isPixelDone = isDone && theme === 'pixel'
  const isNightDone = isDone && theme === 'night'

  const textColor = isPixelDone ? '#fff' : isDone && theme === 'minimal' ? '#166534' : 'var(--text)'
  const mutedColor = isPixelDone ? 'rgba(255,255,255,0.75)' : isNightDone ? '#1a3a1a' : 'var(--text-muted)'
  const primaryColor = isPixelDone ? '#fff' : isDone && theme === 'minimal' ? '#16a34a' : 'var(--primary)'

  // ── Section padding ──
  const sectionPad: React.CSSProperties = { padding: '1rem', borderRight: `1px solid ${theme === 'pixel' ? '#FF6B9D44' : 'var(--border)'}` }

  // ── Timer display ──
  const timerColor = isNightDone ? '#1a3a1a' : theme === 'night' ? '#00ff41' : primaryColor
  const timerAnim = timerState === 'running' && theme === 'night' ? 'timerPulse 1.5s ease-in-out infinite' : 'none'

  // ── Btn helpers ──
  function PrimaryBtn({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
    return (
      <button onClick={onClick} disabled={disabled} style={{
        width: '100%', padding: '0.4rem 0', marginBottom: '6px',
        background: isPixelDone ? '#fff' : 'var(--primary)',
        color: isPixelDone ? '#c2185b' : '#fff',
        border: 'none', borderRadius: theme === 'minimal' ? '6px' : 'var(--radius)',
        fontSize: '0.78rem', fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1, boxShadow: 'var(--shadow)',
      }}>{label}</button>
    )
  }

  function SecondaryBtn({ label, onClick }: { label: string; onClick: () => void }) {
    return (
      <button onClick={onClick} style={{
        width: '100%', padding: '0.4rem 0', marginBottom: '6px',
        background: 'transparent',
        color: isPixelDone ? '#fff' : 'var(--text-muted)',
        border: `1px solid ${isPixelDone ? 'rgba(255,255,255,0.5)' : 'var(--border)'}`,
        borderRadius: theme === 'minimal' ? '6px' : 'var(--radius)',
        fontSize: '0.78rem', cursor: 'pointer',
      }}>{label}</button>
    )
  }

  return (
    <div style={cardStyle}>
      {/* ── Left: task details ── */}
      <div style={{ ...sectionPad, display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ color: textColor, fontWeight: 700, fontSize: '0.95rem' }}>{plan.subject}</span>
          {meta.source && (
            <span style={{
              fontSize: '0.72rem', color: primaryColor,
              border: `1px solid ${primaryColor}`,
              borderRadius: theme === 'minimal' ? '4px' : 'var(--radius)',
              padding: '0.1rem 0.4rem',
            }}>{meta.source}</span>
          )}
        </div>
        <p style={{ color: textColor, fontSize: '0.88rem', fontWeight: 500 }}>{meta.title}</p>
        {meta.duration_minutes > 0 && (
          <p style={{ color: mutedColor, fontSize: '0.75rem' }}>建议时长 {meta.duration_minutes} 分钟</p>
        )}
        {meta.bullets.length > 0 && (
          <ul style={{ margin: 0, paddingLeft: '1rem', display: 'flex', flexDirection: 'column', gap: '2px' }}>
            {meta.bullets.map((b, i) => (
              <li key={i} style={{ color: mutedColor, fontSize: '0.78rem', lineHeight: 1.5 }}>{b}</li>
            ))}
          </ul>
        )}
        {isDone && (
          <div>
            <span style={{
              display: 'inline-block',
              background: isPixelDone ? '#fff' : theme === 'minimal' ? '#16a34a' : '#00ff41',
              color: isPixelDone ? '#c2185b' : '#fff',
              fontSize: '0.72rem', fontWeight: 700,
              padding: '0.15rem 0.6rem',
              borderRadius: theme === 'minimal' ? '4px' : 'var(--radius)',
              marginTop: '4px',
            }}>
              ✓ 已完成 · {Math.round(elapsed / 60) || meta.duration_minutes} 分钟
            </span>
            {isPixelDone && (
              <p style={{ color: '#fff', fontSize: '0.75rem', fontFamily: 'Courier New, monospace', marginTop: '4px' }}>
                ★ ★ ★ CLEAR! ★ ★ ★
              </p>
            )}
            {isNightDone && (
              <p style={{ color: '#4ade80', fontSize: '0.72rem', fontFamily: 'Courier New, monospace', marginTop: '4px' }}>
                // [COMPLETE] [XP +200]
              </p>
            )}
          </div>
        )}
      </div>

      {/* ── Middle: timer ── */}
      <div style={{ ...sectionPad, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
        <span style={{
          fontFamily: 'Courier New, monospace',
          fontSize: '1.3rem',
          fontWeight: 700,
          color: timerColor,
          animation: timerAnim,
          letterSpacing: '1px',
        }}>
          {fmtTime(elapsed)}
        </span>

        {/* Progress bar */}
        <div style={{ width: '100%', height: '4px', background: 'var(--border)', borderRadius: '2px', overflow: 'hidden' }}>
          <div style={{
            height: '100%',
            width: `${progress * 100}%`,
            background: timerColor,
            borderRadius: '2px',
            transition: 'width 1s linear',
            boxShadow: theme === 'night' && timerState === 'running' ? '0 0 6px #00ff41' : 'none',
          }} />
        </div>
        <p style={{ color: mutedColor, fontSize: '0.7rem' }}>建议 {meta.duration_minutes} 分钟</p>

        {/* Timer buttons */}
        {!isDone && (
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {timerState === 'idle' && (
              <PrimaryBtn label="开始计时" onClick={startTimer} />
            )}
            {timerState === 'running' && (
              <>
                <PrimaryBtn label="暂停" onClick={pauseTimer} />
                <SecondaryBtn label="结束" onClick={finishTimer} />
              </>
            )}
            {timerState === 'paused' && (
              <>
                <PrimaryBtn label="继续" onClick={startTimer} />
                <SecondaryBtn label="结束" onClick={finishTimer} />
              </>
            )}
          </div>
        )}
      </div>

      {/* ── Right: actions ── */}
      <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '6px' }}>
        {!isDone && (
          <>
            {(cat === 'listening' || cat === 'reading') && (
              <SecondaryBtn
                label="记录错题"
                onClick={() => router.push(`/wrong-questions?source=${encodeURIComponent(meta.source || plan.subject)}`)}
              />
            )}
            {cat === 'writing' && (
              <SecondaryBtn
                label="提交批改"
                onClick={() => router.push(`/writing?q=${encodeURIComponent(meta.title)}`)}
              />
            )}
            {cat === 'speaking' && (
              <SecondaryBtn
                label="查看素材"
                onClick={() => router.push('/chat?topic=speaking')}
              />
            )}
            <PrimaryBtn label="标记完成" onClick={finishTimer} />
          </>
        )}
      </div>
    </div>
  )
}

// ── Dashboard ────────────────────────────────────────────────
export default function DashboardPage() {
  useThemeSync()
  const { theme = 'minimal' } = useTheme()
  const supabase = createClient()

  const [todayPlans, setTodayPlans] = useState<StudyPlan[]>([])
  const [streak, setStreak] = useState(0)
  const [examDate, setExamDate] = useState<string | null>(null)
  const [totalStudyMins, setTotalStudyMins] = useState(0)
  const [loading, setLoading] = useState(true)

  const daysUntilExam = examDate
    ? (() => {
        const [y, m, d] = examDate.split('-').map(Number)
        const exam = new Date(y, m - 1, d)
        const today = new Date(); today.setHours(0, 0, 0, 0)
        return Math.ceil((exam.getTime() - today.getTime()) / 86400000)
      })()
    : null

  const completedCount = todayPlans.filter(p => p.is_completed).length
  const totalCount = todayPlans.length

  useEffect(() => { loadDashboard() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function loadDashboard() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const today = new Date().toISOString().split('T')[0]
    const [{ data: plans }, { data: profile }, { data: logs }] = await Promise.all([
      supabase.from('study_plans').select('*').eq('user_id', user.id).eq('plan_date', today).order('subject'),
      supabase.from('user_profiles').select('exam_date').eq('user_id', user.id).single(),
      supabase.from('daily_logs').select('log_date, score, duration_minutes').eq('user_id', user.id).order('log_date', { ascending: false }).limit(30),
    ])
    setTodayPlans(plans ?? [])
    setExamDate(profile?.exam_date ?? null)
    setStreak(calcStreak((logs ?? []) as { log_date: string; score: number | null }[]))
    const todayMins = (logs ?? [])
      .filter((l: { log_date: string; duration_minutes?: number }) => l.log_date === today && l.duration_minutes)
      .reduce((sum: number, l: { duration_minutes?: number }) => sum + (l.duration_minutes ?? 0), 0)
    setTotalStudyMins(todayMins)
    setLoading(false)
  }

  function calcStreak(logs: { log_date: string; score: number | null }[]) {
    if (!logs.length) return 0
    const dates = Array.from(new Set(logs.map(l => l.log_date))).sort().reverse()
    let count = 0
    let cursor = new Date(); cursor.setHours(0, 0, 0, 0)
    for (const d of dates) {
      const logDate = new Date(d)
      const diff = Math.round((cursor.getTime() - logDate.getTime()) / 86400000)
      if (diff <= 1) { count++; cursor = logDate } else break
    }
    return count
  }

  async function handleComplete(planId: string, elapsedSecs: number) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const mins = Math.max(1, Math.round(elapsedSecs / 60))
    await supabase.from('study_plans').update({ is_completed: true }).eq('id', planId)
    await supabase.from('daily_logs').insert({
      user_id: user.id,
      log_date: new Date().toISOString().split('T')[0],
      plan_id: planId,
      duration_minutes: mins,
    })
    setTodayPlans(prev => prev.map(p => p.id === planId ? { ...p, is_completed: true } : p))
    setTotalStudyMins(prev => prev + mins)
  }

  const today = new Date()
  const dateLabel = today.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '40vh' }}>
      <p style={{ color: 'var(--text-muted)' }}>加载中...</p>
    </div>
  )

  return (
    <>
      <style>{ANIMATIONS}</style>
      <div style={{ maxWidth: '960px' }}>

        {/* ── Stats row ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem', marginBottom: '1.75rem' }}>
          <MiniStat
            label="距考试"
            value={daysUntilExam !== null && daysUntilExam > 0 ? `${daysUntilExam} 天` : daysUntilExam === 0 ? '今天！' : '未设置'}
            theme={theme}
          />
          <MiniStat label="连续学习" value={`${streak} 天`} theme={theme} />
          <MiniStat label="今日完成" value={`${completedCount}/${totalCount}`} theme={theme} />
          <MiniStat
            label="今日学习"
            value={totalStudyMins >= 60
              ? `${Math.floor(totalStudyMins / 60)}h${totalStudyMins % 60 > 0 ? ` ${totalStudyMins % 60}m` : ''}`
              : `${totalStudyMins} 分钟`}
            theme={theme}
          />
        </div>

        {/* ── Section header ── */}
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
          <h2 style={{ color: 'var(--text)', fontSize: '1rem', fontWeight: 700 }}>今日任务</h2>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>{dateLabel}</span>
        </div>

        {/* ── Task cards ── */}
        {totalCount === 0 ? (
          <div style={{
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius)', padding: '2rem', textAlign: 'center',
          }}>
            <p style={{ color: 'var(--text-muted)' }}>今天没有任务，去 AI 助手生成一个吧</p>
          </div>
        ) : (
          todayPlans.map(plan => (
            <TaskCard
              key={plan.id}
              plan={plan}
              theme={theme}
              onComplete={handleComplete}
            />
          ))
        )}

        {/* ── Bottom progress bar ── */}
        {totalCount > 0 && (
          <div style={{ marginTop: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>今日进度</span>
              <span style={{ color: 'var(--primary)', fontSize: '0.8rem', fontWeight: 600 }}>
                {completedCount}/{totalCount} 任务完成
              </span>
            </div>
            <div style={{ height: '6px', background: 'var(--border)', borderRadius: '3px', overflow: 'hidden' }}>
              <div style={{
                height: '100%',
                width: `${totalCount > 0 ? (completedCount / totalCount) * 100 : 0}%`,
                background: 'var(--primary)',
                borderRadius: '3px',
                transition: 'width 0.4s ease',
                boxShadow: theme === 'night' ? '0 0 8px var(--primary)' : 'none',
              }} />
            </div>
          </div>
        )}
      </div>
    </>
  )
}

function MiniStat({ label, value, theme }: { label: string; value: string; theme: string }) {
  return (
    <div style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: theme === 'pixel' ? '0' : theme === 'minimal' ? '12px' : '8px',
      padding: '0.85rem 1rem',
      boxShadow: 'var(--shadow)',
    }}>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.72rem', marginBottom: '4px' }}>{label}</p>
      <p style={{
        color: 'var(--primary)',
        fontSize: '1.25rem',
        fontWeight: 700,
        textShadow: theme === 'night' ? '0 0 6px var(--primary)' : 'none',
      }}>{value}</p>
    </div>
  )
}

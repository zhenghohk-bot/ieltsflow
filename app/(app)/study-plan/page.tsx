'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useThemeSync } from '@/lib/hooks/use-theme-sync'
import { Calendar } from 'lucide-react'

interface StudyPlan {
  id: string
  plan_date: string
  subject: string
  task_description: string
  is_completed: boolean
}

function groupByDate(plans: StudyPlan[]) {
  const map: Record<string, StudyPlan[]> = {}
  for (const p of plans) {
    if (!map[p.plan_date]) map[p.plan_date] = []
    map[p.plan_date].push(p)
  }
  return map
}

export default function StudyPlanPage() {
  useThemeSync()
  const supabase = createClient()
  const [plans, setPlans] = useState<StudyPlan[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadPlans() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function loadPlans() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const today = new Date().toISOString().split('T')[0]
    const { data } = await supabase
      .from('study_plans')
      .select('*')
      .eq('user_id', user.id)
      .gte('plan_date', today)
      .order('plan_date', { ascending: true })
      .limit(60)
    setPlans(data ?? [])
    setLoading(false)
  }

  async function togglePlan(plan: StudyPlan) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const newVal = !plan.is_completed
    await supabase.from('study_plans').update({ is_completed: newVal }).eq('id', plan.id)
    if (newVal) {
      await supabase.from('daily_logs').insert({
        user_id: user.id,
        log_date: new Date().toISOString().split('T')[0],
        plan_id: plan.id,
      })
    }
    setPlans(prev => prev.map(p => p.id === plan.id ? { ...p, is_completed: newVal } : p))
  }

  const grouped = groupByDate(plans)
  const dates = Object.keys(grouped).sort()
  const today = new Date().toISOString().split('T')[0]

  if (loading) return (
    <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>加载中...</div>
  )

  return (
    <div style={{ maxWidth: '720px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.75rem' }}>
        <Calendar size={22} color="var(--primary)" />
        <h1 style={{ color: 'var(--text)', fontSize: '1.3rem', fontWeight: 700 }}>学习计划</h1>
      </div>

      {dates.length === 0 ? (
        <div style={{
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius)', padding: '2rem', textAlign: 'center',
        }}>
          <p style={{ color: 'var(--text-muted)' }}>暂无计划，去 AI 助手生成一个吧</p>
        </div>
      ) : (
        dates.map(date => {
          const isToday = date === today
          const [y, m, d] = date.split('-').map(Number)
          const dateObj = new Date(y, m - 1, d)
          const label = isToday ? '今天' : dateObj.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' })
          const dayPlans = grouped[date]
          const allDone = dayPlans.every(p => p.is_completed)

          return (
            <div key={date} style={{ marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <span style={{
                  color: isToday ? 'var(--primary)' : 'var(--text-muted)',
                  fontSize: '0.82rem',
                  fontWeight: isToday ? 700 : 500,
                }}>
                  {label}
                </span>
                {allDone && (
                  <span style={{
                    fontSize: '0.72rem', color: 'var(--primary)',
                    border: '1px solid var(--primary)', borderRadius: 'var(--radius)',
                    padding: '0.1rem 0.4rem',
                  }}>
                    全部完成
                  </span>
                )}
              </div>
              {dayPlans.map(plan => (
                <div
                  key={plan.id}
                  onClick={() => togglePlan(plan)}
                  style={{
                    display: 'flex', alignItems: 'flex-start', gap: '0.75rem',
                    padding: '0.75rem 1rem',
                    background: 'var(--surface)', border: '1px solid var(--border)',
                    borderRadius: 'var(--radius)', marginBottom: '0.4rem',
                    cursor: 'pointer', boxShadow: 'var(--shadow)',
                    opacity: plan.is_completed ? 0.55 : 1,
                    transition: 'opacity 0.15s',
                  }}
                >
                  <div style={{
                    width: '18px', height: '18px', borderRadius: '50%',
                    border: '2px solid var(--primary)',
                    background: plan.is_completed ? 'var(--primary)' : 'transparent',
                    flexShrink: 0, marginTop: '2px',
                  }} />
                  <div>
                    <p style={{
                      color: 'var(--text)', fontWeight: 600, fontSize: '0.9rem',
                      textDecoration: plan.is_completed ? 'line-through' : 'none',
                    }}>
                      {plan.subject}
                    </p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: '0.2rem' }}>
                      {plan.task_description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )
        })
      )}
    </div>
  )
}

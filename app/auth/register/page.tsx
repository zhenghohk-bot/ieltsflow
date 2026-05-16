'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function RegisterPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [registered, setRegistered] = useState(false)
  const [resendLoading, setResendLoading] = useState(false)
  const [resendMsg, setResendMsg] = useState('')
  const router = useRouter()
  const supabase = createClient()

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    if (password !== confirm) { setError('两次密码不一致'); return }
    setLoading(true)
    setError('')

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }

    setLoading(false)
    setRegistered(true)
  }

  async function handleResend() {
    setResendLoading(true)
    setResendMsg('')
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    setResendLoading(false)
    setResendMsg(error ? `发送失败：${error.message}` : '验证邮件已重新发送，请查收')
  }

  const cardStyle: React.CSSProperties = {
    width: '100%',
    maxWidth: '400px',
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding: '2rem',
    boxShadow: 'var(--shadow)',
  }

  const pageStyle: React.CSSProperties = {
    minHeight: '100vh',
    background: 'var(--bg)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
  }

  // ── Post-register: email verification prompt ──
  if (registered) {
    return (
      <div style={pageStyle}>
        <div style={{ ...cardStyle, textAlign: 'center' }}>
          <div style={{
            width: '52px', height: '52px',
            borderRadius: '50%',
            background: '#eff6ff',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 1.25rem',
            fontSize: '1.4rem',
          }}>
            ✉️
          </div>
          <h1 style={{ color: 'var(--text)', fontSize: '1.3rem', fontWeight: 700, marginBottom: '0.75rem' }}>
            验证你的邮箱
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.7, marginBottom: '0.5rem' }}>
            我们已向 <strong style={{ color: 'var(--text)' }}>{email}</strong> 发送了一封验证邮件，
            请前往邮箱点击链接完成验证后再登录。
          </p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.75rem' }}>
            没收到？检查垃圾邮件，或点击下方重新发送。
          </p>

          {resendMsg && (
            <p style={{
              fontSize: '0.83rem',
              color: resendMsg.startsWith('发送失败') ? '#ef4444' : '#16a34a',
              marginBottom: '0.75rem',
            }}>
              {resendMsg}
            </p>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <button
              onClick={handleResend}
              disabled={resendLoading}
              style={{
                padding: '0.65rem',
                background: 'var(--surface)',
                color: 'var(--text)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                fontSize: '0.9rem',
                cursor: resendLoading ? 'not-allowed' : 'pointer',
                opacity: resendLoading ? 0.6 : 1,
              }}
            >
              {resendLoading ? '发送中...' : '重新发送验证邮件'}
            </button>
            <button
              onClick={() => router.push('/auth/login')}
              style={{
                padding: '0.65rem',
                background: 'var(--primary)',
                color: '#fff',
                border: 'none',
                borderRadius: 'var(--radius)',
                fontSize: '0.9rem',
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: 'var(--shadow)',
              }}
            >
              已验证，去登录
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── Register form ──
  return (
    <div style={pageStyle}>
      <div style={cardStyle}>
        <h1 style={{ color: 'var(--text)', fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>
          IELTSFlow
        </h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '0.9rem' }}>
          创建你的备考账号
        </p>

        <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {[
            { label: '邮箱', type: 'email', value: email, set: setEmail },
            { label: '密码', type: 'password', value: password, set: setPassword },
            { label: '确认密码', type: 'password', value: confirm, set: setConfirm },
          ].map(({ label, type, value, set }) => (
            <div key={label}>
              <label style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.4rem' }}>
                {label}
              </label>
              <input
                type={type}
                value={value}
                onChange={e => set(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '0.6rem 0.8rem',
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  color: 'var(--text)',
                  fontSize: '1rem',
                  outline: 'none',
                }}
              />
            </div>
          ))}

          {error && <p style={{ color: '#ef4444', fontSize: '0.85rem' }}>{error}</p>}

          <button
            type="submit"
            disabled={loading}
            style={{
              padding: '0.7rem',
              background: 'var(--primary)',
              color: '#fff',
              border: 'none',
              borderRadius: 'var(--radius)',
              fontSize: '1rem',
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
              boxShadow: 'var(--shadow)',
            }}
          >
            {loading ? '注册中...' : '注册'}
          </button>
        </form>

        <p style={{ marginTop: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          已有账号？{' '}
          <Link href="/auth/login" style={{ color: 'var(--primary)', textDecoration: 'none' }}>
            登录
          </Link>
        </p>
      </div>
    </div>
  )
}

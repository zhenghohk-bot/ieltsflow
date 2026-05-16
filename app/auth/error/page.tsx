'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'

function AuthErrorContent() {
  const searchParams = useSearchParams()
  const msg = searchParams.get('msg') ?? '验证失败，请重试'

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1rem',
    }}>
      <div style={{
        width: '100%',
        maxWidth: '400px',
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        padding: '2.5rem 2rem',
        boxShadow: 'var(--shadow)',
        textAlign: 'center',
      }}>
        <div style={{
          width: '56px', height: '56px',
          borderRadius: '50%',
          background: '#fee2e2',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 1.25rem',
          fontSize: '1.5rem',
        }}>
          ✕
        </div>
        <h1 style={{ color: 'var(--text)', fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.75rem' }}>
          验证失败
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6, marginBottom: '2rem' }}>
          {decodeURIComponent(msg)}
        </p>
        <Link
          href="/auth/register"
          style={{
            display: 'block',
            padding: '0.75rem',
            background: 'var(--primary)',
            color: '#fff',
            borderRadius: 'var(--radius)',
            fontSize: '1rem',
            fontWeight: 600,
            textDecoration: 'none',
            boxShadow: 'var(--shadow)',
          }}
        >
          重新注册
        </Link>
        <Link
          href="/auth/login"
          style={{
            display: 'block',
            marginTop: '0.75rem',
            color: 'var(--text-muted)',
            fontSize: '0.9rem',
            textDecoration: 'none',
          }}
        >
          返回登录
        </Link>
      </div>
    </div>
  )
}

export default function AuthErrorPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: 'var(--bg)' }} />}>
      <AuthErrorContent />
    </Suspense>
  )
}

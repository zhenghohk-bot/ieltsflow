'use client'

import { Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'

function AuthSuccessContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const next = searchParams.get('next') ?? 'onboarding'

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
          background: '#dcfce7',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 1.25rem',
          fontSize: '1.5rem',
        }}>
          ✓
        </div>
        <h1 style={{ color: 'var(--text)', fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.75rem' }}>
          验证成功
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '2rem' }}>
          你的邮箱已成功验证，欢迎加入 IELTSFlow！
        </p>
        <button
          onClick={() => router.push(`/${next}`)}
          style={{
            width: '100%',
            padding: '0.75rem',
            background: 'var(--primary)',
            color: '#fff',
            border: 'none',
            borderRadius: 'var(--radius)',
            fontSize: '1rem',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: 'var(--shadow)',
          }}
        >
          开始备考 →
        </button>
      </div>
    </div>
  )
}

export default function AuthSuccessPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: 'var(--bg)' }} />}>
      <AuthSuccessContent />
    </Suspense>
  )
}

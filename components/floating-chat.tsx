'use client'

import Link from 'next/link'
import { MessageCircle } from 'lucide-react'

export function FloatingChat() {
  return (
    <Link href="/chat" style={{ textDecoration: 'none' }}>
      <div style={{
        position: 'fixed',
        bottom: '1.75rem',
        right: '1.75rem',
        width: '50px',
        height: '50px',
        borderRadius: '50%',
        background: 'var(--primary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        boxShadow: 'var(--shadow)',
        zIndex: 150,
      }}>
        <MessageCircle size={22} color="#fff" strokeWidth={2} />
      </div>
    </Link>
  )
}

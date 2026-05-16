'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import { Calendar, MessageCircle, PenLine, BookX, User, Palette, LogOut, Menu, X, LucideIcon } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

const NAV_LINKS = [
  { href: '/dashboard', label: '主页', Icon: null },
  { href: '/study-plan', label: '学习计划', Icon: Calendar },
  { href: '/chat', label: 'AI 助手', Icon: MessageCircle },
  { href: '/writing', label: '写作批改', Icon: PenLine },
  { href: '/wrong-questions', label: '错题本', Icon: BookX },
]

const TEACHER_NAMES: Record<string, string> = {
  minimal: 'Alex',
  pixel: '小雅',
  night: 'Shadow',
}

function useHeaderStyle(theme: string) {
  if (theme === 'pixel') return {
    background: 'var(--surface)',
    borderBottom: '2px solid var(--primary)',
    boxShadow: 'none',
  }
  if (theme === 'night') return {
    background: '#000000',
    borderBottom: '1px solid var(--primary)',
    boxShadow: '0 1px 12px rgba(0,255,65,0.15)',
  }
  return {
    background: '#ffffff',
    borderBottom: '1px solid var(--border)',
    boxShadow: 'none',
  }
}

export function TopNav() {
  const pathname = usePathname()
  const router = useRouter()
  const { theme = 'minimal' } = useTheme()
  const supabase = createClient()

  const [userInitial, setUserInitial] = useState('U')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const headerStyle = useHeaderStyle(theme)
  const teacherName = TEACHER_NAMES[theme] ?? 'Alex'

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user?.email) setUserInitial(user.email[0].toUpperCase())
    })
  }, [supabase])

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  // Close mobile menu on route change
  useEffect(() => { setMobileOpen(false) }, [pathname])

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/auth/login')
  }

  const linkColor = (href: string) => pathname.startsWith(href) ? 'var(--primary)' : 'var(--text)'
  const glowStyle = (href: string) =>
    theme === 'night' && pathname.startsWith(href)
      ? { textShadow: '0 0 8px var(--primary)' }
      : {}

  return (
    <>
      <header style={{
        ...headerStyle,
        position: 'fixed',
        top: 0, left: 0, right: 0,
        height: '56px',
        zIndex: 200,
        display: 'flex',
        alignItems: 'center',
        padding: '0 1.5rem',
        fontFamily: 'var(--font)',
      }}>
        {/* Left: Logo */}
        <Link href="/dashboard" style={{ textDecoration: 'none', flexShrink: 0 }}>
          <span style={{ color: 'var(--primary)', fontWeight: 800, fontSize: '1.1rem', letterSpacing: '-0.5px' }}>
            IELTSFlow
          </span>
        </Link>

        {/* Center: Nav links (desktop) */}
        <nav style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.25rem',
          margin: '0 auto',
          padding: '0 1rem',
        }} className="desktop-nav">
          {NAV_LINKS.map(({ href, label, Icon }) => {
            const active = pathname.startsWith(href)
            return (
              <Link
                key={href}
                href={href}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '0.4rem 0.75rem',
                  borderRadius: 'var(--radius)',
                  textDecoration: 'none',
                  fontSize: '0.88rem',
                  fontWeight: active ? 600 : 400,
                  color: linkColor(href),
                  background: active ? 'var(--primary)' + '18' : 'transparent',
                  boxShadow: theme === 'pixel' && active ? 'var(--shadow)' : 'none',
                  transition: 'all 0.1s',
                  ...glowStyle(href),
                }}
              >
                {Icon && <Icon size={15} strokeWidth={active ? 2.2 : 1.8} />}
                {label}
              </Link>
            )
          })}
        </nav>

        {/* Right: Teacher tag + Avatar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
          {/* Teacher tag */}
          <span style={{
            fontSize: '0.75rem',
            color: 'var(--primary)',
            border: '1px solid var(--primary)',
            borderRadius: 'var(--radius)',
            padding: '0.15rem 0.55rem',
            fontWeight: 500,
            display: 'none',
            boxShadow: theme === 'night' ? '0 0 6px var(--primary)' : 'none',
          }} className="teacher-tag">
            {teacherName}
          </span>

          {/* Avatar dropdown */}
          <div ref={dropdownRef} style={{ position: 'relative' }}>
            <button
              onClick={() => setDropdownOpen(v => !v)}
              style={{
                width: '34px', height: '34px',
                borderRadius: '50%',
                background: 'var(--primary)',
                color: '#fff',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: '0.9rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: theme === 'night' ? '0 0 8px var(--primary)' : 'none',
              }}
            >
              {userInitial}
            </button>

            {dropdownOpen && (
              <div style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                right: 0,
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                boxShadow: theme === 'night' ? '0 4px 20px rgba(0,255,65,0.2)' : '0 4px 16px rgba(0,0,0,0.12)',
                minWidth: '160px',
                overflow: 'hidden',
                zIndex: 300,
              }}>
                <DropdownItem
                  Icon={User}
                  label="我的档案"
                  onClick={() => { router.push('/settings?tab=profile'); setDropdownOpen(false) }}
                  theme={theme}
                />
                <DropdownItem
                  Icon={Palette}
                  label="主题与老师"
                  onClick={() => { router.push('/settings?tab=theme'); setDropdownOpen(false) }}
                  theme={theme}
                />
                <div style={{ height: '1px', background: 'var(--border)', margin: '0.25rem 0' }} />
                <DropdownItem
                  Icon={LogOut}
                  label="退出登录"
                  onClick={() => { setConfirmLogout(true); setDropdownOpen(false) }}
                  theme={theme}
                  danger
                />
              </div>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileOpen(v => !v)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text)',
              display: 'none',
              padding: '4px',
            }}
            className="hamburger"
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      {/* Mobile menu */}
      {mobileOpen && (
        <div style={{
          position: 'fixed',
          top: '56px', left: 0, right: 0,
          background: 'var(--surface)',
          borderBottom: '1px solid var(--border)',
          zIndex: 190,
          padding: '0.75rem 1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.25rem',
        }}>
          {NAV_LINKS.map(({ href, label, Icon }) => {
            const active = pathname.startsWith(href)
            return (
              <Link
                key={href}
                href={href}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '0.6rem 0.75rem',
                  borderRadius: 'var(--radius)',
                  textDecoration: 'none',
                  fontSize: '0.95rem',
                  fontWeight: active ? 600 : 400,
                  color: active ? 'var(--primary)' : 'var(--text)',
                  background: active ? 'var(--primary)' + '18' : 'transparent',
                }}
              >
                {Icon && <Icon size={17} />}
                {label}
              </Link>
            )
          })}
        </div>
      )}

      {/* Logout confirm modal */}
      {confirmLogout && (
        <div style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.5)',
          zIndex: 400,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
        }}>
          <div style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: '1.5rem',
            maxWidth: '320px',
            width: '100%',
            boxShadow: 'var(--shadow)',
          }}>
            <p style={{ color: 'var(--text)', fontWeight: 600, marginBottom: '0.5rem' }}>确认退出登录？</p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '1.25rem' }}>退出后需要重新登录才能访问你的备考数据。</p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setConfirmLogout(false)}
                style={{
                  padding: '0.45rem 1rem',
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  color: 'var(--text)',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                }}
              >
                取消
              </button>
              <button
                onClick={handleLogout}
                style={{
                  padding: '0.45rem 1rem',
                  background: '#ef4444',
                  border: 'none',
                  borderRadius: 'var(--radius)',
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                }}
              >
                退出
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Responsive styles */}
      <style>{`
        @media (min-width: 768px) {
          .desktop-nav { display: flex !important; }
          .teacher-tag { display: inline-block !important; }
          .hamburger { display: none !important; }
        }
        @media (max-width: 767px) {
          .desktop-nav { display: none !important; }
          .hamburger { display: flex !important; }
        }
      `}</style>
    </>
  )
}

function DropdownItem({
  Icon, label, onClick, theme, danger = false,
}: {
  Icon: LucideIcon
  label: string
  onClick: () => void
  theme: string
  danger?: boolean
}) {
  const [hovered, setHovered] = useState(false)
  const color = danger ? '#ef4444' : hovered ? 'var(--primary)' : 'var(--text)'
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        width: '100%',
        padding: '0.55rem 0.9rem',
        background: hovered ? 'var(--primary)' + '14' : 'transparent',
        border: 'none',
        cursor: 'pointer',
        color,
        fontSize: '0.88rem',
        textAlign: 'left',
        fontFamily: 'var(--font)',
        textShadow: theme === 'night' && hovered ? '0 0 6px var(--primary)' : 'none',
      }}
    >
      <Icon size={15} color={color} />
      {label}
    </button>
  )
}

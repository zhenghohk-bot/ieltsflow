'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import { Home, MessageCircle, PenLine, BookX, Settings } from 'lucide-react'

const NAV_ITEMS = [
  { href: '/dashboard', label: '主页', Icon: Home },
  { href: '/chat', label: 'AI 助手', Icon: MessageCircle },
  { href: '/writing', label: '写作', Icon: PenLine },
  { href: '/wrong-questions', label: '错题', Icon: BookX },
  { href: '/settings', label: '设置', Icon: Settings },
]

function useNavBorderStyle(theme: string) {
  if (theme === 'pixel') return `2px solid var(--primary)`
  if (theme === 'night') return `1px solid var(--primary)`
  return `1px solid var(--border)`
}

function useNavBgStyle(theme: string) {
  if (theme === 'night') return '#000000'
  return 'var(--surface)'
}

function useNavBoxShadow(theme: string) {
  if (theme === 'night') return `0 -1px 8px var(--primary)`
  return 'none'
}

export function BottomNav() {
  const pathname = usePathname()
  const { theme = 'minimal' } = useTheme()

  const borderTop = useNavBorderStyle(theme)
  const background = useNavBgStyle(theme)
  const boxShadow = useNavBoxShadow(theme)

  return (
    <nav style={{
      position: 'fixed',
      bottom: 0,
      left: 0,
      right: 0,
      background,
      borderTop,
      boxShadow,
      display: 'flex',
      justifyContent: 'space-around',
      padding: '0.5rem 0 calc(0.5rem + env(safe-area-inset-bottom))',
      zIndex: 100,
    }}>
      {NAV_ITEMS.map(({ href, label, Icon }) => {
        const active = pathname.startsWith(href)
        const color = active ? 'var(--primary)' : 'var(--text-muted)'
        return (
          <Link
            key={href}
            href={href}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
              textDecoration: 'none',
              padding: '0.35rem 0.9rem',
              minWidth: '56px',
            }}
          >
            <Icon
              size={22}
              color={color}
              strokeWidth={active ? 2.2 : 1.8}
              style={theme === 'night' && active ? { filter: 'drop-shadow(0 0 4px var(--primary))' } : undefined}
            />
            <span style={{
              fontSize: '0.68rem',
              color,
              fontWeight: active ? 600 : 400,
              fontFamily: 'var(--font)',
            }}>
              {label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}

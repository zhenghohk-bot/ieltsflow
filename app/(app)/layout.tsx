import { TopNav } from '@/components/top-nav'
import { FloatingChat } from '@/components/floating-chat'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <TopNav />
      <main style={{
        paddingTop: '56px',
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '56px 1.5rem 2rem',
      }}>
        {children}
      </main>
      <FloatingChat />
    </div>
  )
}

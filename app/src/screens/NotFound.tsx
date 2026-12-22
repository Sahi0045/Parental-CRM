import { useLocation } from 'react-router-dom'
import { TopNav } from '../components/Shell'
import { Chip, Ticks } from '../components/ui'

export default function NotFound() {
  const { pathname } = useLocation()
  return (
    <>
      <TopNav />
      <section className="card" style={{ flex: 1, display: 'grid', placeItems: 'center', textAlign: 'center', minHeight: 420 }}>
        <div style={{ maxWidth: 440, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div className="t-display num" style={{ color: 'var(--teal)' }}>404</div>
          <div style={{ margin: '18px 0 26px' }}>
            <Ticks total={21} filled={10} height={22} gap={6} />
          </div>
          <h1 className="t-heading">This page took a wrong turn</h1>
          <p className="muted" style={{ margin: '10px 0 26px' }}>
            Nothing lives at <span className="t-medium" style={{ color: 'var(--ink)', overflowWrap: 'anywhere' }}>{pathname}</span>. It may have moved, or the link was mistyped.
          </p>
          <Chip variant="primary" icon="back" to="/">Back to Dashboard</Chip>
        </div>
      </section>
    </>
  )
}

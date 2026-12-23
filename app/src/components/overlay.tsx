import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Icon } from './Icon'
import { IconButton } from './ui'

/* Overlays are driven by the ?modal= search param, so every modal and drawer has its own link. */
export function useOverlay() {
  const [params, setParams] = useSearchParams()
  const current = params.get('modal')
  const open = useCallback((name: string, extra?: Record<string, string>) => {
    setParams((p) => {
      const n = new URLSearchParams(p)
      n.set('modal', name)
      if (extra) Object.entries(extra).forEach(([k, v]) => n.set(k, v))
      return n
    })
  }, [setParams])
  const close = useCallback(() => {
    setParams((p) => {
      const n = new URLSearchParams(p)
      n.delete('modal'); for (const k of ['advisor', 'b', 't', 'lead', 'squad', 'assignee']) n.delete(k)
      return n
    })
  }, [setParams])
  return { current, open, close, params }
}

function useEscape(onClose: () => void) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', h); document.body.style.overflow = prev }
  }, [onClose])
}

export function Modal({ title, sub, onClose, children, footer, wide }: {
  title: ReactNode; sub?: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean
}) {
  useEscape(onClose)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current?.querySelector<HTMLElement>('input, textarea, button:not([aria-label="Close"])')?.focus() }, [])
  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={'modal' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}>
        <div className="row between top" style={{ marginBottom: 24 }}>
          <div>
            <h2 className="t-heading">{title}</h2>
            {sub && <div className="muted" style={{ marginTop: 6 }}>{sub}</div>}
          </div>
          <IconButton icon="close" label="Close" variant="soft" onClick={onClose} />
        </div>
        {children}
        {footer && <div className="row wrap" style={{ justifyContent: 'flex-end', gap: 8, marginTop: 28 }}>{footer}</div>}
      </div>
    </div>
  )
}

export function Drawer({ title, sub, onClose, children, footer }: {
  title: ReactNode; sub?: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode
}) {
  useEscape(onClose)
  return (
    <div className="scrim drawer-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}>
        <div className="row between top">
          <div>
            <h2 className="t-heading">{title}</h2>
            {sub && <div className="muted" style={{ marginTop: 4 }}>{sub}</div>}
          </div>
          <IconButton icon="close" label="Close" variant="soft" onClick={onClose} />
        </div>
        <div className="stack md grow" style={{ overflow: 'auto' }}>{children}</div>
        {footer}
      </aside>
    </div>
  )
}

/* ---------- Toasts ---------- */
const ToastCtx = createContext<(msg: string) => void>(() => {})
export const useToast = () => useContext(ToastCtx)
export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(null), 2600)
    return () => clearTimeout(t)
  }, [msg])
  return (
    <ToastCtx.Provider value={setMsg}>
      {children}
      {msg && <div className="toast" role="status"><Icon name="check" size={18} />{msg}</div>}
    </ToastCtx.Provider>
  )
}

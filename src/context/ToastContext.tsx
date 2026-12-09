import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react'

type ToastKind = 'success' | 'error' | 'info'
interface Toast {
  id: number
  kind: ToastKind
  title: string
  body?: string
}

const ToastContext = createContext<(t: Omit<Toast, 'id'>) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const dismiss = useCallback((id: number) => setToasts((ts) => ts.filter((t) => t.id !== id)), [])
  const push = useCallback(
    (t: Omit<Toast, 'id'>) => {
      const id = Date.now() + Math.random()
      setToasts((ts) => [...ts, { ...t, id }])
      setTimeout(() => dismiss(id), 5000)
    },
    [dismiss],
  )

  const icon = { success: CheckCircle2, error: AlertTriangle, info: Info }

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div aria-live="polite" className="ph-lift fixed bottom-4 right-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-3">
        <AnimatePresence>
          {toasts.map((t) => {
            const Icon = icon[t.kind]
            return (
              <motion.div
                key={t.id}
                role={t.kind === 'error' ? 'alert' : 'status'}
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40 }}
                className={`panel flex items-start gap-3 p-4 shadow-2xl ${
                  t.kind === 'error' ? 'border-blood-500/70' : t.kind === 'success' ? 'border-gold-400/60' : ''
                }`}
              >
                <Icon className={`mt-0.5 size-5 shrink-0 ${t.kind === 'error' ? 'text-blood-300' : 'text-gold-300'}`} aria-hidden />
                <div className="flex-1">
                  <p className="font-semibold text-parchment-50">{t.title}</p>
                  {t.body && <p className="mt-0.5 text-sm text-parchment-300">{t.body}</p>}
                </div>
                <button onClick={() => dismiss(t.id)} className="rounded p-1 text-parchment-400 hover:text-parchment-50" aria-label="Dismiss notification">
                  <X className="size-4" />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext)

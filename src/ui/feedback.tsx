import { CircleAlert, CircleCheck } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { storageEvents } from '../lib/store.ts'
import { FeedbackContext, type ConfirmOptions } from './feedback-context.ts'
import { Button, Sheet } from './kit.tsx'

interface Toast { id: number; text: string; bad?: boolean }

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const [ask, setAsk] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null)
  const n = useRef(0)

  const toast = useCallback((text: string, bad?: boolean) => {
    const id = ++n.current
    setToasts((t) => [...t.slice(-2), { id, text, bad }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), bad ? 9000 : 3200)
  }, [])
  const confirm = useCallback((o: ConfirmOptions) => new Promise<boolean>((resolve) => setAsk({ ...o, resolve })), [])

  useEffect(() => {
    const on = (e: Event) => toast((e as CustomEvent<string>).detail, true)
    storageEvents.addEventListener('problem', on)
    return () => storageEvents.removeEventListener('problem', on)
  }, [toast])

  const close = (ok: boolean) => {
    ask?.resolve(ok)
    setAsk(null)
  }
  const value = useMemo(() => ({ toast, confirm }), [toast, confirm])
  return (
    <FeedbackContext value={value}>
      {children}
      {ask && (
        <Sheet title={ask.title} onClose={() => close(false)}>
          <p className="text-ink-2">{ask.body}</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="soft" onClick={() => close(false)} autoFocus>Giữ lại</Button>
            <Button variant={ask.danger === false ? 'primary' : 'danger'} onClick={() => close(true)}>{ask.action}</Button>
          </div>
        </Sheet>
      )}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 lg:bottom-6">
        <AnimatePresence>
          {toasts.map((t) => (
            <m.div key={t.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }}
              className="flex max-w-md items-center gap-2.5 rounded-2xl bg-[#1c2250] px-4 py-3 text-sm font-medium text-white shadow-pop dark:border dark:border-line">
              {t.bad ? <CircleAlert size={18} className="shrink-0 text-[#ff9fb0]" aria-hidden /> : <CircleCheck size={18} className="shrink-0 text-[#5fe0ae]" aria-hidden />}
              {t.text}
            </m.div>
          ))}
        </AnimatePresence>
      </div>
    </FeedbackContext>
  )
}

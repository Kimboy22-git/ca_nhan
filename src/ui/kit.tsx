import { Check, ChevronLeft, ChevronRight, X, type LucideIcon } from 'lucide-react'
import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from 'react'
import { cx } from '../lib/util.ts'

type Variant = 'primary' | 'soft' | 'ghost' | 'danger'
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-accent text-on-accent hover:brightness-110 shadow-card',
  soft: 'border border-line bg-surface text-ink hover:border-ink-3',
  ghost: 'text-ink-2 hover:bg-sunken hover:text-ink',
  danger: 'bg-bad text-on-accent hover:brightness-110',
}
export const btn = (variant: Variant = 'primary', size: 'md' | 'sm' = 'md') =>
  cx('inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-medium whitespace-nowrap transition active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50', size === 'md' ? 'min-h-11 px-4 py-2' : 'min-h-9 px-3 py-1.5 text-sm', VARIANTS[variant])

export function Button({ variant, size, icon: Icon, className, children, ...p }: ComponentProps<'button'> & { variant?: Variant; size?: 'md' | 'sm'; icon?: LucideIcon }) {
  return (
    <button type="button" className={cx(btn(variant, size), className)} {...p}>
      {Icon && <Icon size={size === 'sm' ? 16 : 18} aria-hidden />}
      {children}
    </button>
  )
}
export function IconButton({ label, icon: Icon, className, size = 18, ...p }: Omit<ComponentProps<'button'>, 'children'> & { label: string; icon: LucideIcon; size?: number }) {
  return (
    <button type="button" aria-label={label} title={label} className={cx('grid size-10 shrink-0 place-items-center rounded-xl text-ink-3 transition hover:bg-sunken hover:text-ink active:scale-95 disabled:opacity-40', className)} {...p}>
      <Icon size={size} aria-hidden />
    </button>
  )
}

export function Card({ className, children, ...p }: ComponentProps<'section'>) {
  return <section className={cx('min-w-0 rounded-[20px] border border-line bg-surface p-5 shadow-card', className)} {...p}>{children}</section>
}
export function CardTitle({ children, action, hint }: { children: ReactNode; action?: ReactNode; hint?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-lg font-semibold">{children}</h2>
        {hint && <p className="mt-0.5 text-sm text-ink-3">{hint}</p>}
      </div>
      {action && <div className="-mt-1 -mr-2 shrink-0">{action}</div>}
    </div>
  )
}
export function PageHeader({ title, lead, actions }: { title: string; lead?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="text-[1.75rem] font-semibold sm:text-4xl">{title}</h1>
        {lead && <p className="mt-1.5 max-w-[62ch] text-ink-2">{lead}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

export function Field({ label, error, hint, children, className }: { label: string; error?: string | null; hint?: ReactNode; className?: string; children: (p: { id: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined }) => ReactNode }) {
  const id = useId()
  const note = error ?? hint
  return (
    <div className={cx('min-w-0', className)}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink-2">{label}</label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': note ? `${id}-n` : undefined })}
      {note && <p id={`${id}-n`} role={error ? 'alert' : undefined} className={cx('mt-1.5 text-sm', error ? 'text-bad' : 'text-ink-3')}>{note}</p>}
    </div>
  )
}

export function Segmented<T extends string>({ label, value, options, onChange, full }: { label: string; value: T; options: { value: T; label: string; icon?: LucideIcon }[]; onChange: (v: T) => void; full?: boolean }) {
  return (
    <div role="group" aria-label={label} className={cx('inline-flex max-w-full overflow-x-auto rounded-xl bg-sunken p-1', full && 'w-full')}>
      {options.map(({ value: v, label: l, icon: Icon }) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}
          className={cx('inline-flex min-h-9 items-center justify-center gap-1.5 rounded-[9px] px-3 text-sm font-medium whitespace-nowrap transition focus-visible:outline-offset-[-2px]', full && 'flex-1', v === value ? 'bg-surface text-ink shadow-card' : 'text-ink-3 hover:text-ink')}>
          {Icon && <Icon size={16} aria-hidden />}{l}
        </button>
      ))}
    </div>
  )
}

export function Chip({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | 'accent' | 'warn' | 'bad' | 'good' }) {
  const t = { plain: 'bg-sunken text-ink-2', accent: 'bg-accent-soft text-accent', warn: 'bg-warn-soft text-warn', bad: 'bg-bad-soft text-bad', good: 'bg-money-soft text-good' }[tone]
  return <span className={cx('inline-flex max-w-full items-center gap-1 rounded-lg px-2 py-0.5 text-[13px] font-medium', t)}>{children}</span>
}

export function Bar({ ratio, label, tone = 'accent', className }: { ratio: number; label: string; tone?: 'accent' | 'warn' | 'bad'; className?: string }) {
  const v = Math.round(Math.min(Math.max(ratio, 0), 1) * 100)
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} className={cx('h-2 overflow-hidden rounded-full bg-sunken dark:bg-line', className)}>
      <div className={cx('h-full rounded-full transition-[width] duration-500', { accent: 'bg-accent', warn: 'bg-warn', bad: 'bg-bad' }[tone])} style={{ width: `${v}%` }} />
    </div>
  )
}
export function Ring({ ratio, size = 72, stroke = 7, children, label }: { ratio: number; size?: number; stroke?: number; children?: ReactNode; label: string }) {
  const v = Math.min(Math.max(ratio, 0), 1)
  const r = (size - stroke) / 2
  return (
    <div role="img" aria-label={label} className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        {v > 0 && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth={stroke} strokeLinecap="round" pathLength={1} strokeDasharray={`${v} 1`} className="transition-[stroke-dasharray] duration-500" />}
      </svg>
      <span className="num relative font-display text-sm font-semibold">{children}</span>
    </div>
  )
}

export function CheckButton({ checked, label, onChange, round }: { checked: boolean; label: string; onChange: () => void; round?: boolean }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} onClick={onChange} className="group -m-2 grid size-10 shrink-0 place-items-center">
      <span className={cx('grid size-6 place-items-center border-2 transition', round ? 'rounded-full' : 'rounded-lg', checked ? 'pop border-accent bg-accent text-on-accent' : 'border-ink-3 group-hover:border-accent')}>
        {checked && <Check size={15} strokeWidth={3} aria-hidden />}
      </span>
    </button>
  )
}

export function Empty({ icon: Icon, title, children, action }: { icon: LucideIcon; title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <svg viewBox="0 0 120 72" className="mb-1 h-20 text-line" aria-hidden>
        <ellipse cx="60" cy="38" rx="56" ry="20" fill="none" stroke="currentColor" strokeWidth="2" />
        <ellipse cx="60" cy="38" rx="38" ry="12" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3 5" />
        <circle cx="60" cy="36" r="20" fill="var(--accent-soft)" /><circle cx="108" cy="28" r="4" fill="var(--accent)" />
        <Icon x={49} y={25} size={22} color="var(--accent)" />
      </svg>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-1 max-w-[42ch] text-ink-2">{children}</p>
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}

export function Stepper({ label, onPrev, onNext, prevLabel, nextLabel }: { label: string; onPrev: () => void; onNext: () => void; prevLabel: string; nextLabel: string }) {
  return (
    <div className="inline-flex items-center rounded-xl border border-line bg-surface">
      <IconButton label={prevLabel} icon={ChevronLeft} onClick={onPrev} />
      <span className="num min-w-32 px-1 text-center font-medium" aria-live="polite">{label}</span>
      <IconButton label={nextLabel} icon={ChevronRight} onClick={onNext} />
    </div>
  )
}

/** Hộp thoại dùng thẻ <dialog> gốc: tự giữ focus, đóng bằng phím Esc. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const el = ref.current
    if (el && !el.open) el.showModal()
    document.body.style.overflow = 'hidden'
    return () => void (document.body.style.overflow = '')
  }, [])
  return (
    <dialog ref={ref} className="sheet" aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose() }}>
      <div className="flex max-h-[inherit] flex-col">
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-2">
          <h2 id={id} className="text-xl font-semibold">{title}</h2>
          <IconButton label="Đóng" icon={X} onClick={onClose} />
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pt-1 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </dialog>
  )
}
export function FormActions({ onCancel, submit, onDelete }: { onCancel: () => void; submit: string; onDelete?: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 pt-2">
      {onDelete && <Button variant="ghost" className="mr-auto text-bad" onClick={onDelete}>Xóa</Button>}
      <Button variant="soft" className="ml-auto" onClick={onCancel}>Hủy</Button>
      <button type="submit" className={btn()}>{submit}</button>
    </div>
  )
}

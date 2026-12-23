import { BookOpen, CalendarDays, ChartColumn, CircleGauge, Compass, House, LayoutDashboard, Layers, ListChecks, PiggyBank, Plus, Puzzle, ReceiptText, Repeat2, Settings, Sparkles, StickyNote, Target, Trophy, Wallet, type LucideIcon } from 'lucide-react'
import * as m from 'motion/react-m'
import { Suspense, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { cx } from '../lib/util.ts'
import { APP_LABEL, SECTIONS, type AppId } from '../routes.ts'
import { btn } from './kit.tsx'
import { Brand, Planet } from './Orbits.tsx'
import { ThemeToggle } from './ThemeToggle.tsx'

const ICONS: Record<string, LucideIcon> = {
  '/life': LayoutDashboard, '/life/tasks': ListChecks, '/life/habits': Repeat2, '/life/goals': Target, '/life/calendar': CalendarDays, '/life/notes': StickyNote,
  '/money': CircleGauge, '/money/transactions': ReceiptText, '/money/budgets': PiggyBank, '/money/reports': ChartColumn, '/money/tools': Layers, '/money/wallets': Wallet,
  '/wonder': Sparkles, '/wonder/library': BookOpen, '/wonder/quiz': Puzzle, '/wonder/cards': Layers, '/wonder/journey': Trophy,
}
const APPS = Object.keys(SECTIONS) as AppId[]
const isRoot = (p: string) => p === '/life' || p === '/money' || p === '/wonder'

export function Loading() {
  return <div role="status" className="grid min-h-[50vh] place-items-center text-ink-3"><span className="flex items-center gap-3"><span className="size-5 animate-spin rounded-full border-2 border-line border-t-accent" aria-hidden />Đang mở…</span></div>
}

export function Shell({ app, addLabel, onAdd, children }: { app: AppId; addLabel: string; onAdd: () => void; children: ReactNode }) {
  const { pathname } = useLocation()
  const AddIcon = app === 'wonder' ? Compass : Plus
  return (
    <div data-app={app} className="lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <a href="#main" className="sr-only z-50 rounded-xl bg-accent px-4 py-2 text-on-accent focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Đến nội dung chính</a>

      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto border-r border-line bg-surface px-4 py-5 lg:flex">
        <Link to="/" className="flex items-center gap-2.5 rounded-xl px-1.5 font-display text-[17px] font-semibold"><Brand />Personal Universe</Link>
        <nav aria-label="Ứng dụng" className="flex gap-1 rounded-2xl bg-sunken p-1.5">
          {APPS.map((a) => (
            <Link key={a} to={SECTIONS[a][0].path} title={APP_LABEL[a]} aria-label={APP_LABEL[a]} aria-current={a === app ? 'true' : undefined}
              className={cx('grid flex-1 place-items-center rounded-xl py-1.5 transition', a === app ? 'bg-surface shadow-card' : 'opacity-65 hover:opacity-100')}>
              <Planet app={a} size={34} />
            </Link>
          ))}
        </nav>
        <nav aria-label={APP_LABEL[app]}>
          <p className="mb-2 px-3 font-display text-lg font-semibold">{APP_LABEL[app]}</p>
          <ul className="space-y-0.5">
            {SECTIONS[app].map((s) => {
              const Icon = ICONS[s.path]!
              return (
                <li key={s.path}>
                  <NavLink to={s.path} end={isRoot(s.path)} className={({ isActive }) => cx('flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium transition', isActive ? 'bg-accent-soft text-accent' : 'text-ink-2 hover:bg-sunken hover:text-ink')}>
                    <Icon size={19} aria-hidden />{s.label}
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </nav>
        <button type="button" onClick={onAdd} className={btn()}><AddIcon size={18} aria-hidden />{addLabel}</button>
        <div className="mt-auto flex items-center justify-between border-t border-line pt-3">
          <Link to="/settings" className="flex min-h-10 items-center gap-3 rounded-xl px-3 font-medium text-ink-2 hover:bg-sunken hover:text-ink"><Settings size={19} aria-hidden />Cài đặt</Link>
          <ThemeToggle />
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center gap-1 border-b border-line bg-bg/90 px-3 pt-[env(safe-area-inset-top)] backdrop-blur-lg lg:hidden">
          <Link to="/" aria-label="Trang chủ Personal Universe" className="grid size-11 place-items-center rounded-xl text-ink-2"><House size={20} aria-hidden /></Link>
          <nav aria-label="Ứng dụng" className="flex py-1.5">
            {APPS.map((a) => (
              <Link key={a} to={SECTIONS[a][0].path} aria-label={APP_LABEL[a]} aria-current={a === app ? 'true' : undefined} className={cx('grid size-11 place-items-center rounded-xl transition', a === app ? 'bg-surface shadow-card' : 'opacity-60')}><Planet app={a} size={30} /></Link>
            ))}
          </nav>
          <span className="ml-auto" />
          <ThemeToggle />
          <button type="button" onClick={onAdd} aria-label={addLabel} className={cx(btn(), 'px-3')}><AddIcon size={18} aria-hidden /><span className="max-[359px]:hidden">{app === 'wonder' ? 'Khám phá' : 'Thêm'}</span></button>
        </header>

        <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 pt-6 pb-32 outline-none sm:px-6 lg:px-10 lg:pt-9 lg:pb-16">
          <Suspense fallback={<Loading />}>
            <m.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{children}</m.div>
          </Suspense>
        </main>

        <nav aria-label={`Mục trong ${APP_LABEL[app]}`} className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden">
          <ul className="mx-auto flex max-w-xl">
            {SECTIONS[app].map((s) => {
              const Icon = ICONS[s.path]!
              return (
                <li key={s.path} className="min-w-0 flex-1">
                  <NavLink to={s.path} end={isRoot(s.path)} className={({ isActive }) => cx('flex min-h-[60px] flex-col items-center justify-center gap-1 text-[11px] leading-none font-medium focus-visible:outline-offset-[-3px]', isActive ? 'text-accent' : 'text-ink-3')}>
                    <Icon size={21} aria-hidden /><span className="max-w-full truncate">{s.label}</span>
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
    </div>
  )
}

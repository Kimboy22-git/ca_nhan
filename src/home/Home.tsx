import { ArrowUpRight, DatabaseBackup, Settings } from 'lucide-react'
import * as m from 'motion/react-m'
import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { diffDays, fmtLong, fmtRelative, greeting, monthKey, toDateStr } from '../lib/date.ts'
import { useTitle, useToday } from '../lib/hooks.ts'
import { prefsStore } from '../lib/prefs.ts'
import { lifeStore, sortTasks, todaySummary } from '../life/model.ts'
import { syncRecurring } from '../money/actions.ts'
import { budgetStatus, periodRange, summarize } from '../money/calc.ts'
import { pct, vnd } from '../money/format.ts'
import { moneyStore } from '../money/model.ts'
import { APP_LABEL, type AppId } from '../routes.ts'
import { Bar, btn } from '../ui/kit.tsx'
import { Brand, Planet } from '../ui/Orbits.tsx'
import { ThemeToggle } from '../ui/ThemeToggle.tsx'
import { ARTICLES, minutes, TOPICS } from '../wonder/content/index.ts'
import { articleOfDay, wonderStore } from '../wonder/model.ts'
import { Orrery } from './Orrery.tsx'

function AppCard({ app, to, lead, action, children, index }: { app: AppId; to: string; lead: string; action: string; children: ReactNode; index: number }) {
  return (
    <m.article data-app={app} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * index, duration: 0.4 }}
      className="group relative flex flex-col rounded-3xl border border-line bg-surface p-5 shadow-card transition-colors focus-within:border-accent hover:border-accent sm:p-6">
      <div className="flex items-center gap-3">
        <Planet app={app} size={52} className="transition-transform duration-500 group-hover:rotate-[14deg]" />
        <div>
          <h2 className="text-xl font-semibold">{APP_LABEL[app]}</h2>
          <p className="text-sm text-ink-3">{lead}</p>
        </div>
      </div>
      <div className="my-5 flex-1">{children}</div>
      <Link to={to} className={`${btn('soft')} w-full after:absolute after:inset-0 after:rounded-3xl group-hover:border-accent group-hover:bg-accent group-hover:text-on-accent`}>
        {action}<ArrowUpRight size={18} aria-hidden />
      </Link>
    </m.article>
  )
}

export default function Home() {
  useTitle('Personal Universe')
  const now = useToday()
  const { name, lastBackup } = prefsStore.use()
  const life = lifeStore.use()
  const money = moneyStore.use()
  const wonder = wonderStore.use()
  useEffect(() => void syncRecurring(), [now])

  const t = todaySummary(life, now)
  const month = summarize(money.txs, periodRange('month', now))
  const budget = budgetStatus(monthKey(now), money.txs, money.budgets)
  const daily = articleOfDay(now)
  const read = Object.keys(wonder.read).length
  const next = life.tasks.filter((x) => x.status !== 'done').sort(sortTasks).slice(0, 3)
  const monthName = `tháng ${Number(now.slice(5, 7))}`

  const hasLife = life.tasks.length + life.habits.length + life.goals.length + life.notes.length + life.events.length > 0
  const hasData = hasLife || money.txs.length > 0 || read > 0
  const backupAge = lastBackup ? diffDays(toDateStr(new Date(lastBackup)), now) : null

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <header className="flex items-center justify-between py-4">
        <span className="flex items-center gap-2.5 font-display text-lg font-semibold"><Brand />Personal Universe</span>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Link to="/settings" className={btn('ghost')}><Settings size={18} aria-hidden /><span className="max-sm:sr-only">Cài đặt</span></Link>
        </div>
      </header>

      <main id="main">
        <section className="grid grid-cols-1 items-center gap-x-10 gap-y-4 pt-4 pb-10 lg:grid-cols-[1.02fr_1fr] lg:pt-2 lg:pb-12">
          <div>
            <p className="text-lg text-ink-2">{fmtLong(now)}</p>
            <h1 className="mt-2 text-[2.6rem] leading-[1.05] font-semibold sm:text-6xl">{greeting(new Date().getHours())}{name ? `, ${name}` : ''}.</h1>
            <p className="mt-5 max-w-[46ch] text-lg text-ink-2">
              {hasData ? (
                <>
                  {t.total === 0 ? 'Hôm nay chưa có việc nào trong lịch. ' : t.remaining === 0 ? `Bạn đã xong cả ${t.total} việc của hôm nay. ` : `Hôm nay còn ${t.remaining} trên ${t.total} việc. `}
                  {month.count > 0 && <>Bạn đã chi <strong className="num font-semibold text-ink">{vnd(month.expense)}</strong> trong {monthName}. </>}
                  {read > 0 ? `Đã khám phá ${read} trên ${ARTICLES.length} điều.` : ''}
                </>
              ) : 'Your life, your money, your curiosity. Ba hành tinh nhỏ, một nơi để bắt đầu ngày mới.'}
            </p>
            {!hasData && (
              <div className="mt-7 flex flex-wrap gap-2">
                <Link to="/life/tasks" className={btn()}>Thêm việc đầu tiên</Link>
                <Link to="/wonder" className={btn('soft')}>Đọc điều hôm nay</Link>
              </div>
            )}
          </div>
          <Orrery items={[
            { app: 'life', to: '/life', ratio: t.ratio, caption: t.total ? `${t.done}/${t.total} việc hôm nay` : 'chưa có việc' },
            { app: 'money', to: '/money', ratio: budget.ratio ?? 0, caption: budget.ratio === null ? 'chưa đặt ngân sách' : `${pct(budget.ratio)} ngân sách` },
            { app: 'wonder', to: '/wonder', ratio: read / ARTICLES.length, caption: `${read}/${ARTICLES.length} bài đã đọc` },
          ]} />
        </section>

        <section aria-label="Các ứng dụng" className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <AppCard app="life" to="/life" lead="Việc, thói quen, mục tiêu" action="Mở Life OS" index={0}>
            {next.length ? (
              <ul className="space-y-2.5">
                {next.map((x) => (
                  <li key={x.id} className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate font-medium">{x.title}</span>
                    {x.due && <span className={`shrink-0 text-sm ${x.due < now ? 'text-bad' : 'text-ink-3'}`}>{fmtRelative(x.due, now)}</span>}
                  </li>
                ))}
              </ul>
            ) : <p className="text-ink-2">{hasLife ? 'Không còn nhiệm vụ nào đang mở.' : 'Ghi lại việc cần làm, xây thói quen và chia mục tiêu thành từng bước nhỏ.'}</p>}
          </AppCard>
          <AppCard app="money" to="/money" lead="Tiền của bạn đi đâu" action="Mở Money Mirror" index={1}>
            {money.txs.length ? (
              <>
                <p className="num font-display text-3xl font-semibold">{vnd(month.expense)}</p>
                <p className="text-sm text-ink-3">đã chi trong {monthName}</p>
                {budget.ratio !== null && <><Bar className="mt-4" ratio={budget.ratio} label="Ngân sách đã dùng" tone={{ ok: 'accent', near: 'warn', over: 'bad' }[budget.level] as 'accent' | 'warn' | 'bad'} /><p className="num mt-2 text-sm text-ink-2">{budget.left >= 0 ? `Còn ${vnd(budget.left)} trong ngân sách` : `Vượt ngân sách ${vnd(-budget.left)}`}</p></>}
              </>
            ) : <p className="text-ink-2">Ghi thu chi, đặt ngân sách và xem báo cáo. Mọi con số chỉ nằm trên máy bạn.</p>}
          </AppCard>
          <AppCard app="wonder" to="/wonder" lead={`${ARTICLES.length} điều đáng biết, có nguồn`} action="Mở WonderLab" index={2}>
            <p className="text-sm text-ink-3">Hôm nay: {TOPICS[daily.topic]}, {minutes(daily)} phút</p>
            <p className="mt-1 font-display text-lg leading-snug font-medium">{daily.hook}</p>
          </AppCard>
        </section>

        <section className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-4 rounded-3xl bg-sunken p-5 sm:p-6">
          <DatabaseBackup className="shrink-0 text-accent" aria-hidden />
          <div className="min-w-56 flex-1">
            <h2 className="text-lg font-semibold">Dữ liệu chỉ nằm trong trình duyệt này</h2>
            <p className="mt-0.5 max-w-[70ch] text-ink-2">
              Không có máy chủ, không tự đồng bộ. Xóa dữ liệu trình duyệt là mất nếu chưa sao lưu.{' '}
              {backupAge === null ? (hasData ? 'Bạn chưa sao lưu lần nào.' : '') : backupAge === 0 ? 'Lần sao lưu gần nhất: hôm nay.' : `Lần sao lưu gần nhất: ${backupAge} ngày trước.`}
            </p>
          </div>
          <Link to="/settings#sao-luu" className={btn('soft')}>Sao lưu và khôi phục</Link>
        </section>
      </main>
    </div>
  )
}

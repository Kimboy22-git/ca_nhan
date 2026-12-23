import { CalendarDays, Flame, Pencil, Pin, PinOff, Plus, Repeat2, Search, StickyNote, Sun, Target } from 'lucide-react'
import * as m from 'motion/react-m'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { addDays, diffDays, fmtDate, fmtDayMonth, fmtLong, startOfWeek, WEEKDAYS_SHORT } from '../lib/date.ts'
import { useTitle, useToday } from '../lib/hooks.ts'
import { cx, matches } from '../lib/util.ts'
import { useFeedback } from '../ui/feedback-context.ts'
import { Bar, btn, Button, Card, CardTitle, CheckButton, Chip, Empty, IconButton, PageHeader, Ring, Stepper } from '../ui/kit.tsx'
import { pinNote, setManual, tickHabit, tickStep } from './actions.ts'
import { useLifeForm } from './forms-context.ts'
import { bestStreak, goalProgress, isScheduled, lifeStore, sortTasks, streak, todaySummary, weekRate, type Goal, type Habit } from './model.ts'
import { EventRow, MonthCalendar, sortEvents, TaskRow } from './parts.tsx'

export function Overview() {
  useTitle('Life OS')
  const d = lifeStore.use()
  const now = useToday()
  const open = useLifeForm()
  const t = todaySummary(d, now)
  const soon = d.tasks.filter((x) => x.status !== 'done' && x.due && x.due > now && x.due <= addDays(now, 7)).sort(sortTasks)
  const events = sortEvents(d.events.filter((e) => e.date >= now)).slice(0, 4)
  const goals = d.goals.filter((g) => goalProgress(g) < 100).slice(0, 4)
  const todayTasks = [...t.open, ...t.finished].sort(sortTasks)

  return (
    <>
      <PageHeader title={fmtLong(now)} lead={t.total === 0 ? 'Chưa có việc nào được xếp cho hôm nay.' : t.remaining === 0 ? 'Xong hết việc hôm nay. Phần còn lại của ngày là của bạn.' : `Còn ${t.remaining} trên ${t.total} việc hôm nay.`} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card>
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold">Việc hôm nay</h2>
              {t.total > 0 && <Ring ratio={t.ratio} size={60} label={`Hoàn thành ${t.done} trên ${t.total}`}>{t.done}/{t.total}</Ring>}
            </div>
            {todayTasks.length ? <ul className="mt-2 divide-y divide-line">{todayTasks.map((x) => <TaskRow key={x.id} task={x} compact />)}</ul>
              : <Empty icon={Sun} title="Không có nhiệm vụ đến hạn hôm nay" action={<Button icon={Plus} onClick={() => open({ kind: 'task', due: now })}>Thêm việc hôm nay</Button>}>Chọn một việc nhỏ mà bạn sẽ vui khi làm xong.</Empty>}
          </Card>
          <Card>
            <CardTitle action={<Link to="/life/tasks" className={btn('ghost', 'sm')}>Tất cả</Link>}>Sắp đến hạn</CardTitle>
            {soon.length ? <ul className="-mt-2 divide-y divide-line">{soon.slice(0, 5).map((x) => <TaskRow key={x.id} task={x} compact />)}</ul> : <p className="text-ink-3">Không có gì đến hạn trong 7 ngày tới.</p>}
          </Card>
        </div>
        <div className="space-y-4">
          <Card>
            <CardTitle action={<Link to="/life/habits" className={btn('ghost', 'sm')}>Xem tuần</Link>}>Thói quen</CardTitle>
            {t.habits.length ? (
              <ul className="space-y-3">
                {t.habits.map((h) => {
                  const on = h.log.includes(now)
                  const s = streak(h, now)
                  return (
                    <li key={h.id} className="flex items-center gap-3">
                      <CheckButton round checked={on} label={`Hôm nay: ${h.name}`} onChange={() => tickHabit(h.id, now)} />
                      <span className={cx('min-w-0 flex-1 truncate font-medium', on && 'text-ink-3')}>{h.name}</span>
                      {s > 0 && <Chip tone="warn"><Flame size={13} aria-hidden />{s}</Chip>}
                    </li>
                  )
                })}
              </ul>
            ) : <div className="text-ink-2"><p>{d.habits.length ? 'Hôm nay không có thói quen nào trong lịch.' : 'Bắt đầu bằng một thói quen thật nhỏ.'}</p>{!d.habits.length && <Button size="sm" variant="soft" className="mt-3" onClick={() => open({ kind: 'habit' })}>Thêm thói quen</Button>}</div>}
          </Card>
          <Card>
            <CardTitle action={<Link to="/life/goals" className={btn('ghost', 'sm')}>Chi tiết</Link>}>Mục tiêu</CardTitle>
            {goals.length ? <ul className="space-y-4">{goals.map((g) => <li key={g.id}><div className="mb-1.5 flex justify-between gap-3"><span className="truncate font-medium">{g.title}</span><span className="num text-sm text-ink-3">{goalProgress(g)}%</span></div><Bar ratio={goalProgress(g) / 100} label={`Tiến độ: ${g.title}`} /></li>)}</ul>
              : <div className="text-ink-2"><p>{d.goals.length ? 'Bạn đã hoàn thành mọi mục tiêu đang có.' : 'Đặt một điều bạn muốn đạt được trong vài tháng tới.'}</p><Button size="sm" variant="soft" className="mt-3" onClick={() => open({ kind: 'goal' })}>Thêm mục tiêu</Button></div>}
          </Card>
          <Card>
            <CardTitle action={<Link to="/life/calendar" className={btn('ghost', 'sm')}>Mở lịch</Link>}>Sự kiện sắp tới</CardTitle>
            {events.length ? <ul className="-mx-2">{events.map((e) => <EventRow key={e.id} event={e} showDate />)}</ul> : <div className="text-ink-2"><p>Lịch đang trống.</p><Button size="sm" variant="soft" className="mt-3" onClick={() => open({ kind: 'event' })}>Thêm sự kiện</Button></div>}
          </Card>
        </div>
      </div>
    </>
  )
}

/* ---------------- Thói quen ---------------- */
export function Habits() {
  useTitle('Thói quen: Life OS')
  const { habits } = lifeStore.use()
  const now = useToday()
  const open = useLifeForm()
  const [week, setWeek] = useState(startOfWeek(now))
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i))
  const rates = habits.map((h) => weekRate(h, week, now))
  const due = rates.reduce((s, r) => s + r.due, 0)
  const done = rates.reduce((s, r) => s + r.done, 0)
  return (
    <>
      <PageHeader title="Thói quen" lead={habits.length ? 'Đánh dấu ngày đã làm. Chuỗi chỉ tính những ngày có trong lịch, nên ngày nghỉ không làm đứt chuỗi.' : undefined} actions={<Button icon={Plus} onClick={() => open({ kind: 'habit' })}>Thêm thói quen</Button>} />
      {!habits.length ? <Card><Empty icon={Repeat2} title="Chưa có thói quen nào" action={<Button icon={Plus} onClick={() => open({ kind: 'habit' })}>Thêm thói quen</Button>}>Chọn một việc nhỏ đến mức khó từ chối, như uống một cốc nước khi thức dậy.</Empty></Card> : (
        <>
          <Card className="mb-4 flex flex-wrap items-center justify-between gap-4">
            <Stepper label={`${fmtDayMonth(days[0]!)} đến ${fmtDayMonth(days[6]!)}`} prevLabel="Tuần trước" nextLabel="Tuần sau" onPrev={() => setWeek(addDays(week, -7))} onNext={() => { if (week < startOfWeek(now)) setWeek(addDays(week, 7)) }} />
            <div className="flex items-center gap-3">
              <div className="text-right"><p className="text-sm text-ink-3">Hoàn thành trong tuần</p><p className="num font-medium">{due ? `${done} trên ${due} lần` : 'Chưa có lịch'}</p></div>
              <Ring ratio={due ? done / due : 0} label="Tỷ lệ hoàn thành tuần">{due ? `${Math.round((done / due) * 100)}%` : '–'}</Ring>
            </div>
          </Card>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">{habits.map((h, i) => <HabitCard key={h.id} habit={h} days={days} now={now} rate={rates[i]!.ratio} />)}</div>
        </>
      )}
    </>
  )
}
function HabitCard({ habit: h, days, now, rate }: { habit: Habit; days: string[]; now: string; rate: number | null }) {
  const open = useLifeForm()
  const s = streak(h, now)
  const start = addDays(startOfWeek(now), -11 * 7)
  return (
    <Card>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold">{h.name}</h2>
          <p className="mt-0.5 flex flex-wrap gap-x-4 text-sm text-ink-3">
            <span className={cx('inline-flex items-center gap-1', s > 0 && 'font-medium text-warn')}><Flame size={15} aria-hidden />{s} lần liên tiếp</span>
            <span>Dài nhất: {bestStreak(h, now)}</span><span>Tuần này: {rate === null ? '–' : `${Math.round(rate * 100)}%`}</span>
          </p>
        </div>
        <IconButton label={`Sửa: ${h.name}`} icon={Pencil} size={16} onClick={() => open({ kind: 'habit', item: h })} />
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1.5">
        {days.map((d, i) => {
          const on = h.log.includes(d)
          const plan = isScheduled(h, d)
          return (
            <button key={d} type="button" disabled={d > now} aria-pressed={on} aria-label={`${h.name}, ${fmtLong(d)}`} onClick={() => tickHabit(h.id, d)}
              className={cx('flex min-h-14 flex-col items-center justify-center rounded-xl text-sm transition active:scale-95 disabled:opacity-40', on ? 'pop bg-accent font-semibold text-on-accent' : plan ? 'bg-sunken text-ink-2 hover:bg-accent-soft' : 'border border-dashed border-line text-ink-3', d === now && 'ring-2 ring-accent ring-offset-2 ring-offset-surface')}>
              <span className="text-xs">{WEEKDAYS_SHORT[i]}</span><span className="num">{Number(d.slice(8))}</span>
            </button>
          )
        })}
      </div>
      <div className="mt-4" role="img" aria-label={`${h.log.filter((d) => d >= start).length} lần hoàn thành trong 12 tuần qua`}>
        <div className="grid grid-flow-col grid-rows-7 gap-[3px]" style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' }}>
          {Array.from({ length: 84 }, (_, i) => { const d = addDays(start, i); return <span key={d} title={fmtDate(d)} className={cx('h-2.5 rounded-[3px]', d > now ? 'bg-transparent' : h.log.includes(d) ? 'bg-accent' : 'bg-sunken dark:bg-line/60')} /> })}
        </div>
        <p className="mt-1.5 text-xs text-ink-3">12 tuần qua</p>
      </div>
    </Card>
  )
}

/* ---------------- Mục tiêu ---------------- */
export function Goals() {
  useTitle('Mục tiêu: Life OS')
  const { goals } = lifeStore.use()
  const open = useLifeForm()
  const sorted = [...goals].sort((a, b) => Number(goalProgress(a) === 100) - Number(goalProgress(b) === 100) || (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999'))
  return (
    <>
      <PageHeader title="Mục tiêu" actions={<Button icon={Plus} onClick={() => open({ kind: 'goal' })}>Thêm mục tiêu</Button>} />
      {goals.length ? <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">{sorted.map((g) => <GoalCard key={g.id} goal={g} />)}</div>
        : <Card><Empty icon={Target} title="Chưa có mục tiêu nào" action={<Button icon={Plus} onClick={() => open({ kind: 'goal' })}>Thêm mục tiêu</Button>}>Viết ra điều bạn muốn đạt được, rồi chia thành các bước nhỏ. Tiến độ sẽ tự tính theo số bước đã xong.</Empty></Card>}
    </>
  )
}
function GoalCard({ goal: g }: { goal: Goal }) {
  const open = useLifeForm()
  const now = useToday()
  const { toast } = useFeedback()
  const p = goalProgress(g)
  const left = g.deadline ? diffDays(now, g.deadline) : null
  return (
    <Card>
      <div className="flex items-start gap-4">
        <Ring ratio={p / 100} label={`Tiến độ ${p}%`}>{p}%</Ring>
        <div className="min-w-0 flex-1 pt-1">
          <h2 className="text-lg font-semibold">{g.title}</h2>
          {left !== null && <p className={cx('text-sm', p < 100 && left < 0 ? 'text-bad' : 'text-ink-3')}>{p === 100 ? 'Đã hoàn thành' : left < 0 ? `Quá hạn ${-left} ngày` : left === 0 ? 'Hạn là hôm nay' : `Còn ${left} ngày, đến ${fmtDate(g.deadline!)}`}</p>}
        </div>
        <IconButton label={`Sửa: ${g.title}`} icon={Pencil} size={16} onClick={() => open({ kind: 'goal', item: g })} />
      </div>
      {g.why && <p className="mt-3 whitespace-pre-line text-ink-2">{g.why}</p>}
      {g.steps.length ? (
        <ul className="mt-4 space-y-2.5 border-t border-line pt-4">
          {g.steps.map((s) => (
            <li key={s.id} className="flex items-start gap-3">
              <CheckButton checked={s.done} label={s.title} onChange={() => { if (!s.done && g.steps.every((x) => x.done || x.id === s.id)) toast(`Hoàn thành mục tiêu: ${g.title}`); tickStep(g.id, s.id) }} />
              <span className={cx(s.done && 'text-ink-3 line-through')}>{s.title}</span>
            </li>
          ))}
        </ul>
      ) : (
        <label className="mt-4 block border-t border-line pt-4 text-sm text-ink-2">Tự cập nhật tiến độ
          <input type="range" min={0} max={100} step={5} value={g.manual} onChange={(e) => setManual(g.id, Number(e.target.value))} className="mt-2 block w-full accent-[var(--accent)]" aria-valuetext={`${g.manual}%`} />
        </label>
      )}
    </Card>
  )
}

/* ---------------- Lịch ---------------- */
export function Calendar() {
  useTitle('Lịch: Life OS')
  const { events, tasks } = lifeStore.use()
  const now = useToday()
  const open = useLifeForm()
  const next = sortEvents(events.filter((e) => e.date >= now)).slice(0, 6)
  return (
    <>
      <PageHeader title="Lịch" lead="Sự kiện và nhiệm vụ có ngày hạn trong cùng một nơi." actions={<Button icon={Plus} onClick={() => open({ kind: 'event' })}>Thêm sự kiện</Button>} />
      <MonthCalendar tasks={tasks} events={events} />
      <Card className="mt-4">
        <CardTitle>Sắp diễn ra</CardTitle>
        {next.length ? <ul className="-mx-2 grid grid-cols-1 gap-1 md:grid-cols-2">{next.map((e) => <EventRow key={e.id} event={e} showDate />)}</ul> : <p className="flex items-center gap-2 text-ink-3"><CalendarDays size={18} aria-hidden />Chưa có sự kiện nào phía trước.</p>}
      </Card>
    </>
  )
}

/* ---------------- Ghi chú ---------------- */
export function Notes() {
  useTitle('Ghi chú: Life OS')
  const { notes } = lifeStore.use()
  const open = useLifeForm()
  const [q, setQ] = useState('')
  const list = notes.filter((n) => !q || matches(q, n.title, n.body)).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt))
  return (
    <>
      <PageHeader title="Ghi chú" actions={<Button icon={Plus} onClick={() => open({ kind: 'note' })}>Thêm ghi chú</Button>} />
      {!notes.length ? <Card><Empty icon={StickyNote} title="Chưa có ghi chú nào" action={<Button icon={Plus} onClick={() => open({ kind: 'note' })}>Thêm ghi chú</Button>}>Ý tưởng, danh sách mua sắm, câu nói hay. Viết xuống trước khi quên.</Empty></Card> : (
        <>
          <label className="relative mb-4 block max-w-md"><span className="sr-only">Tìm ghi chú</span><Search size={17} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3" aria-hidden /><input type="search" className="control pl-10" placeholder="Tìm trong tiêu đề và nội dung" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          {list.length ? (
            <ul className="gap-4 sm:columns-2 xl:columns-3">
              {list.map((n) => (
                <m.li key={n.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative mb-4 break-inside-avoid rounded-[20px] border border-line bg-surface shadow-card transition-colors hover:border-accent">
                  <button type="button" onClick={() => open({ kind: 'note', item: n })} className="block w-full rounded-[20px] p-5 text-left">
                    {n.title && <span className="mb-1.5 block pr-9 font-display text-lg leading-snug font-semibold">{n.title}</span>}
                    <span className={cx('line-clamp-[12] whitespace-pre-line text-ink-2', !n.title && 'pr-8')}>{n.body}</span>
                    <span className="mt-3 block text-sm text-ink-3">{new Date(n.updatedAt).toLocaleDateString('vi-VN')}</span>
                  </button>
                  <IconButton label={n.pinned ? 'Bỏ ghim' : 'Ghim lên đầu'} icon={n.pinned ? PinOff : Pin} size={16} aria-pressed={n.pinned} className={cx('absolute top-2.5 right-2.5', n.pinned && 'text-accent')} onClick={() => pinNote(n.id)} />
                </m.li>
              ))}
            </ul>
          ) : <Card><Empty icon={Search} title="Không tìm thấy ghi chú" action={<Button variant="soft" onClick={() => setQ('')}>Xóa tìm kiếm</Button>}>Không có ghi chú nào chứa “{q}”.</Empty></Card>}
        </>
      )}
    </>
  )
}

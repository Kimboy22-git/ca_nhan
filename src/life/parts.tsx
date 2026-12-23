import { CalendarDays, Clock, Flag, MapPin, Pencil } from 'lucide-react'
import * as m from 'motion/react-m'
import { useState } from 'react'
import { addMonths, fmtDate, fmtLong, fmtMonth, fmtRelative, monthGrid, monthKey, WEEKDAYS_LONG, WEEKDAYS_SHORT } from '../lib/date.ts'
import { useToday } from '../lib/hooks.ts'
import { cx } from '../lib/util.ts'
import { Button, Card, CheckButton, Chip, IconButton, Stepper } from '../ui/kit.tsx'
import { moveTask } from './actions.ts'
import { useLifeForm } from './forms-context.ts'
import { PRIORITY, sortTasks, type LifeEvent, type Task } from './model.ts'

export function TaskRow({ task: t, compact }: { task: Task; compact?: boolean }) {
  const open = useLifeForm()
  const now = useToday()
  const done = t.status === 'done'
  const late = !done && t.due !== null && t.due < now
  return (
    <m.li layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-start gap-3 py-3">
      <CheckButton checked={done} label={`Hoàn thành: ${t.title}`} onChange={() => moveTask(t.id, done ? 'todo' : 'done')} />
      <div className="min-w-0 flex-1">
        <p className={cx('font-medium transition-colors', done && 'text-ink-3 line-through')}>{t.title}</p>
        {(t.due || t.priority !== 'medium' || t.tags.length > 0 || t.status === 'doing') && (
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {t.due && <Chip tone={late ? 'bad' : t.due === now && !done ? 'accent' : 'plain'}><CalendarDays size={13} aria-hidden />{done ? fmtDate(t.due) : fmtRelative(t.due, now)}</Chip>}
            {t.priority !== 'medium' && !done && <Chip tone={t.priority === 'high' ? 'warn' : 'plain'}><Flag size={13} aria-hidden />{PRIORITY[t.priority]}</Chip>}
            {t.status === 'doing' && <Chip tone="accent">Đang làm</Chip>}
            {!compact && t.tags.map((x) => <Chip key={x}>#{x}</Chip>)}
          </div>
        )}
        {!compact && t.note && <p className="mt-1 line-clamp-2 text-sm whitespace-pre-line text-ink-3">{t.note}</p>}
      </div>
      <IconButton label={`Sửa: ${t.title}`} icon={Pencil} size={16} className="-my-2" onClick={() => open({ kind: 'task', item: t })} />
    </m.li>
  )
}

export function EventRow({ event: e, showDate }: { event: LifeEvent; showDate?: boolean }) {
  const open = useLifeForm()
  const now = useToday()
  return (
    <li>
      <button type="button" onClick={() => open({ kind: 'event', item: e })} className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-sunken">
        <span className="grid w-14 shrink-0 place-items-center rounded-xl bg-accent-soft py-1.5 leading-tight text-accent">
          <span className="font-display text-xl font-semibold">{Number(e.date.slice(8))}</span><span className="text-xs">Th {Number(e.date.slice(5, 7))}</span>
        </span>
        <span className="min-w-0">
          <span className="block truncate font-medium">{e.title}</span>
          <span className="flex flex-wrap gap-x-3 text-sm text-ink-3">
            {showDate && <span>{fmtRelative(e.date, now)}</span>}
            <span className="inline-flex items-center gap-1"><Clock size={13} aria-hidden />{e.start ? `${e.start}${e.end ? ` đến ${e.end}` : ''}` : 'Cả ngày'}</span>
            {e.place && <span className="inline-flex min-w-0 items-center gap-1"><MapPin size={13} aria-hidden />{e.place}</span>}
          </span>
        </span>
      </button>
    </li>
  )
}
const byTime = (a: LifeEvent, b: LifeEvent) => a.date.localeCompare(b.date) || (a.start ?? '').localeCompare(b.start ?? '')
export const sortEvents = (l: LifeEvent[]) => [...l].sort(byTime)

export function MonthCalendar({ tasks, events, eventsEnabled = true }: { tasks: Task[]; events: LifeEvent[]; eventsEnabled?: boolean }) {
  const now = useToday()
  const open = useLifeForm()
  const [ym, setYm] = useState(monthKey(now))
  const [day, setDay] = useState(now)
  const go = (n: number) => {
    const d = addMonths(`${ym}-01`, n)
    setYm(monthKey(d))
    setDay(monthKey(d) === monthKey(now) ? now : d)
  }
  const dayTasks = tasks.filter((t) => t.due === day).sort(sortTasks)
  const dayEvents = sortEvents(events.filter((e) => e.date === day))
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <Card className="p-3 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <Stepper label={fmtMonth(ym)} prevLabel="Tháng trước" nextLabel="Tháng sau" onPrev={() => go(-1)} onNext={() => go(1)} />
          <Button size="sm" variant="ghost" onClick={() => { setYm(monthKey(now)); setDay(now) }}>Hôm nay</Button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-ink-3">{WEEKDAYS_SHORT.map((d, i) => <span key={d} title={WEEKDAYS_LONG[i]}>{d}</span>)}</div>
        <div className="mt-1.5 grid grid-cols-7 gap-1">
          {monthGrid(ym).map((d) => {
            const ts = tasks.filter((t) => t.due === d)
            const es = events.filter((e) => e.date === d)
            const items = [...es.map((e) => ({ id: e.id, title: e.title, ev: true, done: false })), ...ts.map((t) => ({ id: t.id, title: t.title, ev: false, done: t.status === 'done' }))]
            const out = monthKey(d) !== ym
            return (
              <button key={d} type="button" aria-pressed={d === day} aria-label={`${fmtLong(d)}, ${items.length ? `${items.length} mục` : 'trống'}`} onClick={() => { setDay(d); if (out) setYm(monthKey(d)) }}
                className={cx('flex min-h-12 min-w-0 flex-col items-stretch gap-1 rounded-xl border p-1 text-left transition sm:min-h-20 sm:p-1.5', d === day ? 'border-accent bg-accent-soft' : 'border-transparent hover:bg-sunken', out && 'opacity-45')}>
                <span className={cx('num grid size-6 place-items-center self-center rounded-full text-sm sm:self-start', d === now && 'bg-accent font-semibold text-on-accent')}>{Number(d.slice(8))}</span>
                <span className="flex justify-center gap-0.5 sm:hidden">{items.slice(0, 3).map((x) => <i key={x.id} className={cx('size-1.5 rounded-full', x.ev ? 'bg-accent-2' : 'bg-accent', x.done && 'opacity-40')} />)}</span>
                <span className="hidden space-y-0.5 sm:block">
                  {items.slice(0, 2).map((x) => <span key={x.id} className={cx('block truncate rounded px-1 text-[11px] leading-[1.45]', x.ev ? 'bg-accent-2 text-on-accent' : 'bg-sunken text-ink-2', x.done && 'line-through opacity-60')}>{x.title}</span>)}
                  {items.length > 2 && <span className="block px-1 text-[11px] text-ink-3">+{items.length - 2}</span>}
                </span>
              </button>
            )
          })}
        </div>
      </Card>
      <Card>
        <h2 className="mb-3 text-lg font-semibold">{fmtLong(day)}</h2>
        {dayEvents.length + dayTasks.length === 0 && <p className="text-ink-3">Ngày này còn trống.</p>}
        {dayEvents.length > 0 && <ul className="-mx-2">{dayEvents.map((e) => <EventRow key={e.id} event={e} />)}</ul>}
        {dayTasks.length > 0 && <ul className="divide-y divide-line">{dayTasks.map((t) => <TaskRow key={t.id} task={t} compact />)}</ul>}
        <div className="mt-4 flex flex-wrap gap-2">
          {eventsEnabled && <Button size="sm" variant="soft" onClick={() => open({ kind: 'event', date: day })}>Thêm sự kiện</Button>}
          <Button size="sm" variant="soft" onClick={() => open({ kind: 'task', due: day })}>Thêm nhiệm vụ</Button>
        </div>
      </Card>
    </div>
  )
}

import { CalendarDays, Columns3, List, ListChecks, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { addDays, fmtRelative } from '../lib/date.ts'
import { useTitle, useToday } from '../lib/hooks.ts'
import { cx, matches } from '../lib/util.ts'
import { Button, Card, Chip, Empty, PageHeader, Segmented } from '../ui/kit.tsx'
import { moveTask } from './actions.ts'
import { useLifeForm } from './forms-context.ts'
import { lifeStore, PRIORITY, sortTasks, STATUS, type Priority, type Task, type TaskStatus } from './model.ts'
import { MonthCalendar, TaskRow } from './parts.tsx'

type View = 'list' | 'board' | 'calendar'
type When = 'any' | 'late' | 'today' | 'week' | 'none'

export function Tasks() {
  useTitle('Nhiệm vụ: Life OS')
  const { tasks } = lifeStore.use()
  const open = useLifeForm()
  const now = useToday()
  const [view, setView] = useState<View>('list')
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<'open' | TaskStatus | 'all'>('open')
  const [priority, setPriority] = useState<Priority | 'all'>('all')
  const [when, setWhen] = useState<When>('any')
  const [tag, setTag] = useState('')
  const tags = [...new Set(tasks.flatMap((t) => t.tags))].sort((a, b) => a.localeCompare(b, 'vi'))
  const activeTag = tags.includes(tag) ? tag : ''

  const base = tasks.filter((t) =>
    (!q || matches(q, t.title, t.note, t.tags.join(' '))) &&
    (priority === 'all' || t.priority === priority) &&
    (!activeTag || t.tags.includes(activeTag)) &&
    (view === 'calendar' || when === 'any' || (when === 'none' ? !t.due : !!t.due && (when === 'late' ? t.due < now && t.status !== 'done' : when === 'today' ? t.due === now : t.due >= now && t.due <= addDays(now, 6)))))
  const list = base.filter((t) => status === 'all' || (status === 'open' ? t.status !== 'done' : t.status === status)).sort(sortTasks)
  const filtered = !!q || priority !== 'all' || when !== 'any' || !!activeTag || status !== 'open'
  const clear = () => { setQ(''); setPriority('all'); setWhen('any'); setTag(''); setStatus('open') }

  return (
    <>
      <PageHeader title="Nhiệm vụ" lead={tasks.length ? `${tasks.filter((t) => t.status !== 'done').length} việc đang mở, ${tasks.filter((t) => t.status === 'done').length} việc đã xong.` : undefined}
        actions={<Segmented label="Kiểu xem" value={view} onChange={setView} options={[{ value: 'list', label: 'Danh sách', icon: List }, { value: 'board', label: 'Bảng', icon: Columns3 }, { value: 'calendar', label: 'Lịch', icon: CalendarDays }]} />} />
      {tasks.length === 0 ? (
        <Card><Empty icon={ListChecks} title="Chưa có nhiệm vụ nào" action={<Button icon={Plus} onClick={() => open({ kind: 'task' })}>Thêm nhiệm vụ</Button>}>Chỉ cần gõ tên việc là đủ. Ngày hạn và nhãn có thể thêm sau.</Empty></Card>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(0,1fr))]">
            <label className="relative col-span-2 md:col-span-1"><span className="sr-only">Tìm nhiệm vụ</span><Search size={17} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3" aria-hidden /><input type="search" className="control pl-10" placeholder="Tìm nhiệm vụ" value={q} onChange={(e) => setQ(e.target.value)} /></label>
            <select aria-label="Lọc theo trạng thái" className="control" value={view === 'list' ? status : 'all'} disabled={view !== 'list'} onChange={(e) => setStatus(e.target.value as typeof status)}>
              <option value="open">Chưa xong</option>{Object.entries(STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}<option value="all">Mọi trạng thái</option>
            </select>
            <select aria-label="Lọc theo ưu tiên" className="control" value={priority} onChange={(e) => setPriority(e.target.value as typeof priority)}><option value="all">Mọi ưu tiên</option>{Object.entries(PRIORITY).map(([v, l]) => <option key={v} value={v}>Ưu tiên {l.toLowerCase()}</option>)}</select>
            <select aria-label="Lọc theo ngày" className="control" value={view === 'calendar' ? 'any' : when} disabled={view === 'calendar'} onChange={(e) => setWhen(e.target.value as When)}><option value="any">Mọi ngày</option><option value="late">Quá hạn</option><option value="today">Hôm nay</option><option value="week">7 ngày tới</option><option value="none">Không có hạn</option></select>
            <select aria-label="Lọc theo nhãn" className="control" value={activeTag} disabled={!tags.length} onChange={(e) => setTag(e.target.value)}><option value="">Mọi nhãn</option>{tags.map((t) => <option key={t}>{t}</option>)}</select>
          </div>
          {view === 'list' && (
            <Card className="py-2">
              {list.length ? <ul className="divide-y divide-line">{list.map((t) => <TaskRow key={t.id} task={t} />)}</ul>
                : <Empty icon={ListChecks} title={filtered ? 'Không có việc nào khớp bộ lọc' : 'Bạn đã xong hết việc'} action={filtered ? <Button variant="soft" onClick={clear}>Xóa bộ lọc</Button> : <Button icon={Plus} onClick={() => open({ kind: 'task' })}>Thêm nhiệm vụ</Button>}>{filtered ? 'Thử bớt một điều kiện, hoặc tìm bằng từ ngắn hơn.' : 'Nghỉ một chút, hoặc thêm việc tiếp theo.'}</Empty>}
            </Card>
          )}
          {view === 'board' && <Board tasks={base} />}
          {view === 'calendar' && <MonthCalendar tasks={base} events={[]} eventsEnabled={false} />}
        </>
      )}
    </>
  )
}

function Board({ tasks }: { tasks: Task[] }) {
  const open = useLifeForm()
  const now = useToday()
  const [over, setOver] = useState<TaskStatus | null>(null)
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      {(Object.keys(STATUS) as TaskStatus[]).map((s) => {
        const list = tasks.filter((t) => t.status === s).sort(sortTasks)
        return (
          <section key={s} aria-label={STATUS[s]} className={cx('rounded-[20px] p-3 transition-colors', over === s ? 'bg-accent-soft' : 'bg-sunken')}
            onDragOver={(e) => { e.preventDefault(); setOver(s) }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null) }}
            onDrop={(e) => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData('text/plain'); if (id) moveTask(id, s) }}>
            <h2 className="mb-3 flex justify-between px-1 font-semibold">{STATUS[s]}<span className="num font-sans text-sm font-medium text-ink-3">{list.length}</span></h2>
            <ul className="min-h-16 space-y-2">
              {list.map((t) => (
                <li key={t.id} draggable onDragStart={(e) => { e.dataTransfer.setData('text/plain', t.id); e.dataTransfer.effectAllowed = 'move' }} className="rounded-2xl border border-line bg-surface p-3 shadow-card md:cursor-grab">
                  <button type="button" onClick={() => open({ kind: 'task', item: t })} className={cx('block w-full text-left font-medium hover:text-accent', s === 'done' && 'text-ink-3 line-through')}>{t.title}</button>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {t.due && <Chip tone={s !== 'done' && t.due < now ? 'bad' : 'plain'}>{fmtRelative(t.due, now)}</Chip>}
                    {t.priority === 'high' && <Chip tone="warn">Ưu tiên cao</Chip>}
                    <select aria-label={`Chuyển trạng thái: ${t.title}`} value={s} onChange={(e) => moveTask(t.id, e.target.value as TaskStatus)} className="ml-auto min-h-8 rounded-lg bg-sunken px-2 !text-[13px] font-medium text-ink-2">{Object.entries(STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                  </div>
                </li>
              ))}
              {!list.length && <li className="rounded-2xl border border-dashed border-line px-3 py-5 text-center text-sm text-ink-3">Chưa có việc nào</li>}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

import { Plus, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { addDays, isValidDate, today, WEEKDAYS_LONG, WEEKDAYS_SHORT } from '../lib/date.ts'
import { cx, uid } from '../lib/util.ts'
import { useFeedback } from '../ui/feedback-context.ts'
import { Button, Field, FormActions, IconButton, Segmented, Sheet } from '../ui/kit.tsx'
import { removeItem, save } from './actions.ts'
import type { LifeForm } from './forms-context.ts'
import { ALL_DAYS, lifeStore, PRIORITY, STATUS, type Goal, type Habit, type LifeEvent, type Note, type Priority, type Task, type TaskStatus } from './model.ts'

const LABEL = { task: 'nhiệm vụ', event: 'sự kiện', note: 'ghi chú', habit: 'thói quen', goal: 'mục tiêu' } as const
const LIST = { task: 'tasks', event: 'events', note: 'notes', habit: 'habits', goal: 'goals' } as const
type Kind = LifeForm['kind']
interface P<T> { item?: T; onDone: (msg: string) => void; onCancel: () => void; onDelete?: () => void }
const NEED_NAME = 'Hãy nhập tên để dễ nhận ra sau này.'

export function LifeFormSheet({ form, onClose }: { form: LifeForm & { pick?: boolean }; onClose: () => void }) {
  const [kind, setKind] = useState<Kind>(form.kind)
  const { toast, confirm } = useFeedback()
  const item = form.item
  const done = (msg: string) => { toast(msg); onClose() }
  const onDelete = item && (async () => {
    const name = 'name' in item ? item.name : item.title || 'ghi chú này'
    const extra = form.kind === 'habit' ? ' Toàn bộ lịch sử đánh dấu cũng bị xóa.' : form.kind === 'goal' ? ' Các bước nhỏ bên trong cũng bị xóa.' : ''
    if (await confirm({ title: `Xóa ${LABEL[form.kind]}?`, body: `“${name}” sẽ bị xóa và không thể hoàn tác.${extra}`, action: 'Xóa' })) {
      removeItem(LIST[form.kind], item.id)
      done(`Đã xóa ${LABEL[form.kind]}`)
    }
  })
  const p = { onDone: done, onCancel: onClose, onDelete }
  return (
    <Sheet title={item ? `Sửa ${LABEL[form.kind]}` : form.pick ? 'Thêm mới' : `Thêm ${LABEL[form.kind]}`} onClose={onClose}>
      {form.pick && (
        <div className="mb-4"><Segmented full label="Loại" value={kind} onChange={setKind} options={(Object.keys(LABEL) as Kind[]).map((k) => ({ value: k, label: LABEL[k][0]!.toUpperCase() + LABEL[k].slice(1) }))} /></div>
      )}
      {kind === 'task' && <TaskForm {...p} item={form.kind === 'task' ? form.item : undefined} due={form.kind === 'task' ? form.due : undefined} />}
      {kind === 'event' && <EventForm {...p} item={form.kind === 'event' ? form.item : undefined} date={form.kind === 'event' ? form.date : undefined} />}
      {kind === 'note' && <NoteForm {...p} item={form.kind === 'note' ? form.item : undefined} />}
      {kind === 'habit' && <HabitForm {...p} item={form.kind === 'habit' ? form.item : undefined} />}
      {kind === 'goal' && <GoalForm {...p} item={form.kind === 'goal' ? form.item : undefined} />}
    </Sheet>
  )
}

function TaskForm({ item, due: presetDue, onDone, onCancel, onDelete }: P<Task> & { due?: string }) {
  const [title, setTitle] = useState(item?.title ?? '')
  const [due, setDue] = useState(item?.due ?? presetDue ?? '')
  const [priority, setPriority] = useState<Priority>(item?.priority ?? 'medium')
  const [status, setStatus] = useState<TaskStatus>(item?.status ?? 'todo')
  const [tags, setTags] = useState(item?.tags.join(', ') ?? '')
  const [note, setNote] = useState(item?.note ?? '')
  const [err, setErr] = useState<{ title?: string; due?: string }>({})
  const known = [...new Set(lifeStore.use().tasks.flatMap((t) => t.tags))].sort()
  const now = today()
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const bad = { title: title.trim() ? undefined : NEED_NAME, due: due && !isValidDate(due) ? 'Ngày không hợp lệ.' : undefined }
    setErr(bad)
    if (bad.title || bad.due) return
    save('tasks', {
      id: item?.id ?? uid(), title: title.trim(), note: note.trim(), priority, status, due: due || null,
      tags: [...new Set(tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean))],
      createdAt: item?.createdAt ?? new Date().toISOString(), completedOn: status === 'done' ? (item?.completedOn ?? now) : null,
    })
    onDone(item ? 'Đã lưu nhiệm vụ' : 'Đã thêm nhiệm vụ')
  }
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Việc cần làm" error={err.title}>{(p) => <input {...p} autoFocus className="control" value={title} maxLength={300} onChange={(e) => setTitle(e.target.value)} />}</Field>
      <div>
        <Field label="Ngày đến hạn" error={err.due} hint="Có thể để trống.">{(p) => <input {...p} type="date" className="control" value={due} onChange={(e) => setDue(e.target.value)} />}</Field>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[['Hôm nay', now], ['Ngày mai', addDays(now, 1)], ['Tuần sau', addDays(now, 7)]].map(([l, d]) => <Button key={l} size="sm" variant="soft" aria-pressed={due === d} className={due === d ? 'border-accent text-accent' : ''} onClick={() => setDue(due === d ? '' : d!)}>{l}</Button>)}
        </div>
      </div>
      <div>
        <p className="mb-1.5 text-sm font-medium text-ink-2">Mức ưu tiên</p>
        <Segmented full label="Mức ưu tiên" value={priority} onChange={setPriority} options={(['low', 'medium', 'high'] as const).map((v) => ({ value: v, label: PRIORITY[v] }))} />
      </div>
      <details className="group rounded-2xl border border-line" open={!!(item && (item.note || item.tags.length))}>
        <summary className="px-4 py-3 font-medium text-ink-2">Nhãn, trạng thái, ghi chú</summary>
        <div className="space-y-4 px-4 pb-4">
          <Field label="Nhãn" hint="Cách nhau bằng dấu phẩy, ví dụ: công việc, nhà cửa">{(p) => <><input {...p} className="control" value={tags} onChange={(e) => setTags(e.target.value)} list="known-tags" /><datalist id="known-tags">{known.map((t) => <option key={t} value={t} />)}</datalist></>}</Field>
          <Field label="Trạng thái">{(p) => <select {...p} className="control" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>{Object.entries(STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}</Field>
          <Field label="Ghi chú">{(p) => <textarea {...p} rows={3} className="control" value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
        </div>
      </details>
      <FormActions onCancel={onCancel} onDelete={onDelete} submit={item ? 'Lưu thay đổi' : 'Thêm nhiệm vụ'} />
    </form>
  )
}

function EventForm({ item, date: preset, onDone, onCancel, onDelete }: P<LifeEvent> & { date?: string }) {
  const [title, setTitle] = useState(item?.title ?? '')
  const [date, setDate] = useState(item?.date ?? preset ?? today())
  const [start, setStart] = useState(item?.start ?? '')
  const [end, setEnd] = useState(item?.end ?? '')
  const [place, setPlace] = useState(item?.place ?? '')
  const [err, setErr] = useState<Record<string, string | undefined>>({})
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const bad = {
      title: title.trim() ? undefined : NEED_NAME,
      date: isValidDate(date) ? undefined : 'Hãy chọn ngày diễn ra.',
      end: end && !start ? 'Hãy chọn giờ bắt đầu trước.' : end && end <= start ? 'Giờ kết thúc phải sau giờ bắt đầu.' : undefined,
    }
    setErr(bad)
    if (Object.values(bad).some(Boolean)) return
    save('events', { id: item?.id ?? uid(), title: title.trim(), date, start: start || null, end: end || null, place: place.trim() })
    onDone(item ? 'Đã lưu sự kiện' : 'Đã thêm sự kiện')
  }
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Tên sự kiện" error={err.title}>{(p) => <input {...p} autoFocus className="control" value={title} maxLength={300} onChange={(e) => setTitle(e.target.value)} />}</Field>
      <Field label="Ngày" error={err.date}>{(p) => <input {...p} type="date" className="control" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Bắt đầu" hint="Để trống nếu cả ngày">{(p) => <input {...p} type="time" className="control" value={start} onChange={(e) => setStart(e.target.value)} />}</Field>
        <Field label="Kết thúc" error={err.end}>{(p) => <input {...p} type="time" className="control" value={end} onChange={(e) => setEnd(e.target.value)} />}</Field>
      </div>
      <Field label="Địa điểm">{(p) => <input {...p} className="control" value={place} onChange={(e) => setPlace(e.target.value)} />}</Field>
      <FormActions onCancel={onCancel} onDelete={onDelete} submit={item ? 'Lưu thay đổi' : 'Thêm sự kiện'} />
    </form>
  )
}

function NoteForm({ item, onDone, onCancel, onDelete }: P<Note>) {
  const [title, setTitle] = useState(item?.title ?? '')
  const [body, setBody] = useState(item?.body ?? '')
  const [err, setErr] = useState<string>()
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() && !body.trim()) return setErr('Ghi chú đang trống. Hãy viết vài chữ.')
    save('notes', { id: item?.id ?? uid(), title: title.trim(), body, pinned: item?.pinned ?? false, updatedAt: new Date().toISOString() })
    onDone(item ? 'Đã lưu ghi chú' : 'Đã thêm ghi chú')
  }
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Tiêu đề">{(p) => <input {...p} className="control" value={title} maxLength={300} onChange={(e) => setTitle(e.target.value)} />}</Field>
      <Field label="Nội dung" error={err}>{(p) => <textarea {...p} autoFocus rows={9} className="control" value={body} onChange={(e) => setBody(e.target.value)} />}</Field>
      <FormActions onCancel={onCancel} onDelete={onDelete} submit={item ? 'Lưu thay đổi' : 'Thêm ghi chú'} />
    </form>
  )
}

function HabitForm({ item, onDone, onCancel, onDelete }: P<Habit>) {
  const [name, setName] = useState(item?.name ?? '')
  const [days, setDays] = useState(item?.days ?? ALL_DAYS)
  const [err, setErr] = useState<{ name?: string; days?: string }>({})
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const bad = { name: name.trim() ? undefined : NEED_NAME, days: days.length ? undefined : 'Chọn ít nhất một ngày trong tuần.' }
    setErr(bad)
    if (bad.name || bad.days) return
    save('habits', { id: item?.id ?? uid(), name: name.trim(), days, log: item?.log ?? [], createdOn: item?.createdOn ?? today() })
    onDone(item ? 'Đã lưu thói quen' : 'Đã thêm thói quen')
  }
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Thói quen" error={err.name} hint="Càng nhỏ càng dễ giữ, ví dụ: đọc 5 trang">{(p) => <input {...p} autoFocus className="control" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />}</Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-ink-2">Thực hiện vào</legend>
        <div className="grid grid-cols-7 gap-1.5">
          {ALL_DAYS.map((d) => {
            const on = days.includes(d)
            return <button key={d} type="button" aria-pressed={on} aria-label={WEEKDAYS_LONG[d]} onClick={() => setDays(on ? days.filter((x) => x !== d) : [...days, d].sort())} className={cx('min-h-11 rounded-xl text-sm font-semibold transition', on ? 'bg-accent text-on-accent' : 'bg-sunken text-ink-3')}>{WEEKDAYS_SHORT[d]}</button>
          })}
        </div>
        {err.days && <p role="alert" className="mt-1.5 text-sm text-bad">{err.days}</p>}
        <div className="mt-2 flex gap-1.5"><Button size="sm" variant="soft" onClick={() => setDays(ALL_DAYS)}>Mỗi ngày</Button><Button size="sm" variant="soft" onClick={() => setDays([0, 1, 2, 3, 4])}>Ngày thường</Button></div>
      </fieldset>
      <FormActions onCancel={onCancel} onDelete={onDelete} submit={item ? 'Lưu thay đổi' : 'Thêm thói quen'} />
    </form>
  )
}

function GoalForm({ item, onDone, onCancel, onDelete }: P<Goal>) {
  const [title, setTitle] = useState(item?.title ?? '')
  const [why, setWhy] = useState(item?.why ?? '')
  const [deadline, setDeadline] = useState(item?.deadline ?? '')
  const [steps, setSteps] = useState(item?.steps ?? [])
  const [draft, setDraft] = useState('')
  const [err, setErr] = useState<string>()
  const add = () => {
    if (!draft.trim()) return
    setSteps([...steps, { id: uid(), title: draft.trim(), done: false }])
    setDraft('')
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return setErr(NEED_NAME)
    const all = draft.trim() ? [...steps, { id: uid(), title: draft.trim(), done: false }] : steps
    save('goals', { id: item?.id ?? uid(), title: title.trim(), why: why.trim(), deadline: isValidDate(deadline) ? deadline : null, steps: all.filter((s) => s.title.trim()), manual: item?.manual ?? 0, createdOn: item?.createdOn ?? today() })
    onDone(item ? 'Đã lưu mục tiêu' : 'Đã thêm mục tiêu')
  }
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Mục tiêu" error={err}>{(p) => <input {...p} autoFocus className="control" value={title} maxLength={300} onChange={(e) => setTitle(e.target.value)} />}</Field>
      <Field label="Vì sao điều này quan trọng với bạn?">{(p) => <textarea {...p} rows={2} className="control" value={why} onChange={(e) => setWhy(e.target.value)} />}</Field>
      <Field label="Thời hạn">{(p) => <input {...p} type="date" className="control" value={deadline} onChange={(e) => setDeadline(e.target.value)} />}</Field>
      <div>
        <p className="mb-1.5 text-sm font-medium text-ink-2">Các bước nhỏ</p>
        <ul className="space-y-1.5">
          {steps.map((s, i) => (
            <li key={s.id} className="flex items-center gap-1">
              <input aria-label={`Bước ${i + 1}`} className="control" value={s.title} onChange={(e) => setSteps(steps.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x)))} />
              <IconButton label={`Bỏ bước ${i + 1}`} icon={X} onClick={() => setSteps(steps.filter((x) => x.id !== s.id))} />
            </li>
          ))}
        </ul>
        <div className="mt-1.5 flex items-center gap-1">
          <input aria-label="Bước mới" placeholder="Bước tiếp theo" className="control" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); add() } }} />
          <IconButton label="Thêm bước" icon={Plus} onClick={add} />
        </div>
      </div>
      <FormActions onCancel={onCancel} onDelete={onDelete} submit={item ? 'Lưu thay đổi' : 'Thêm mục tiêu'} />
    </form>
  )
}

import { addDays, isValidDate, isValidTime, startOfWeek, weekday, type DateStr } from '../lib/date.ts'
import { createStore } from '../lib/store.ts'
import { clamp, isId, isObj, parseList, str, type Parsed } from '../lib/util.ts'

export type Priority = 'high' | 'medium' | 'low'
export type TaskStatus = 'todo' | 'doing' | 'done'
export interface Task { id: string; title: string; note: string; status: TaskStatus; priority: Priority; due: DateStr | null; tags: string[]; createdAt: string; completedOn: DateStr | null }
/** days: các thứ cần thực hiện, 0 = Thứ Hai … 6 = Chủ nhật */
export interface Habit { id: string; name: string; days: number[]; log: DateStr[]; createdOn: DateStr }
export interface Step { id: string; title: string; done: boolean }
export interface Goal { id: string; title: string; why: string; deadline: DateStr | null; steps: Step[]; manual: number; createdOn: DateStr }
export interface Note { id: string; title: string; body: string; pinned: boolean; updatedAt: string }
export interface LifeEvent { id: string; title: string; date: DateStr; start: string | null; end: string | null; place: string }
export interface LifeData { tasks: Task[]; habits: Habit[]; goals: Goal[]; notes: Note[]; events: LifeEvent[] }

export const PRIORITY: Record<Priority, string> = { high: 'Cao', medium: 'Vừa', low: 'Thấp' }
export const STATUS: Record<TaskStatus, string> = { todo: 'Cần làm', doing: 'Đang làm', done: 'Đã xong' }
export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]

export const emptyLife = (): LifeData => ({ tasks: [], habits: [], goals: [], notes: [], events: [] })
const iso = (v: unknown) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : new Date().toISOString())

export function parseLife(raw: unknown): Parsed<LifeData> {
  const issues: string[] = []
  if (!isObj(raw)) return { data: emptyLife(), issues: ['sai định dạng'] }
  return {
    issues,
    data: {
      tasks: parseList<Task>(raw.tasks, 'nhiệm vụ', issues, (o) => {
        const title = str(o.title, 300).trim()
        if (!title || (o.due != null && !isValidDate(o.due))) return null
        const status = o.status === 'doing' || o.status === 'done' ? o.status : 'todo'
        return {
          id: o.id as string, title, note: str(o.note), status,
          priority: o.priority === 'high' || o.priority === 'low' ? o.priority : 'medium',
          due: isValidDate(o.due) ? o.due : null,
          tags: Array.isArray(o.tags) ? [...new Set(o.tags.map((t) => str(t, 40).trim()).filter(Boolean))] : [],
          createdAt: iso(o.createdAt),
          completedOn: status === 'done' && isValidDate(o.completedOn) ? o.completedOn : null,
        }
      }),
      habits: parseList<Habit>(raw.habits, 'thói quen', issues, (o) => {
        const name = str(o.name, 120).trim()
        const days = Array.isArray(o.days) ? ALL_DAYS.filter((d) => (o.days as unknown[]).includes(d)) : []
        if (!name || !days.length || !isValidDate(o.createdOn)) return null
        return { id: o.id as string, name, days, createdOn: o.createdOn, log: Array.isArray(o.log) ? [...new Set(o.log.filter(isValidDate))].sort() : [] }
      }),
      goals: parseList<Goal>(raw.goals, 'mục tiêu', issues, (o) => {
        const title = str(o.title, 300).trim()
        if (!title || (o.deadline != null && !isValidDate(o.deadline))) return null
        return {
          id: o.id as string, title, why: str(o.why), deadline: isValidDate(o.deadline) ? o.deadline : null,
          steps: Array.isArray(o.steps)
            ? o.steps.filter((s) => isObj(s) && isId(s.id) && str(s.title).trim()).map((s) => ({ id: s.id as string, title: str(s.title, 300), done: s.done === true }))
            : [],
          manual: typeof o.manual === 'number' && Number.isFinite(o.manual) ? clamp(Math.round(o.manual), 0, 100) : 0,
          createdOn: isValidDate(o.createdOn) ? o.createdOn : iso(null).slice(0, 10),
        }
      }),
      notes: parseList<Note>(raw.notes, 'ghi chú', issues, (o) => {
        const title = str(o.title, 300)
        const body = str(o.body, 100_000)
        return title.trim() || body.trim() ? { id: o.id as string, title, body, pinned: o.pinned === true, updatedAt: iso(o.updatedAt) } : null
      }),
      events: parseList<LifeEvent>(raw.events, 'sự kiện', issues, (o) => {
        const title = str(o.title, 300).trim()
        if (!title || !isValidDate(o.date)) return null
        return { id: o.id as string, title, date: o.date, start: isValidTime(o.start) ? o.start : null, end: isValidTime(o.end) ? o.end : null, place: str(o.place, 300) }
      }),
    },
  }
}

export const lifeStore = createStore('pu:life', emptyLife, parseLife)

/* ---------- Phép tính ---------- */

export const isScheduled = (h: Habit, d: DateStr) => h.days.includes(weekday(d))

/**
 * Chuỗi hiện tại: số lần liên tiếp hoàn thành trên các ngày ĐÃ LÊN LỊCH.
 * Hôm nay chưa đánh dấu thì chưa làm đứt chuỗi; ngày không có lịch được bỏ qua.
 */
export function streak(h: Habit, now: DateStr): number {
  const log = new Set(h.log)
  const first = h.log[0]
  if (!first) return 0
  let n = 0
  for (let d = now; d >= first; d = addDays(d, -1)) {
    if (!isScheduled(h, d)) continue
    if (log.has(d)) n++
    else if (d !== now) break
  }
  return n
}

export function bestStreak(h: Habit, now: DateStr): number {
  const log = new Set(h.log)
  const first = h.log[0]
  if (!first) return 0
  let best = 0
  let run = 0
  for (let d = first; d <= now; d = addDays(d, 1)) {
    if (!isScheduled(h, d)) continue
    run = log.has(d) ? run + 1 : d === now ? run : 0
    best = Math.max(best, run)
  }
  return best
}

/** Tỷ lệ tuần: số lần xong / số ngày có lịch trong tuần tính đến hôm nay (không phạt các ngày chưa tới). */
export function weekRate(h: Habit, anchor: DateStr, now: DateStr) {
  const start = startOfWeek(anchor)
  let due = 0
  let done = 0
  for (let i = 0; i < 7; i++) {
    const d = addDays(start, i)
    if (d > now || d < h.createdOn || !isScheduled(h, d)) continue
    due++
    if (h.log.includes(d)) done++
  }
  return { due, done, ratio: due ? done / due : null }
}

export function toggleHabit(h: Habit, d: DateStr): Habit {
  return { ...h, log: h.log.includes(d) ? h.log.filter((x) => x !== d) : [...h.log, d].sort() }
}

/** Có bước nhỏ: tính theo số bước đã xong. Không có: dùng phần trăm tự nhập. */
export const goalProgress = (g: Goal) => (g.steps.length ? Math.round((g.steps.filter((s) => s.done).length / g.steps.length) * 100) : g.manual)

const RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 }
export const sortTasks = (a: Task, b: Task) =>
  Number(a.status === 'done') - Number(b.status === 'done') ||
  (a.due ?? '9999').localeCompare(b.due ?? '9999') ||
  RANK[a.priority] - RANK[b.priority] ||
  b.createdAt.localeCompare(a.createdAt)

export const setStatus = (t: Task, status: TaskStatus, now: DateStr): Task => ({ ...t, status, completedOn: status === 'done' ? (t.completedOn ?? now) : null })

/** Việc của hôm nay: nhiệm vụ quá hạn/đến hạn hôm nay chưa xong, nhiệm vụ đã xong hôm nay, và thói quen có lịch hôm nay. */
export function todaySummary(d: LifeData, now: DateStr) {
  const open = d.tasks.filter((t) => t.status !== 'done' && t.due !== null && t.due <= now)
  const finished = d.tasks.filter((t) => t.status === 'done' && t.completedOn === now)
  const habits = d.habits.filter((h) => isScheduled(h, now))
  const habitsDone = habits.filter((h) => h.log.includes(now)).length
  const total = open.length + finished.length + habits.length
  const done = finished.length + habitsDone
  return { open, finished, habits, habitsDone, total, done, ratio: total ? done / total : 0, remaining: total - done }
}

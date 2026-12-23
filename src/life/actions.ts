import { today } from '../lib/date.ts'
import { lifeStore, setStatus, toggleHabit, type LifeData, type TaskStatus } from './model.ts'

type ListKey = 'tasks' | 'habits' | 'goals' | 'notes' | 'events'
/** Thêm mới hoặc cập nhật theo id. */
export function save<K extends ListKey>(key: K, item: LifeData[K][number]) {
  return lifeStore.set((d) => {
    const list = d[key] as { id: string }[]
    const exists = list.some((x) => x.id === item.id)
    return { ...d, [key]: exists ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list] }
  })
}
export const removeItem = (key: ListKey, id: string) => lifeStore.set((d) => ({ ...d, [key]: (d[key] as { id: string }[]).filter((x) => x.id !== id) }))
export const moveTask = (id: string, status: TaskStatus) => lifeStore.set((d) => ({ ...d, tasks: d.tasks.map((t) => (t.id === id ? setStatus(t, status, today()) : t)) }))
export const tickHabit = (id: string, date: string) => lifeStore.set((d) => ({ ...d, habits: d.habits.map((h) => (h.id === id ? toggleHabit(h, date) : h)) }))
export const tickStep = (goalId: string, stepId: string) => lifeStore.set((d) => ({ ...d, goals: d.goals.map((g) => (g.id === goalId ? { ...g, steps: g.steps.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s)) } : g)) }))
export const setManual = (goalId: string, manual: number) => lifeStore.set((d) => ({ ...d, goals: d.goals.map((g) => (g.id === goalId ? { ...g, manual } : g)) }))
export const pinNote = (id: string) => lifeStore.set((d) => ({ ...d, notes: d.notes.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)) }))

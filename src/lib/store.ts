import { useSyncExternalStore } from 'react'
import type { Parsed } from './util.ts'

type Listener = () => void

/** Sự kiện lưu trữ để giao diện hiển thị thông báo (hết dung lượng, dữ liệu hỏng…). */
export const storageEvents = new EventTarget()
const emit = (message: string) => queueMicrotask(() => storageEvents.dispatchEvent(new CustomEvent('problem', { detail: message })))

export interface Store<T> {
  key: string
  get: () => T
  set: (update: T | ((prev: T) => T)) => boolean
  reset: () => void
  use: () => T
}

/** Kho dữ liệu nhỏ gắn với một khóa localStorage, tự đồng bộ giữa các tab. */
export function createStore<T>(key: string, empty: () => T, parse: (raw: unknown) => Parsed<T>): Store<T> {
  const listeners = new Set<Listener>()
  const read = (): T => {
    let text: string | null = null
    try {
      text = localStorage.getItem(key)
      if (text === null) return empty()
      const { data, issues } = parse(JSON.parse(text))
      if (issues.length) {
        localStorage.setItem(`${key}:recovered`, text)
        emit(`Một phần dữ liệu cũ bị hỏng và đã được bỏ qua (${issues.join('; ')}). Bản gốc vẫn được giữ lại trong trình duyệt.`)
      }
      return data
    } catch {
      if (text !== null) {
        try {
          localStorage.setItem(`${key}:recovered`, text)
        } catch { /* hết dung lượng: không còn cách giữ bản gốc */ }
        emit('Không đọc được dữ liệu đã lưu. Hãy khôi phục từ tệp sao lưu gần nhất trong Cài đặt.')
      } else emit('Trình duyệt đang chặn lưu trữ. Dữ liệu bạn nhập sẽ mất khi đóng trang.')
      return empty()
    }
  }
  let state: T | undefined
  const get = () => (state ??= read())
  const notify = () => listeners.forEach((l) => l())

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key === key || e.key === null) {
        state = undefined
        notify()
      }
    })
  }

  const set: Store<T>['set'] = (update) => {
    const next = typeof update === 'function' ? (update as (p: T) => T)(get()) : update
    if (next === state) return true
    state = next
    let ok = true
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      ok = false
      emit('Chưa lưu được: bộ nhớ trình duyệt đã đầy hoặc bị chặn. Hãy xuất tệp sao lưu ngay để không mất dữ liệu.')
    }
    notify()
    return ok
  }
  const subscribe = (l: Listener) => {
    listeners.add(l)
    return () => void listeners.delete(l)
  }
  return {
    key,
    get,
    set,
    reset: () => {
      try {
        localStorage.removeItem(key)
        localStorage.removeItem(`${key}:recovered`)
      } catch { /* bỏ qua */ }
      state = empty()
      notify()
    },
    use: () => useSyncExternalStore(subscribe, get),
  }
}

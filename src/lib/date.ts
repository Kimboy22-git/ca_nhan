/**
 * Mọi ngày trong ứng dụng là chuỗi "YYYY-MM-DD" theo giờ địa phương.
 * Phép cộng trừ ngày chạy trên UTC để không bị lệch vì múi giờ hoặc giờ mùa hè.
 */
export type DateStr = string

const pad = (n: number) => String(n).padStart(2, '0')
const toUTC = (d: DateStr) => {
  const [y, m, day] = d.split('-').map(Number) as [number, number, number]
  return Date.UTC(y, m - 1, day)
}
const fromUTC = (ms: number): DateStr => new Date(ms).toISOString().slice(0, 10)
const DAY = 86_400_000

export const toDateStr = (d: Date): DateStr => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const today = (): DateStr => toDateStr(new Date())

export function isValidDate(v: unknown): v is DateStr {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const y = Number(v.slice(0, 4))
  if (y < 1900 || y > 2200) return false
  const ms = toUTC(v)
  return !Number.isNaN(ms) && fromUTC(ms) === v
}
export const isValidTime = (v: unknown): v is string => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)

export const addDays = (d: DateStr, n: number): DateStr => fromUTC(toUTC(d) + n * DAY)
/** Số ngày từ a đến b (b - a). */
export const diffDays = (a: DateStr, b: DateStr): number => Math.round((toUTC(b) - toUTC(a)) / DAY)
/** 0 = Thứ Hai … 6 = Chủ nhật */
export const weekday = (d: DateStr): number => (new Date(toUTC(d)).getUTCDay() + 6) % 7
export const startOfWeek = (d: DateStr): DateStr => addDays(d, -weekday(d))
export const monthKey = (d: DateStr): string => d.slice(0, 7)
export const daysInMonth = (ym: string): number => {
  const [y, m] = ym.split('-').map(Number) as [number, number]
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}
export const startOfMonth = (d: DateStr): DateStr => `${monthKey(d)}-01`
export const endOfMonth = (d: DateStr): DateStr => `${monthKey(d)}-${pad(daysInMonth(monthKey(d)))}`

/** Cộng tháng, tự lùi về ngày cuối tháng nếu tháng đích ngắn hơn (31/01 + 1 tháng = 28/02). */
export function addMonths(d: DateStr, n: number): DateStr {
  const [y, m, day] = d.split('-').map(Number) as [number, number, number]
  const idx = y * 12 + (m - 1) + n
  const ny = Math.floor(idx / 12)
  const nm = (idx % 12) + 1
  const key = `${String(ny).padStart(4, '0')}-${pad(nm)}`
  return `${key}-${pad(Math.min(day, daysInMonth(key)))}`
}

/** Lưới lịch 6 tuần, bắt đầu từ Thứ Hai. */
export function monthGrid(ym: string): DateStr[] {
  const start = startOfWeek(`${ym}-01`)
  return Array.from({ length: 42 }, (_, i) => addDays(start, i))
}

export const WEEKDAYS_SHORT = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
export const WEEKDAYS_LONG = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật']

export const fmtDate = (d: DateStr) => `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`
export const fmtDayMonth = (d: DateStr) => `${d.slice(8)}/${d.slice(5, 7)}`
export const fmtMonth = (ym: string) => `Tháng ${Number(ym.slice(5, 7))}, ${ym.slice(0, 4)}`
export const fmtLong = (d: DateStr) => `${WEEKDAYS_LONG[weekday(d)]}, ${Number(d.slice(8))} tháng ${Number(d.slice(5, 7))}`

export function fmtRelative(d: DateStr, now: DateStr): string {
  const n = diffDays(now, d)
  if (n === 0) return 'Hôm nay'
  if (n === 1) return 'Ngày mai'
  if (n === -1) return 'Hôm qua'
  if (n < 0) return `Trễ ${-n} ngày`
  if (n < 7) return WEEKDAYS_LONG[weekday(d)]!
  return d.slice(0, 4) === now.slice(0, 4) ? fmtDayMonth(d) : fmtDate(d)
}

export function greeting(hour: number): string {
  if (hour >= 5 && hour < 11) return 'Chào buổi sáng'
  if (hour >= 11 && hour < 14) return 'Chào buổi trưa'
  if (hour >= 14 && hour < 18) return 'Chào buổi chiều'
  if (hour >= 18 && hour < 23) return 'Chào buổi tối'
  return 'Khuya rồi'
}

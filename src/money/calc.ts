/**
 * QUY TẮC TÍNH TOÁN CỦA MONEY MIRROR
 * - Mọi số tiền là số nguyên đồng, nên phép cộng không bị sai số thập phân.
 * - Tổng thu / tổng chi: cộng các giao dịch "Thu" / "Chi" có NGÀY GIAO DỊCH nằm trong kỳ (tính cả ngày đầu và ngày cuối).
 * - Thu chi ròng = Tổng thu − Tổng chi trong kỳ.
 * - "Chuyển ví" không phải thu hay chi: chỉ làm thay đổi số dư từng ví, không đổi tổng.
 * - Số dư ví = Số dư ban đầu + Thu − Chi − Chuyển đi + Chuyển đến.
 */
import { addDays, addMonths, diffDays, endOfMonth, startOfMonth, startOfWeek, type DateStr } from '../lib/date.ts'
import { pct, vnd } from './format.ts'
import type { Budgets, Category, Recurring, Tx, Wallet } from './model.ts'

export type PeriodKind = 'day' | 'week' | 'month' | 'year'
export interface Range { start: DateStr; end: DateStr }

export function periodRange(kind: PeriodKind, d: DateStr): Range {
  if (kind === 'day') return { start: d, end: d }
  if (kind === 'week') return { start: startOfWeek(d), end: addDays(startOfWeek(d), 6) }
  if (kind === 'month') return { start: startOfMonth(d), end: endOfMonth(d) }
  return { start: `${d.slice(0, 4)}-01-01`, end: `${d.slice(0, 4)}-12-31` }
}
export function shiftPeriod(kind: PeriodKind, d: DateStr, n: number): DateStr {
  if (kind === 'day') return addDays(d, n)
  if (kind === 'week') return addDays(d, 7 * n)
  return addMonths(startOfMonth(d), kind === 'month' ? n : 12 * n)
}
export const inRange = (d: DateStr, r: Range) => d >= r.start && d <= r.end

/**
 * Kỳ trước để so sánh công bằng: nếu kỳ đang xem chưa kết thúc, chỉ lấy đúng số ngày tương ứng của kỳ trước
 * (ngày 1–22 tháng này so với ngày 1–22 tháng trước), không so nửa tháng với cả tháng.
 */
export function comparableRange(kind: PeriodKind, d: DateStr, now: DateStr): Range & { partial: boolean } {
  const cur = periodRange(kind, d)
  const prev = periodRange(kind, shiftPeriod(kind, d, -1))
  if (!inRange(now, cur) || now === cur.end) return { ...prev, partial: false }
  const cut = kind === 'year' ? addMonths(now, -12) : addDays(prev.start, diffDays(cur.start, now))
  return { start: prev.start, end: cut < prev.end ? cut : prev.end, partial: true }
}

export function summarize(txs: Tx[], r: Range) {
  let income = 0
  let expense = 0
  let count = 0
  for (const t of txs) {
    if (!inRange(t.date, r) || t.type === 'transfer') continue
    if (t.type === 'income') income += t.amount
    else expense += t.amount
    count++
  }
  return { income, expense, net: income - expense, count }
}

export function byCategory(txs: Tx[], r: Range, type: 'income' | 'expense' = 'expense') {
  const sums = new Map<string, { amount: number; count: number }>()
  let total = 0
  for (const t of txs) {
    if (t.type !== type || !inRange(t.date, r) || !t.categoryId) continue
    const e = sums.get(t.categoryId) ?? { amount: 0, count: 0 }
    e.amount += t.amount
    e.count++
    sums.set(t.categoryId, e)
    total += t.amount
  }
  return [...sums].map(([categoryId, v]) => ({ categoryId, ...v, share: v.amount / total })).sort((a, b) => b.amount - a.amount)
}

/** Tỷ lệ thay đổi; null khi kỳ trước bằng 0 (không thể chia cho 0). */
export const change = (cur: number, prev: number): number | null => (prev === 0 ? null : (cur - prev) / prev)

export const walletBalance = (w: Wallet, txs: Tx[]) =>
  txs.reduce((sum, t) => {
    if (t.type === 'transfer') return sum + (t.toWalletId === w.id ? t.amount : 0) - (t.walletId === w.id ? t.amount : 0)
    return t.walletId === w.id ? sum + (t.type === 'income' ? t.amount : -t.amount) : sum
  }, w.opening)

export type BudgetLevel = 'ok' | 'near' | 'over'
export const NEAR = 0.8
const level = (ratio: number): BudgetLevel => (ratio > 1 ? 'over' : ratio >= NEAR ? 'near' : 'ok')

/** Chỉ tính chi tiêu của các danh mục đã đặt giới hạn, để tỷ lệ sử dụng không bị pha lẫn. */
export function budgetStatus(ym: string, txs: Tx[], budgets: Budgets) {
  const limits = budgets[ym] ?? {}
  const spent = new Map(byCategory(txs, periodRange('month', `${ym}-01`)).map((c) => [c.categoryId, c.amount]))
  const items = Object.entries(limits)
    .map(([categoryId, limit]) => {
      const used = spent.get(categoryId) ?? 0
      return { categoryId, limit, used, left: limit - used, ratio: used / limit, level: level(used / limit) }
    })
    .sort((a, b) => b.ratio - a.ratio)
  const limit = items.reduce((s, i) => s + i.limit, 0)
  const used = items.reduce((s, i) => s + i.used, 0)
  return { items, limit, used, left: limit - used, ratio: limit ? used / limit : null, level: level(limit ? used / limit : 0) }
}

export interface Bucket { key: string; label: string; income: number; expense: number }
/** Chia kỳ thành các cột biểu đồ: ngày (tuần/tháng) hoặc tháng (năm). */
export function buckets(txs: Tx[], kind: PeriodKind, d: DateStr): Bucket[] {
  const r = periodRange(kind, d)
  const out: Bucket[] = []
  if (kind === 'year') for (let m = 1; m <= 12; m++) out.push({ key: `${r.start.slice(0, 4)}-${String(m).padStart(2, '0')}`, label: `T${m}`, income: 0, expense: 0 })
  else for (let x = r.start; x <= r.end; x = addDays(x, 1)) out.push({ key: x, label: kind === 'month' ? String(Number(x.slice(8))) : `${x.slice(8)}/${x.slice(5, 7)}`, income: 0, expense: 0 })
  const idx = new Map(out.map((b) => [b.key, b]))
  for (const t of txs) {
    if (t.type === 'transfer' || !inRange(t.date, r)) continue
    const b = idx.get(kind === 'year' ? t.date.slice(0, 7) : t.date)
    if (b) b[t.type] += t.amount
  }
  return out
}

/* ---------- Giao dịch định kỳ ---------- */
export function occurrences(r: Recurring, now: DateStr): DateStr[] {
  const out: DateStr[] = []
  for (let k = 0; k < 5000; k++) {
    // Luôn tính từ ngày gốc để lịch ngày 31 quay lại ngày 31 sau tháng 2
    const d = r.freq === 'weekly' ? addDays(r.start, 7 * k) : addMonths(r.start, k)
    if (d > now) break
    if (!r.lastDate || d > r.lastDate) out.push(d)
  }
  return out
}
export function runRecurring(txs: Tx[], rules: Recurring[], now: DateStr) {
  const ids = new Set(txs.map((t) => t.id))
  const added: Tx[] = []
  const recurring = rules.map((r) => {
    if (!r.active) return r
    const dates = occurrences(r, now)
    if (!dates.length) return r
    for (const date of dates) {
      const id = `rec-${r.id}-${date}`
      if (ids.has(id)) continue
      added.push({ id, type: r.type, amount: r.amount, date, categoryId: r.categoryId, walletId: r.walletId, toWalletId: null, method: r.method, note: r.note, createdAt: new Date().toISOString() })
    }
    return { ...r, lastDate: dates.at(-1)! }
  })
  return { added, recurring }
}

/** Dấu vân tay để phát hiện giao dịch nghi trùng. */
export const fingerprint = (t: Pick<Tx, 'type' | 'amount' | 'date' | 'categoryId' | 'walletId' | 'toWalletId' | 'note'>) =>
  [t.date, t.type, t.amount, t.categoryId ?? '', t.walletId, t.toWalletId ?? '', t.note.trim().toLowerCase()].join('|')

/* ---------- Tiết kiệm mục tiêu ---------- */
/** Số tiền gửi cuối mỗi tháng để đạt `target` sau `months` tháng; lãi kép theo tháng = lãi năm / 12. Làm tròn lên đến đồng. */
export function monthlyNeeded(target: number, current: number, months: number, annualRate = 0): number {
  const r = annualRate / 100 / 12
  const growth = (1 + r) ** months
  const gap = target - current * growth
  if (gap <= 0) return 0
  return Math.ceil(r === 0 ? gap / months : (gap * r) / (growth - 1))
}
/** Số tháng cần để đạt mục tiêu; null nếu quá 100 năm hoặc không bao giờ đạt. */
export function monthsToGoal(target: number, current: number, monthly: number, annualRate = 0): number | null {
  const r = annualRate / 100 / 12
  let bal = current
  for (let m = 0; m <= 1200; m++) {
    if (bal >= target) return m
    bal = bal * (1 + r) + monthly
  }
  return null
}

/* ---------- Nhận xét từ dữ liệu ---------- */
export function insights(txs: Tx[], cats: Category[], kind: PeriodKind, d: DateStr, now: DateStr): string[] {
  const cur = periodRange(kind, d)
  const prev = comparableRange(kind, d, now)
  const s = summarize(txs, cur)
  if (!s.count) return []
  const p = summarize(txs, prev)
  const name = (id: string) => cats.find((c) => c.id === id)?.name ?? 'Đã xóa'
  const out: string[] = []
  if (s.income > 0) {
    out.push(s.net >= 0 ? `Bạn giữ lại được ${pct(s.net / s.income)} thu nhập trong kỳ, tương đương ${vnd(s.net)}.` : `Bạn chi nhiều hơn thu ${vnd(-s.net)} trong kỳ này.`)
  }
  const c = change(s.expense, p.expense)
  const vs = prev.partial ? 'cùng số ngày của kỳ trước' : 'kỳ trước'
  if (c !== null && s.expense > 0) out.push(Math.abs(c) < 0.005 ? `Chi tiêu gần như không đổi so với ${vs}.` : `Chi tiêu ${c > 0 ? 'tăng' : 'giảm'} ${pct(Math.abs(c))} so với ${vs} (${vnd(p.expense)} → ${vnd(s.expense)}).`)
  const curCats = byCategory(txs, cur)
  const top = curCats[0]
  if (top) out.push(`${name(top.categoryId)} chiếm ${pct(top.share)} tổng chi, với ${top.count} giao dịch, trung bình ${vnd(top.amount / top.count)} mỗi lần.`)
  if (p.expense > 0) {
    const before = new Map(byCategory(txs, prev).map((x) => [x.categoryId, x.amount]))
    const rise = curCats.map((x) => ({ id: x.categoryId, diff: x.amount - (before.get(x.categoryId) ?? 0) })).sort((a, b) => b.diff - a.diff)[0]
    if (rise && rise.diff > 0) out.push(`Danh mục tăng nhiều nhất là ${name(rise.id)}, thêm ${vnd(rise.diff)} so với ${vs}.`)
  }
  if (kind !== 'day' && s.expense > 0) {
    const days = diffDays(cur.start, inRange(now, cur) ? now : cur.end) + 1
    out.push(`Trung bình mỗi ngày bạn chi ${vnd(s.expense / days)} (tính trên ${days} ngày${inRange(now, cur) && now !== cur.end ? ' đã qua' : ''}).`)
  }
  return out
}

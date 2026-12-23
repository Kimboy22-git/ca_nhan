import { addDays, diffDays, isValidDate, type DateStr } from '../lib/date.ts'
import { createStore } from '../lib/store.ts'
import { isObj, type Parsed } from '../lib/util.ts'
import { ARTICLES, byId, type Article, type Question } from './content/index.ts'

export interface WonderData {
  read: Record<string, DateStr>
  saved: string[]
  /** Kết quả quiz cao nhất của từng bài */
  quiz: Record<string, number>
  /** Thẻ đã thuộc, khóa "idBài:số" */
  cards: Record<string, boolean>
  days: DateStr[]
  /** Ngày gần nhất đã mở thẻ hôm nay */
  opened: DateStr | null
}
export const emptyWonder = (): WonderData => ({ read: {}, saved: [], quiz: {}, cards: {}, days: [], opened: null })

export function parseWonder(raw: unknown): Parsed<WonderData> {
  const d = emptyWonder()
  if (!isObj(raw)) return { data: d, issues: ['sai định dạng'] }
  if (isObj(raw.read)) for (const [k, v] of Object.entries(raw.read)) if (byId.has(k) && isValidDate(v)) d.read[k] = v
  if (Array.isArray(raw.saved)) d.saved = [...new Set(raw.saved.filter((x): x is string => typeof x === 'string' && byId.has(x)))]
  if (isObj(raw.quiz)) for (const [k, v] of Object.entries(raw.quiz)) {
    const a = byId.get(k)
    if (a && Number.isInteger(v)) d.quiz[k] = Math.min(Math.max(v as number, 0), a.quiz.length)
  }
  if (isObj(raw.cards)) for (const [k, v] of Object.entries(raw.cards)) {
    const i = k.lastIndexOf(':')
    if (byId.get(k.slice(0, i))?.cards[Number(k.slice(i + 1))] && typeof v === 'boolean') d.cards[k] = v
  }
  if (Array.isArray(raw.days)) d.days = [...new Set(raw.days.filter(isValidDate))].sort()
  if (isValidDate(raw.opened)) d.opened = raw.opened
  return { data: d, issues: [] }
}
export const wonderStore = createStore('pu:wonder', emptyWonder, parseWonder)

/** Mỗi ngày một bài, đi hết 32 bài rồi mới lặp lại. */
export const articleOfDay = (d: DateStr): Article => {
  const n = diffDays('2026-01-01', d)
  return ARTICLES[((n % ARTICLES.length) + ARTICLES.length) % ARTICLES.length]!
}

/* Điểm được TÍNH LẠI từ những gì đã học, nên không thể cộng trùng khi đọc lại hay làm lại quiz. */
export const POINTS = { read: 10, answer: 5, perfect: 5, card: 3 }
export function points(d: WonderData): number {
  let p = Object.keys(d.read).length * POINTS.read
  for (const [id, n] of Object.entries(d.quiz)) p += n * POINTS.answer + (n === byId.get(id)?.quiz.length ? POINTS.perfect : 0)
  return p + Object.values(d.cards).filter(Boolean).length * POINTS.card
}
const LEVELS: [number, string][] = [[0, 'Người ngắm sao'], [60, 'Người tò mò'], [180, 'Nhà thám hiểm'], [360, 'Hoa tiêu'], [600, 'Nhà thiên văn'], [900, 'Người vẽ bản đồ sao']]
export function levelOf(p: number) {
  const i = LEVELS.findLastIndex(([min]) => p >= min)
  const next = LEVELS[i + 1]
  const min = LEVELS[i]![0]
  return { name: LEVELS[i]![1], next: next ? { name: next[1], need: next[0] - p, ratio: (p - min) / (next[0] - min) } : null }
}

export function dayStreak(days: DateStr[], now: DateStr): number {
  const s = new Set(days)
  let d = s.has(now) ? now : addDays(now, -1)
  let n = 0
  while (s.has(d)) { n++; d = addDays(d, -1) }
  return n
}

const withDay = (d: WonderData, now: DateStr): WonderData => (d.days.includes(now) ? d : { ...d, days: [...d.days, now].sort() })
export const markRead = (id: string, now: DateStr) => wonderStore.set((d) => (d.read[id] ? withDay(d, now) : withDay({ ...d, read: { ...d.read, [id]: now } }, now)))
export const unmarkRead = (id: string) => wonderStore.set((d) => { const read = { ...d.read }; delete read[id]; return { ...d, read } })
export const toggleSaved = (id: string) => wonderStore.set((d) => ({ ...d, saved: d.saved.includes(id) ? d.saved.filter((x) => x !== id) : [id, ...d.saved] }))
export const recordQuiz = (id: string, correct: number, now: DateStr) => wonderStore.set((d) => withDay({ ...d, quiz: { ...d.quiz, [id]: Math.max(correct, d.quiz[id] ?? 0) } }, now))
export const markCard = (key: string, known: boolean, now: DateStr) => wonderStore.set((d) => withDay({ ...d, cards: { ...d.cards, [key]: known } }, now))
export const openToday = (now: DateStr) => wonderStore.set((d) => withDay({ ...d, opened: now }, now))

/** Bài kế tiếp: ưu tiên bài liên quan chưa đọc, rồi bài chưa đọc bất kỳ, cuối cùng là bài liên quan. */
export function nextArticle(d: WonderData, from?: Article): Article {
  const unread = (a: Article | undefined): a is Article => !!a && !d.read[a.id] && a.id !== from?.id
  const rel = from?.related.map((id) => byId.get(id)).find(unread)
  if (rel) return rel
  const pool = ARTICLES.filter(unread)
  const list = pool.length ? pool : ARTICLES.filter((a) => a.id !== from?.id)
  return list[Math.floor(Math.random() * list.length)]!
}

export interface BankItem extends Question { articleId: string; key: string }
export const QUESTION_BANK: BankItem[] = ARTICLES.flatMap((a) => a.quiz.map((q, i) => ({ ...q, articleId: a.id, key: `${a.id}:${i}` })))
export const CARD_BANK = ARTICLES.flatMap((a) => a.cards.map((c, i) => ({ ...c, articleId: a.id, topic: a.topic, key: `${a.id}:${i}` })))
export function shuffle<T>(list: readonly T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j]!, a[i]!]
  }
  return a
}

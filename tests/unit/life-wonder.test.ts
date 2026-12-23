import { describe, expect, it } from 'vitest'
import { addDays, addMonths, diffDays, fmtRelative, greeting, isValidDate, monthGrid, weekday } from '../../src/lib/date.ts'
import { matches } from '../../src/lib/util.ts'
import { bestStreak, emptyLife, goalProgress, parseLife, streak, todaySummary, weekRate, type Goal, type Habit, type Task } from '../../src/life/model.ts'
import { hasArt } from '../../src/wonder/Art.tsx'
import { ARTICLES, byId, TOPIC_IDS } from '../../src/wonder/content/index.ts'
import { articleOfDay, dayStreak, emptyWonder, levelOf, parseWonder, points } from '../../src/wonder/model.ts'

describe('ngày tháng', () => {
  it('kiểm tra ngày thật', () => { expect(isValidDate('2024-02-29')).toBe(true); for (const d of ['2026-02-29', '2026-13-01', '2026-1-1', '', null, '2026-04-31']) expect(isValidDate(d)).toBe(false) })
  it('cộng ngày, tháng', () => { expect(addDays('2026-12-31', 1)).toBe('2027-01-01'); expect(addMonths('2024-01-31', 1)).toBe('2024-02-29'); expect(addMonths('2026-01-15', -1)).toBe('2025-12-15'); expect(diffDays('2026-03-01', '2026-02-28')).toBe(-1) })
  it('thứ trong tuần', () => { expect(weekday('2026-12-22')).toBe(1); expect(monthGrid('2026-12')[0]).toBe('2026-11-30') })
  it('lời chào và ngày tương đối', () => { expect([6, 12, 15, 20, 2].map(greeting)).toEqual(['Chào buổi sáng', 'Chào buổi trưa', 'Chào buổi chiều', 'Chào buổi tối', 'Khuya rồi']); expect(fmtRelative('2026-12-20', '2026-12-22')).toBe('Trễ 2 ngày') })
  it('tìm kiếm không dấu', () => { expect(matches('ca phe', 'Mua cà phê')).toBe(true); expect(matches('duong', 'Đường phố')).toBe(true); expect(matches('tra', 'cà phê')).toBe(false) })
})

describe('thói quen', () => {
  const h = (p: Partial<Habit>): Habit => ({ id: 'h', name: 'x', days: [0, 1, 2, 3, 4, 5, 6], log: [], createdOn: '2026-12-01', ...p })
  const now = '2026-12-22' // Thứ Ba
  it('hôm nay chưa làm không làm đứt chuỗi; bỏ hôm qua thì đứt', () => { expect(streak(h({ log: ['2026-12-20', '2026-12-21'] }), now)).toBe(2); expect(streak(h({ log: ['2026-12-19', '2026-12-20'] }), now)).toBe(0); expect(streak(h({ log: ['2026-12-21', '2026-12-22'] }), now)).toBe(2) })
  it('ngày nghỉ theo lịch không làm đứt chuỗi', () => expect(streak(h({ days: [0, 1, 2, 3, 4], log: ['2026-12-17', '2026-12-18', '2026-12-21'] }), now)).toBe(3))
  it('chuỗi dài nhất', () => expect(bestStreak(h({ log: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-10'] }), now)).toBe(3))
  it('tỷ lệ tuần chỉ tính ngày đã tới', () => expect(weekRate(h({ log: ['2026-12-21'] }), now, now)).toEqual({ due: 2, done: 1, ratio: 0.5 }))
  it('tuần chưa có ngày nào thì null', () => expect(weekRate(h({}), '2027-01-05', now).ratio).toBeNull())
})

describe('nhiệm vụ và mục tiêu', () => {
  const t = (p: Partial<Task>): Task => ({ id: Math.random().toString(), title: 'x', note: '', status: 'todo', priority: 'medium', due: null, tags: [], createdAt: '', completedOn: null, ...p })
  it('tổng hợp hôm nay gồm việc quá hạn và việc xong hôm nay', () => {
    const s = todaySummary({ ...emptyLife(), tasks: [t({ due: '2026-12-22' }), t({ due: '2026-12-01' }), t({ due: '2026-12-23' }), t({ status: 'done', completedOn: '2026-12-22' }), t({ status: 'done', completedOn: '2026-12-21' })] }, '2026-12-22')
    expect([s.total, s.done, s.remaining]).toEqual([3, 1, 2])
  })
  it('tiến độ theo bước hoặc tự nhập', () => { const g: Goal = { id: 'g', title: '', why: '', deadline: null, steps: [], manual: 35, createdOn: '2026-01-01' }; expect(goalProgress(g)).toBe(35); expect(goalProgress({ ...g, steps: [1, 2, 3].map((i) => ({ id: `${i}`, title: '', done: i === 1 })) })).toBe(33) })
  it('đọc dữ liệu hỏng không sập', () => { for (const x of [null, [], { tasks: [{ id: 1 }, { id: 'a', title: ' ' }, { id: 'b', title: 'ok', due: 'x' }] }]) expect(parseLife(x).data.tasks).toEqual([]) })
})

describe('thư viện WonderLab', () => {
  it('đủ 32 bài, 4 bài mỗi chủ đề, mã không trùng', () => { expect(ARTICLES).toHaveLength(32); expect(byId.size).toBe(32); for (const t of TOPIC_IDS) expect(ARTICLES.filter((a) => a.topic === t)).toHaveLength(4) })
  it.each(ARTICLES.map((a) => [a.id, a] as const))('%s đầy đủ', (_, a) => {
    expect(hasArt(a.id)).toBe(true)
    expect(a.body.length).toBeGreaterThanOrEqual(3)
    expect(a.example.length).toBeGreaterThan(60)
    expect(a.why.length).toBeGreaterThan(60)
    expect(a.sources.length).toBeGreaterThan(0)
    for (const s of a.sources) expect(new URL(s.url).protocol).toBe('https:')
    expect(a.quiz.length).toBeGreaterThanOrEqual(2)
    for (const q of a.quiz) { expect(q.options[q.answer]).toBeTruthy(); expect(new Set(q.options).size).toBe(q.options.length) }
    expect(a.cards.length).toBeGreaterThan(0)
    expect(a.related).toHaveLength(3)
    for (const r of a.related) { expect(byId.has(r)).toBe(true); expect(r).not.toBe(a.id) }
  })
  it('32 ngày liên tiếp ra 32 bài khác nhau, hai ngày liền khác chủ đề', () => {
    const days = Array.from({ length: 33 }, (_, i) => articleOfDay(addDays('2026-12-22', i)))
    expect(new Set(days.slice(0, 32).map((a) => a.id)).size).toBe(32)
    days.slice(1).forEach((a, i) => expect(a.topic).not.toBe(days[i]!.topic))
  })
  it('điểm tính lại từ dữ liệu nên không cộng trùng', () => { const a = ARTICLES[0]!; expect(points({ ...emptyWonder(), read: { [a.id]: '2026-12-22' }, quiz: { [a.id]: 2 }, cards: { [`${a.id}:0`]: true } })).toBe(28); expect(levelOf(0).name).toBe('Người ngắm sao'); expect(levelOf(99999).next).toBeNull() })
  it('chuỗi ngày và dữ liệu hỏng', () => { expect(dayStreak(['2026-12-20', '2026-12-21'], '2026-12-22')).toBe(2); const r = parseWonder({ read: { bia: '2026-01-01' }, saved: ['bia', 5], quiz: { [ARTICLES[0]!.id]: 99 }, cards: { 'x:0': true }, days: ['2026-99-99'] }).data; expect(r).toEqual({ ...emptyWonder(), quiz: { [ARTICLES[0]!.id]: 2 } }) })
})

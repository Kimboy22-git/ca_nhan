import { describe, expect, it } from 'vitest'
import { budgetStatus, buckets, byCategory, change, comparableRange, monthlyNeeded, monthsToGoal, occurrences, periodRange, runRecurring, shiftPeriod, summarize, walletBalance } from '../../src/money/calc.ts'
import { parseCsv, planImport, toCsv } from '../../src/money/csv.ts'
import { parseAmount, short, vnd } from '../../src/money/format.ts'
import { emptyMoney, parseMoney, type MoneyData, type Recurring, type Tx } from '../../src/money/model.ts'

let n = 0
const tx = (p: Partial<Tx>): Tx => ({ id: `t${++n}`, type: 'expense', amount: 1000, date: '2026-12-10', categoryId: p.type === 'income' ? 'salary' : p.type === 'transfer' ? null : 'food', walletId: 'cash', toWalletId: null, method: 'cash', note: '', createdAt: '2026-12-10T00:00:00Z', ...p })
const DEC = periodRange('month', '2026-12-15')

describe('định dạng và đọc số tiền', () => {
  it('hiển thị theo kiểu Việt Nam', () => {
    expect(vnd(1250000)).toBe('1.250.000 ₫')
    expect(vnd(-5000)).toBe('−5.000 ₫')
    expect(vnd(0)).toBe('0 ₫')
    expect(short(1250000)).toBe('1,3 tr')
  })
  it.each([['1.250.000', 1250000], ['1250000', 1250000], ['1,250,000', 1250000], ['1.250.000 ₫', 1250000], ['45k', 45000], ['1,5tr', 1500000], ['1.5 triệu', 1500000], ['2 tỷ', 2e9], ['0', 0], ['1,234tr', 1234000]])('đọc %s', (s, v) => expect(parseAmount(s)).toBe(v))
  it.each(['', 'abc', '-5000', '12.5', '1.25.000', '1.250,000', '12a', '1e5', '99999999999999'])('từ chối "%s"', (s) => expect(parseAmount(s)).toBeNull())
})

describe('tổng hợp kỳ', () => {
  const txs = [tx({ type: 'income', amount: 20_000_000, date: '2026-12-01' }), tx({ amount: 3_000_000, date: '2026-12-31' }), tx({ amount: 1_500_000, categoryId: 'home' }), tx({ type: 'transfer', amount: 5_000_000, walletId: 'bank', toWalletId: 'cash' }), tx({ amount: 999, date: '2026-11-30' }), tx({ amount: 999, date: '2027-01-01' })]
  it('tính cả ngày đầu, ngày cuối; bỏ ngày ngoài kỳ; chuyển ví không phải thu chi', () => expect(summarize(txs, DEC)).toEqual({ income: 20_000_000, expense: 4_500_000, net: 15_500_000, count: 3 }))
  it('cơ cấu danh mục cộng đúng 100% và xếp giảm dần', () => {
    const c = byCategory(txs, DEC)
    expect(c.map((x) => [x.categoryId, x.amount])).toEqual([['food', 3_000_000], ['home', 1_500_000]])
    expect(c.reduce((s, x) => s + x.share, 0)).toBeCloseTo(1, 12)
  })
  it('tổng các cột biểu đồ bằng tổng kỳ (tháng và năm)', () => {
    const b = buckets(txs, 'month', '2026-12-15')
    expect(b).toHaveLength(31)
    expect(b.reduce((s, x) => s + x.expense, 0)).toBe(4_500_000)
    const y = buckets(txs, 'year', '2026-05-05')
    expect(y).toHaveLength(12)
    expect(y.reduce((s, x) => s + x.expense, 0)).toBe(summarize(txs, periodRange('year', '2026-01-01')).expense)
  })
  it('số dư ví gồm số dư đầu và chuyển ví; tổng mọi ví không đổi khi chuyển', () => {
    const cash = { id: 'cash', name: '', opening: 100_000 }, bank = { id: 'bank', name: '', opening: 10_000_000 }
    const only = txs.filter((t) => t.type === 'transfer')
    expect(walletBalance(cash, only)).toBe(5_100_000)
    expect(walletBalance(bank, only)).toBe(5_000_000)
    expect(walletBalance(cash, only) + walletBalance(bank, only)).toBe(10_100_000)
  })
  it('không chia cho 0', () => { expect(change(100, 0)).toBeNull(); expect(change(150, 100)).toBe(0.5) })
})

describe('kỳ và so sánh', () => {
  it('tuần bắt đầu Thứ Hai, vắt qua năm', () => expect(periodRange('week', '2027-01-01')).toEqual({ start: '2026-12-28', end: '2027-01-03' }))
  it('kỳ chưa hết: chỉ so cùng số ngày', () => {
    expect(comparableRange('month', '2026-12-22', '2026-12-22')).toEqual({ start: '2026-11-01', end: '2026-11-22', partial: true })
    expect(comparableRange('week', '2026-12-22', '2026-12-22')).toEqual({ start: '2026-12-14', end: '2026-12-15', partial: true })
    expect(comparableRange('year', '2026-12-22', '2026-12-22')).toEqual({ start: '2025-01-01', end: '2025-12-22', partial: true })
  })
  it('tháng trước ngắn hơn thì dừng ở cuối tháng', () => expect(comparableRange('month', '2026-03-30', '2026-03-30')).toEqual({ start: '2026-02-01', end: '2026-02-28', partial: true }))
  it('kỳ đã hết: so trọn kỳ', () => expect(comparableRange('month', '2026-10-05', '2026-12-22')).toEqual({ start: '2026-09-01', end: '2026-09-30', partial: false }))
  it('lùi tháng từ ngày 31 không nhảy cóc', () => expect(shiftPeriod('month', '2026-03-31', -1)).toBe('2026-02-01'))
})

describe('ngân sách', () => {
  const b = { '2026-12': { food: 1_000_000, home: 2_000_000, fun: 500_000 } }
  const txs = [tx({ amount: 1_000_001 }), tx({ amount: 1_600_000, categoryId: 'home' }), tx({ amount: 9_000_000, categoryId: 'shopping' })]
  const s = budgetStatus('2026-12', txs, b)
  it('phân mức đúng ở ngưỡng', () => expect(Object.fromEntries(s.items.map((i) => [i.categoryId, i.level]))).toEqual({ food: 'over', home: 'near', fun: 'ok' }))
  it('chỉ tính danh mục có giới hạn', () => { expect(s.used).toBe(2_600_001); expect(s.limit).toBe(3_500_000); expect(s.left).toBe(899_999) })
  it('dùng đúng 100% chưa phải là vượt', () => expect(budgetStatus('2026-12', [tx({ amount: 1_000_000 })], { '2026-12': { food: 1_000_000 } }).items[0]!.level).toBe('near'))
  it('không có ngân sách thì tỷ lệ là null', () => expect(budgetStatus('2026-11', txs, b).ratio).toBeNull())
})

describe('giao dịch định kỳ', () => {
  const r: Recurring = { id: 'r', type: 'expense', amount: 5, categoryId: 'home', walletId: 'cash', method: 'cash', note: '', freq: 'monthly', start: '2026-01-31', lastDate: null, active: true }
  it('ngày 31 lùi về cuối tháng ngắn rồi trở lại 31', () => expect(occurrences(r, '2026-04-30')).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']))
  it('chạy lại nhiều lần không sinh trùng', () => {
    const a = runRecurring([], [r], '2026-03-31')
    expect(a.added).toHaveLength(3)
    expect(runRecurring(a.added, a.recurring, '2026-03-31').added).toHaveLength(0)
    expect(runRecurring(a.added, [r], '2026-03-31').added).toHaveLength(0) // quy tắc cũ khôi phục từ sao lưu
  })
  it('xóa một giao dịch đã sinh thì không bị sinh lại', () => { const a = runRecurring([], [r], '2026-03-31'); expect(runRecurring([], a.recurring, '2026-03-31').added).toHaveLength(0) })
  it('tạm dừng thì không ghi', () => expect(runRecurring([], [{ ...r, active: false }], '2026-12-31').added).toHaveLength(0))
})

describe('tiết kiệm mục tiêu', () => {
  it('không lãi: chia đều, làm tròn lên', () => { expect(monthlyNeeded(10_000_000, 0, 3)).toBe(3_333_334); expect(monthlyNeeded(12_000_000, 0, 12)).toBe(1_000_000) })
  it('đã đủ thì bằng 0', () => expect(monthlyNeeded(10, 10, 5)).toBe(0))
  it('có lãi: mô phỏng từng tháng phải đạt mục tiêu, bớt 1 đồng thì không', () => {
    const [T, C, M, R] = [100_000_000, 10_000_000, 36, 6]
    const p = monthlyNeeded(T, C, M, R)
    const run = (x: number) => { let b = C; for (let i = 0; i < M; i++) b = b * (1 + R / 1200) + x; return b }
    expect(run(p)).toBeGreaterThanOrEqual(T)
    expect(run(p - 1)).toBeLessThan(T)
    expect(monthsToGoal(T, C, p, R)).toBe(M)
  })
  it('số tháng', () => { expect(monthsToGoal(10, 0, 3)).toBe(4); expect(monthsToGoal(10, 10, 1)).toBe(0); expect(monthsToGoal(1e12, 0, 1)).toBeNull() })
})

describe('CSV', () => {
  const base = (): MoneyData => ({ ...emptyMoney(), txs: [tx({ amount: 45000, note: 'Phở, "đặc biệt"; ngon\nlắm' }), tx({ type: 'transfer', walletId: 'bank', toWalletId: 'cash', amount: 2_000_000 }), tx({ type: 'income', amount: 9_000_000, note: '=1+1' })] })
  it('xuất rồi nhập vào máy trống giữ nguyên mọi trường', () => {
    const d = base()
    const p = planImport(toCsv(d.txs, d), emptyMoney(), '2026-12-22')
    expect(p.errors).toEqual([])
    const strip = (l: Tx[]) => l.map((t) => ({ ...t, createdAt: '' })).sort((a, b) => a.id.localeCompare(b.id))
    expect(strip(p.fresh)).toEqual(strip(d.txs))
  })
  it('chặn công thức Excel', () => expect(toCsv(base().txs, base())).toContain("'=1+1"))
  it('nhập lại tệp của chính mình: tất cả là trùng', () => { const d = base(); const p = planImport(toCsv(d.txs, d), d, '2026-12-22'); expect([p.fresh.length, p.duplicates.length]).toEqual([0, 3]) })
  it('hai khoản giống nhau trong tệp đều hợp lệ, chỉ khoản đã có mới bị coi là trùng', () => {
    const csv = 'ngay,loai,so_tien,danh_muc,vi,ghi_chu\n10/12/2026,Chi,25k,Ăn uống,Tiền mặt,cà phê\n10/12/2026,Chi,25k,Ăn uống,Tiền mặt,cà phê\n'
    expect(planImport(csv, emptyMoney(), '2026-12-22').fresh).toHaveLength(2)
    const d = { ...emptyMoney(), txs: [tx({ amount: 25000, note: 'cà phê' })] }
    const p = planImport(csv, d, '2026-12-22')
    expect([p.fresh.length, p.duplicates.length]).toEqual([1, 1])
  })
  it('báo lỗi từng dòng sai, vẫn nhận dòng đúng, tự nhận dấu ;', () => {
    const p = planImport('Ngày;Loại;Số tiền\n31/02/2026;Chi;1000\n01/12/2026;Vay;1000\n01/12/2026;Chi;-5\n25/12/2026;Chi;1000\n01/12/2026;chi;1.000\n', emptyMoney(), '2026-12-22')
    expect(p.errors.map((e) => e.line)).toEqual([2, 3, 4, 5])
    expect(p.fresh).toHaveLength(1)
  })
  it('thiếu cột thì dừng', () => expect(() => planImport('a,b\n1,2', emptyMoney(), '2026-12-22')).toThrow(/Thiếu cột/))
  it('dấu ngoặc kép chưa đóng thì dừng', () => expect(() => parseCsv('a\n"x')).toThrow())
})

describe('kiểm tra dữ liệu lưu', () => {
  it('bỏ giao dịch hỏng, trùng mã, sai danh mục; giữ giao dịch tốt', () => {
    const ok = tx({})
    const r = parseMoney({ ...emptyMoney(), txs: [ok, ok, { ...ok, id: 'a', amount: -5 }, { ...ok, id: 'b', amount: 1.5 }, { ...ok, id: 'c', date: '2026-02-30' }, { ...ok, id: 'd', categoryId: 'salary' }, { ...ok, id: 'e', walletId: 'ma' }, null] })
    expect(r.data.txs).toEqual([ok])
    expect(r.issues.length).toBeGreaterThan(0)
  })
  it('chịu được đầu vào bất kỳ', () => { for (const x of [null, 5, 'x', [], {}, { txs: 1, budgets: [], wallets: 'a' }]) expect(parseMoney(x).data.wallets.length).toBeGreaterThan(0) })
})

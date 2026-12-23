import { isValidDate } from '../lib/date.ts'
import { fold, uid } from '../lib/util.ts'
import { fingerprint } from './calc.ts'
import { parseAmount } from './format.ts'
import { METHOD_LABEL, METHODS, TYPE_LABEL, type Category, type Method, type MoneyData, type Tx, type TxType, type Wallet } from './model.ts'

const HEADERS = ['ngay', 'loai', 'so_tien', 'danh_muc', 'vi', 'vi_nhan', 'phuong_thuc', 'ghi_chu', 'ma']

/** Chặn công thức độc hại khi mở CSV bằng Excel (ô bắt đầu bằng = + - @). */
const guard = (s: string) => (/^[=+\-@\t\r']/.test(s) ? `'${s}` : s)
const unguard = (s: string) => (/^'[=+\-@\t\r']/.test(s) ? s.slice(1) : s)
const cell = (s: string) => (/[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)

export function toCsv(txs: Tx[], d: Pick<MoneyData, 'categories' | 'wallets'>): string {
  const c = new Map(d.categories.map((x) => [x.id, x.name]))
  const w = new Map(d.wallets.map((x) => [x.id, x.name]))
  const rows = [...txs]
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
    .map((t) => [t.date, TYPE_LABEL[t.type], String(t.amount), t.categoryId ? (c.get(t.categoryId) ?? '') : '', w.get(t.walletId) ?? '', t.toWalletId ? (w.get(t.toWalletId) ?? '') : '', METHOD_LABEL[t.method], t.note, t.id].map((v) => cell(guard(v))).join(','))
  return `\uFEFF${[HEADERS.join(','), ...rows].join('\r\n')}\r\n` // BOM để Excel hiển thị đúng tiếng Việt
}

/** Bộ đọc CSV theo RFC 4180, tự nhận dấu phân cách "," ";" hoặc tab. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, '')
  const head = src.split(/\r?\n/, 1)[0] ?? ''
  const sep = [',', ';', '\t'].map((s) => [s, head.split(s).length] as const).sort((a, b) => b[1] - a[1])[0]![0]
  const rows: string[][] = []
  let row: string[] = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]!
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cur += '"'; i++ }
      else if (ch === '"') quoted = false
      else cur += ch
    } else if (ch === '"' && cur === '') quoted = true
    else if (ch === sep) { row.push(cur); cur = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++
      row.push(cur); rows.push(row); row = []; cur = ''
    } else cur += ch
  }
  if (cur || row.length) { row.push(cur); rows.push(row) }
  if (quoted) throw new Error('Tệp CSV bị lỗi: có dấu ngoặc kép chưa đóng.')
  return rows.filter((r) => r.some((c) => c.trim()))
}

const ALIASES: Record<string, string[]> = {
  ngay: ['ngay', 'date', 'ngay_giao_dich'], loai: ['loai', 'type'], so_tien: ['so_tien', 'amount', 'tien'], danh_muc: ['danh_muc', 'category'],
  vi: ['vi', 'wallet', 'account', 'tai_khoan'], vi_nhan: ['vi_nhan', 'to_wallet'], phuong_thuc: ['phuong_thuc', 'method'], ghi_chu: ['ghi_chu', 'note', 'mo_ta'], ma: ['ma', 'id'],
}
function readDate(s: string): string | null {
  const v = s.trim()
  const vn = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(v)
  const iso = vn ? `${vn[3]}-${vn[2]!.padStart(2, '0')}-${vn[1]!.padStart(2, '0')}` : v
  return isValidDate(iso) ? iso : null
}
const readType = (s: string): TxType | null => {
  const f = fold(s.trim())
  if (['thu', 'income', 'thu nhap'].includes(f)) return 'income'
  if (['chi', 'expense', 'chi tieu'].includes(f)) return 'expense'
  if (['chuyen vi', 'transfer'].includes(f)) return 'transfer'
  return null
}

export interface ImportPlan { fresh: Tx[]; duplicates: Tx[]; errors: { line: number; reason: string }[]; newCategories: Category[]; newWallets: Wallet[] }

/** Phân tích CSV thành kế hoạch nhập. Không ghi gì cho đến khi người dùng xác nhận. */
export function planImport(text: string, d: MoneyData, now: string): ImportPlan {
  const rows = parseCsv(text)
  const header = (rows[0] ?? []).map((h) => fold(h.trim()).replace(/\s+/g, '_'))
  const col = (k: string) => header.findIndex((h) => ALIASES[k]!.includes(h))
  const idx = Object.fromEntries(HEADERS.map((h) => [h, col(h)]))
  const missing = ['ngay', 'loai', 'so_tien'].filter((k) => idx[k]! < 0)
  if (missing.length) throw new Error(`Thiếu cột bắt buộc: ${missing.join(', ')}. Dòng đầu tiên phải là tên cột, giống tệp mẫu.`)

  const plan: ImportPlan = { fresh: [], duplicates: [], errors: [], newCategories: [], newWallets: [] }
  const cats = [...d.categories]
  const wallets = [...d.wallets]
  const findCat = (name: string, type: 'income' | 'expense') => {
    const f = fold(name)
    let c = cats.find((x) => x.type === type && fold(x.name) === f)
    if (!c) { c = { id: uid(), name, type }; cats.push(c); plan.newCategories.push(c) }
    return c.id
  }
  const findWallet = (name: string) => {
    const f = fold(name)
    let w = wallets.find((x) => fold(x.name) === f)
    if (!w) { w = { id: uid(), name, opening: 0 }; wallets.push(w); plan.newWallets.push(w) }
    return w.id
  }
  const ids = new Set(d.txs.map((t) => t.id))
  // Đếm số lần xuất hiện: hai ly cà phê giống hệt nhau trong cùng ngày là hợp lệ, không bị gộp nhầm
  const known = new Map<string, number>()
  for (const t of d.txs) known.set(fingerprint(t), (known.get(fingerprint(t)) ?? 0) + 1)

  rows.slice(1).forEach((r, i) => {
    const line = i + 2
    const at = (k: string) => (idx[k]! < 0 ? '' : unguard((r[idx[k]!] ?? '').trim()))
    const fail = (reason: string) => void plan.errors.push({ line, reason })
    const date = readDate(at('ngay'))
    if (!date) return fail(`ngày không hợp lệ "${at('ngay')}"`)
    if (date > now) return fail(`ngày ${at('ngay')} nằm trong tương lai`)
    const type = readType(at('loai'))
    if (!type) return fail(`loại phải là Thu, Chi hoặc Chuyển ví, đang là "${at('loai')}"`)
    const amount = parseAmount(at('so_tien'))
    if (!amount) return fail(`số tiền không hợp lệ "${at('so_tien')}"`)
    const from = at('vi')
    const to = at('vi_nhan')
    if (type === 'transfer' && (!from || !to || fold(from) === fold(to))) return fail('chuyển ví cần hai ví khác nhau')
    const m = METHODS.find((x) => fold(METHOD_LABEL[x]) === fold(at('phuong_thuc'))) ?? ('other' as Method)
    const id = at('ma')
    const tx: Tx = {
      id: id || uid(), type, amount, date,
      categoryId: type === 'transfer' ? null : findCat(at('danh_muc') || (type === 'income' ? 'Thu khác' : 'Chi khác'), type),
      walletId: from ? findWallet(from) : wallets[0]!.id,
      toWalletId: type === 'transfer' ? findWallet(to) : null,
      method: m, note: at('ghi_chu').slice(0, 1000), createdAt: new Date().toISOString(),
    }
    const fp = fingerprint(tx)
    const left = known.get(fp) ?? 0
    if (ids.has(tx.id)) plan.duplicates.push({ ...tx, id: uid() })
    else if (left > 0) { known.set(fp, left - 1); plan.duplicates.push({ ...tx, id: uid() }) }
    else { ids.add(tx.id); plan.fresh.push(tx) }
  })
  return plan
}
export const CSV_TEMPLATE = `\uFEFF${HEADERS.join(',')}\r\n`

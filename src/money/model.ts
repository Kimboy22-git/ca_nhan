import { isValidDate, type DateStr } from '../lib/date.ts'
import { createStore } from '../lib/store.ts'
import { isId, isObj, parseList, str, type Parsed } from '../lib/util.ts'
import { MAX_AMOUNT } from './format.ts'

export type TxType = 'income' | 'expense' | 'transfer'
export type Method = 'cash' | 'transfer' | 'card' | 'ewallet' | 'other'
/** amount luôn là số nguyên dương (đồng). Chiều tiền do `type` quyết định. */
export interface Tx { id: string; type: TxType; amount: number; date: DateStr; categoryId: string | null; walletId: string; toWalletId: string | null; method: Method; note: string; createdAt: string }
export interface Category { id: string; name: string; type: 'income' | 'expense' }
export interface Wallet { id: string; name: string; opening: number }
/** Giao dịch định kỳ. lastDate: ngày cuối đã sinh giao dịch, nhờ đó không bao giờ sinh trùng. */
export interface Recurring { id: string; type: 'income' | 'expense'; amount: number; categoryId: string; walletId: string; method: Method; note: string; freq: 'weekly' | 'monthly'; start: DateStr; lastDate: DateStr | null; active: boolean }
export type Budgets = Record<string, Record<string, number>>
export interface MoneyData { txs: Tx[]; categories: Category[]; wallets: Wallet[]; budgets: Budgets; recurring: Recurring[] }

export const TYPE_LABEL: Record<TxType, string> = { income: 'Thu', expense: 'Chi', transfer: 'Chuyển ví' }
export const METHOD_LABEL: Record<Method, string> = { cash: 'Tiền mặt', transfer: 'Chuyển khoản', card: 'Thẻ', ewallet: 'Ví điện tử', other: 'Khác' }
export const METHODS = Object.keys(METHOD_LABEL) as Method[]

const cat = (id: string, name: string, type: 'income' | 'expense'): Category => ({ id, name, type })
export const DEFAULT_CATEGORIES: Category[] = [
  cat('food', 'Ăn uống', 'expense'), cat('groceries', 'Đi chợ, siêu thị', 'expense'), cat('home', 'Nhà ở', 'expense'),
  cat('bills', 'Điện, nước, internet', 'expense'), cat('transport', 'Đi lại', 'expense'), cat('health', 'Sức khỏe', 'expense'),
  cat('shopping', 'Mua sắm', 'expense'), cat('education', 'Học tập', 'expense'), cat('fun', 'Giải trí', 'expense'),
  cat('family', 'Gia đình', 'expense'), cat('gift', 'Hiếu hỉ, quà tặng', 'expense'), cat('other-out', 'Chi khác', 'expense'),
  cat('salary', 'Lương', 'income'), cat('bonus', 'Thưởng', 'income'), cat('side', 'Thu nhập thêm', 'income'),
  cat('interest', 'Lãi, cổ tức', 'income'), cat('other-in', 'Thu khác', 'income'),
]
export const DEFAULT_WALLETS: Wallet[] = [
  { id: 'cash', name: 'Tiền mặt', opening: 0 },
  { id: 'bank', name: 'Tài khoản ngân hàng', opening: 0 },
]
export const emptyMoney = (): MoneyData => ({ txs: [], categories: DEFAULT_CATEGORIES, wallets: DEFAULT_WALLETS, budgets: {}, recurring: [] })

export const isAmount = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v > 0 && v <= MAX_AMOUNT
const method = (v: unknown): Method => (METHODS.includes(v as Method) ? (v as Method) : 'other')

export function parseMoney(raw: unknown): Parsed<MoneyData> {
  const issues: string[] = []
  if (!isObj(raw)) return { data: emptyMoney(), issues: ['sai định dạng'] }
  let categories = parseList<Category>(raw.categories, 'danh mục', issues, (o) => {
    const name = str(o.name, 80).trim()
    return name && (o.type === 'income' || o.type === 'expense') ? { id: o.id as string, name, type: o.type } : null
  })
  // Luôn cần ít nhất một danh mục mỗi loại để biểu mẫu hoạt động
  for (const type of ['income', 'expense'] as const) if (!categories.some((c) => c.type === type)) categories = [...categories, ...DEFAULT_CATEGORIES.filter((c) => c.type === type)]
  let wallets = parseList<Wallet>(raw.wallets, 'ví', issues, (o) => {
    const name = str(o.name, 80).trim()
    return name && (o.opening === undefined || Number.isSafeInteger(o.opening)) ? { id: o.id as string, name, opening: (o.opening as number | undefined) ?? 0 } : null
  })
  if (!wallets.length) wallets = DEFAULT_WALLETS
  const catType = new Map(categories.map((c) => [c.id, c.type]))
  const walletIds = new Set(wallets.map((w) => w.id))

  const txs = parseList<Tx>(raw.txs, 'giao dịch', issues, (o) => {
    if (!isAmount(o.amount) || !isValidDate(o.date) || !isId(o.walletId) || !walletIds.has(o.walletId)) return null
    const base = { id: o.id as string, amount: o.amount, date: o.date, walletId: o.walletId, method: method(o.method), note: str(o.note, 1000), createdAt: str(o.createdAt, 40) || new Date().toISOString() }
    if (o.type === 'transfer') return isId(o.toWalletId) && walletIds.has(o.toWalletId) && o.toWalletId !== o.walletId ? { ...base, type: 'transfer', categoryId: null, toWalletId: o.toWalletId } : null
    if ((o.type !== 'income' && o.type !== 'expense') || !isId(o.categoryId) || catType.get(o.categoryId) !== o.type) return null
    return { ...base, type: o.type, categoryId: o.categoryId, toWalletId: null }
  })
  const budgets: Budgets = {}
  if (isObj(raw.budgets)) {
    for (const [ym, limits] of Object.entries(raw.budgets)) {
      if (!isValidDate(`${ym}-01`) || !isObj(limits)) continue
      const entries = Object.entries(limits).filter(([c, v]) => catType.get(c) === 'expense' && isAmount(v)) as [string, number][]
      if (entries.length) budgets[ym] = Object.fromEntries(entries)
    }
  }
  const recurring = parseList<Recurring>(raw.recurring, 'giao dịch định kỳ', issues, (o) => {
    if ((o.type !== 'income' && o.type !== 'expense') || !isAmount(o.amount) || !isValidDate(o.start) || !isId(o.categoryId) || catType.get(o.categoryId) !== o.type || !isId(o.walletId) || !walletIds.has(o.walletId)) return null
    return { id: o.id as string, type: o.type, amount: o.amount, categoryId: o.categoryId, walletId: o.walletId, method: method(o.method), note: str(o.note, 1000), freq: o.freq === 'weekly' ? 'weekly' : 'monthly', start: o.start, lastDate: isValidDate(o.lastDate) ? o.lastDate : null, active: o.active !== false }
  })
  return { data: { txs, categories, wallets, budgets, recurring }, issues }
}
export const moneyStore = createStore('pu:money', emptyMoney, parseMoney)

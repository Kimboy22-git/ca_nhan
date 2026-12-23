import { today } from '../lib/date.ts'
import { runRecurring } from './calc.ts'
import type { ImportPlan } from './csv.ts'
import { moneyStore, type Category, type Recurring, type Tx, type Wallet } from './model.ts'

const upsert = <T extends { id: string }>(list: T[], item: T) => (list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item])

export const saveTx = (t: Tx) => moneyStore.set((d) => ({ ...d, txs: upsert(d.txs, t) }))
export const removeTx = (id: string) => moneyStore.set((d) => ({ ...d, txs: d.txs.filter((t) => t.id !== id) }))
export const saveCategory = (c: Category) => moneyStore.set((d) => ({ ...d, categories: upsert(d.categories, c) }))
export const saveWallet = (w: Wallet) => moneyStore.set((d) => ({ ...d, wallets: upsert(d.wallets, w) }))
export const removeWallet = (id: string) => moneyStore.set((d) => ({ ...d, wallets: d.wallets.filter((w) => w.id !== id) }))
export const removeCategory = (id: string) => moneyStore.set((d) => ({
  ...d,
  categories: d.categories.filter((c) => c.id !== id),
  budgets: Object.fromEntries(Object.entries(d.budgets).map(([ym, l]) => [ym, Object.fromEntries(Object.entries(l).filter(([c]) => c !== id))] as const).filter(([, l]) => Object.keys(l).length)),
}))
export const walletInUse = (id: string) => { const d = moneyStore.get(); return d.txs.some((t) => t.walletId === id || t.toWalletId === id) || d.recurring.some((r) => r.walletId === id) }
export const categoryInUse = (id: string) => { const d = moneyStore.get(); return d.txs.some((t) => t.categoryId === id) || d.recurring.some((r) => r.categoryId === id) }

export const setBudget = (ym: string, categoryId: string, limit: number | null) => moneyStore.set((d) => {
  const month = { ...d.budgets[ym] }
  if (limit === null) delete month[categoryId]
  else month[categoryId] = limit
  const budgets = { ...d.budgets, [ym]: month }
  if (!Object.keys(month).length) delete budgets[ym]
  return { ...d, budgets }
})
export const copyBudget = (from: string, to: string) => moneyStore.set((d) => ({ ...d, budgets: { ...d.budgets, [to]: { ...d.budgets[from], ...d.budgets[to] } } }))

export const saveRecurring = (r: Recurring) => moneyStore.set((d) => ({ ...d, recurring: upsert(d.recurring, r) }))
export const removeRecurring = (id: string) => moneyStore.set((d) => ({ ...d, recurring: d.recurring.filter((r) => r.id !== id) }))

/** Sinh các giao dịch định kỳ đã đến ngày. Gọi nhiều lần vẫn an toàn vì mã giao dịch được suy ra từ quy tắc và ngày. */
export function syncRecurring(): number {
  const d = moneyStore.get()
  const { added, recurring } = runRecurring(d.txs, d.recurring, today())
  if (recurring.some((r, i) => r !== d.recurring[i])) moneyStore.set({ ...d, txs: [...d.txs, ...added], recurring })
  return added.length
}

export function applyImport(plan: ImportPlan, withDuplicates: boolean) {
  const txs = withDuplicates ? [...plan.fresh, ...plan.duplicates] : plan.fresh
  const cats = new Set(txs.map((t) => t.categoryId))
  const wallets = new Set(txs.flatMap((t) => [t.walletId, t.toWalletId]))
  return moneyStore.set((d) => ({ ...d, txs: [...d.txs, ...txs], categories: [...d.categories, ...plan.newCategories.filter((c) => cats.has(c.id))], wallets: [...d.wallets, ...plan.newWallets.filter((w) => wallets.has(w.id))] }))
}

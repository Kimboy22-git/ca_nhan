import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, TrendingDown, TrendingUp } from 'lucide-react'
import { cx } from '../lib/util.ts'
import { useTxForm } from './form-context.ts'
import { pct, vnd } from './format.ts'
import { METHOD_LABEL, moneyStore, type Tx } from './model.ts'

export function useNames() {
  const { categories, wallets } = moneyStore.use()
  return { cat: (id: string | null) => categories.find((c) => c.id === id)?.name ?? 'Không rõ', wallet: (id: string | null) => wallets.find((w) => w.id === id)?.name ?? 'Không rõ' }
}
export function TxRow({ tx: t, showDate }: { tx: Tx; showDate?: string }) {
  const open = useTxForm()
  const n = useNames()
  const Icon = { income: ArrowDownLeft, expense: ArrowUpRight, transfer: ArrowLeftRight }[t.type]
  return (
    <li>
      <button type="button" onClick={() => open({ item: t })} className="flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition hover:bg-sunken">
        <span className={cx('grid size-10 shrink-0 place-items-center rounded-xl', t.type === 'income' ? 'bg-accent-soft text-accent' : 'bg-sunken text-ink-2')}><Icon size={18} aria-hidden /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{t.type === 'transfer' ? `${n.wallet(t.walletId)} sang ${n.wallet(t.toWalletId)}` : n.cat(t.categoryId)}</span>
          <span className="block truncate text-sm text-ink-3">{[showDate, t.note || (t.type === 'transfer' ? 'Chuyển ví' : `${n.wallet(t.walletId)}, ${METHOD_LABEL[t.method].toLowerCase()}`)].filter(Boolean).join(', ')}</span>
        </span>
        <span className={cx('num shrink-0 font-semibold', t.type === 'income' && 'text-good', t.type === 'transfer' && 'text-ink-3')}>{t.type === 'income' ? '+' : t.type === 'expense' ? '−' : ''}{vnd(t.amount)}</span>
      </button>
    </li>
  )
}
/** invert: với chi tiêu, tăng là tín hiệu cần chú ý. */
export function Delta({ value, invert, suffix }: { value: number | null; invert?: boolean; suffix: string }) {
  if (value === null) return <span className="text-sm text-ink-3">Chưa có dữ liệu {suffix} để so</span>
  const up = value > 0
  const flat = Math.abs(value) < 0.005
  const good = invert ? !up : up
  const Icon = up ? TrendingUp : TrendingDown
  return <span className={cx('num inline-flex items-center gap-1 text-sm font-medium', flat ? 'text-ink-3' : good ? 'text-good' : 'text-warn')}>{!flat && <Icon size={15} aria-hidden />}{flat ? 'Không đổi' : `${up ? 'Tăng' : 'Giảm'} ${pct(Math.abs(value))}`} so với {suffix}</span>
}
export function CategoryBars({ items, limit = 8 }: { items: { categoryId: string; amount: number; share: number; count: number }[]; limit?: number }) {
  const n = useNames()
  // Không gom nhóm nếu phần còn lại chỉ có đúng một danh mục
  const cut = items.length === limit + 1 ? items.length : limit
  const top = items.slice(0, cut)
  const rest = items.slice(cut)
  const max = items[0]?.amount ?? 1
  const rows = [...top.map((i) => ({ key: i.categoryId, name: n.cat(i.categoryId), ...i })), ...(rest.length ? [{ key: 'rest', name: `${rest.length} danh mục còn lại`, amount: rest.reduce((s, i) => s + i.amount, 0), share: rest.reduce((s, i) => s + i.share, 0), count: 0 }] : [])]
  return (
    <ul className="space-y-3.5">
      {rows.map((i) => (
        <li key={i.key} title={i.count ? `${i.count} giao dịch` : undefined}>
          <div className="mb-1 flex items-baseline justify-between gap-3"><span className="min-w-0 truncate font-medium">{i.name}</span><span className="num shrink-0 text-sm text-ink-2">{vnd(i.amount)} <span className="inline-block w-10 text-right text-ink-3">{pct(i.share)}</span></span></div>
          <div className="h-2 rounded-full bg-sunken dark:bg-line"><div className={cx('h-full rounded-full transition-[width] duration-500', i.key === 'rest' ? 'bg-ink-3' : 'bg-accent')} style={{ width: `${Math.max(1.5, Math.min(100, (i.amount / max) * 100))}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}

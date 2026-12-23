import { CircleAlert, Copy, PiggyBank, Plus, TriangleAlert } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { addMonths, fmtMonth, monthKey } from '../lib/date.ts'
import { useTitle, useToday } from '../lib/hooks.ts'
import { useFeedback } from '../ui/feedback-context.ts'
import { Bar, Button, Card, Chip, Empty, Field, FormActions, PageHeader, Sheet, Stepper } from '../ui/kit.tsx'
import { copyBudget, setBudget } from './actions.ts'
import { budgetStatus, byCategory, NEAR, periodRange } from './calc.ts'
import { parseAmount, pct, vnd } from './format.ts'
import { moneyStore } from './model.ts'
import { useNames } from './parts.tsx'
import { AmountInput, amountText } from './TxForm.tsx'

export function Budgets() {
  useTitle('Ngân sách: Money Mirror')
  const d = moneyStore.use()
  const n = useNames()
  const now = useToday()
  const { toast } = useFeedback()
  const [ym, setYm] = useState(monthKey(now))
  const [edit, setEdit] = useState<{ categoryId?: string } | null>(null)
  const b = budgetStatus(ym, d.txs, d.budgets)
  const prev = monthKey(addMonths(`${ym}-01`, -1))
  const canCopy = !!d.budgets[prev] && Object.keys(d.budgets[prev]).some((c) => !d.budgets[ym]?.[c])
  const unplanned = byCategory(d.txs, periodRange('month', `${ym}-01`)).filter((c) => !d.budgets[ym]?.[c.categoryId])
  const copy = () => { copyBudget(prev, ym); toast(`Đã chép ngân sách từ ${fmtMonth(prev).toLowerCase()}`) }
  return (
    <>
      <PageHeader title="Ngân sách" lead={`Thanh chuyển vàng khi đã dùng từ ${pct(NEAR)}, chuyển đỏ khi vượt giới hạn.`} actions={<Button icon={Plus} onClick={() => setEdit({})}>Đặt giới hạn</Button>} />
      <div className="mb-4 flex flex-wrap gap-2"><Stepper label={fmtMonth(ym)} prevLabel="Tháng trước" nextLabel="Tháng sau" onPrev={() => setYm(prev)} onNext={() => setYm(monthKey(addMonths(`${ym}-01`, 1)))} />{canCopy && b.items.length > 0 && <Button variant="soft" icon={Copy} onClick={copy}>Chép thêm từ tháng trước</Button>}</div>
      {!b.items.length ? (
        <Card><Empty icon={PiggyBank} title={`Chưa có ngân sách cho ${fmtMonth(ym).toLowerCase()}`} action={<><Button icon={Plus} onClick={() => setEdit({})}>Đặt giới hạn</Button>{canCopy && <Button variant="soft" icon={Copy} onClick={copy}>Chép từ tháng trước</Button>}</>}>Bắt đầu với một hai danh mục bạn hay chi quá tay. Không cần lập cho tất cả.</Empty></Card>
      ) : (
        <>
          <Card className="mb-4 sm:p-7">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div><p className="text-ink-2">{b.left >= 0 ? 'Còn được chi' : 'Đã vượt'}</p><p className={`num font-display text-4xl font-semibold ${b.left < 0 ? 'text-bad' : ''}`}>{vnd(Math.abs(b.left))}</p></div>
              <p className="num text-ink-2">Đã dùng {vnd(b.used)} trên {vnd(b.limit)}, {pct(b.ratio!)}</p>
            </div>
            <Bar className="mt-4 h-3" ratio={b.ratio!} label="Tổng ngân sách đã dùng" tone={b.level === 'over' ? 'bad' : b.level === 'near' ? 'warn' : 'accent'} />
          </Card>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {b.items.map((i) => (
              <li key={i.categoryId}>
                <button type="button" onClick={() => setEdit({ categoryId: i.categoryId })} className="block w-full rounded-[20px] border border-line bg-surface p-5 text-left shadow-card transition hover:border-accent">
                  <span className="flex items-center justify-between gap-2"><span className="truncate font-semibold">{n.cat(i.categoryId)}</span>{i.level === 'over' ? <Chip tone="bad"><CircleAlert size={13} aria-hidden />Vượt giới hạn</Chip> : i.level === 'near' ? <Chip tone="warn"><TriangleAlert size={13} aria-hidden />Sắp hết</Chip> : <span className="num text-sm text-ink-3">{pct(i.ratio)}</span>}</span>
                  <Bar className="my-3" ratio={i.ratio} label={`${n.cat(i.categoryId)} đã dùng`} tone={i.level === 'over' ? 'bad' : i.level === 'near' ? 'warn' : 'accent'} />
                  <span className="num flex justify-between gap-3 text-sm text-ink-2"><span>{vnd(i.used)} / {vnd(i.limit)}</span><span>{i.left >= 0 ? `Còn ${vnd(i.left)}` : `Vượt ${vnd(-i.left)}`}</span></span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {b.items.length > 0 && unplanned.length > 0 && (
        <Card className="mt-4"><h2 className="text-lg font-semibold">Chi ngoài ngân sách</h2><p className="mb-3 text-sm text-ink-3">Các danh mục này chưa có giới hạn nên không tính vào tỷ lệ ở trên.</p>
          <ul className="divide-y divide-line">{unplanned.map((c) => <li key={c.categoryId} className="flex items-center gap-3 py-2"><span className="min-w-0 flex-1 truncate font-medium">{n.cat(c.categoryId)}</span><span className="num text-sm text-ink-2">{vnd(c.amount)}</span><Button size="sm" variant="ghost" onClick={() => setEdit({ categoryId: c.categoryId })}>Đặt giới hạn</Button></li>)}</ul>
        </Card>
      )}
      {edit && <BudgetSheet ym={ym} categoryId={edit.categoryId} onClose={() => setEdit(null)} />}
    </>
  )
}

function BudgetSheet({ ym, categoryId, onClose }: { ym: string; categoryId?: string; onClose: () => void }) {
  const d = moneyStore.use()
  const { toast, confirm } = useFeedback()
  const month = d.budgets[ym] ?? {}
  const cats = d.categories.filter((c) => c.type === 'expense')
  const [cat, setCat] = useState(categoryId ?? cats.find((c) => !month[c.id])?.id ?? cats[0]!.id)
  const [text, setText] = useState(month[cat] ? amountText(month[cat]) : '')
  const [err, setErr] = useState<string>()
  const last = byCategory(d.txs, periodRange('month', addMonths(`${ym}-01`, -1))).find((c) => c.categoryId === cat)?.amount
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const n = parseAmount(text)
    if (!n) return setErr('Nhập giới hạn lớn hơn 0, ví dụ 3.000.000 hoặc 3tr.')
    setBudget(ym, cat, n)
    toast('Đã lưu giới hạn')
    onClose()
  }
  return (
    <Sheet title={`Giới hạn ${fmtMonth(ym).toLowerCase()}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Danh mục">{(p) => <select {...p} className="control" value={cat} onChange={(e) => { setCat(e.target.value); const v = month[e.target.value]; setText(v ? amountText(v) : '') }}>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}</Field>
        <Field label="Chi tối đa trong tháng" error={err} hint={last ? `Tháng trước bạn đã chi ${vnd(last)} cho danh mục này.` : undefined}>{(p) => <AmountInput {...p} autoFocus value={text} onChange={setText} />}</Field>
        <FormActions onCancel={onClose} submit="Lưu giới hạn" onDelete={month[cat] ? async () => { if (await confirm({ title: 'Bỏ giới hạn này?', body: 'Giao dịch của bạn không bị ảnh hưởng.', action: 'Bỏ giới hạn' })) { setBudget(ym, cat, null); toast('Đã bỏ giới hạn'); onClose() } } : undefined} />
      </form>
    </Sheet>
  )
}

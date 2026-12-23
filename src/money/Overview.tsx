import { CircleGauge, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { addMonths, fmtDayMonth, fmtMonth, monthKey } from '../lib/date.ts'
import { useTitle, useToday } from '../lib/hooks.ts'
import { cx } from '../lib/util.ts'
import { Bar, btn, Button, Card, CardTitle, Empty, PageHeader, Stepper } from '../ui/kit.tsx'
import { buckets, budgetStatus, byCategory, change, comparableRange, insights, periodRange, summarize } from './calc.ts'
import { FlowChart } from './Charts.tsx'
import { useTxForm } from './form-context.ts'
import { pct, signed, vnd } from './format.ts'
import { moneyStore } from './model.ts'
import { CategoryBars, Delta, TxRow } from './parts.tsx'

export const newestFirst = (a: { date: string; createdAt: string }, b: { date: string; createdAt: string }) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)

export function Overview() {
  useTitle('Money Mirror')
  const d = moneyStore.use()
  const now = useToday()
  const open = useTxForm()
  const [anchor, setAnchor] = useState(now)
  const ym = monthKey(anchor)
  const s = summarize(d.txs, periodRange('month', anchor))
  const prev = comparableRange('month', anchor, now)
  const p = summarize(d.txs, prev)
  const cats = byCategory(d.txs, periodRange('month', anchor))
  const b = budgetStatus(ym, d.txs, d.budgets)
  const flow = s.income + s.expense
  const vs = prev.partial ? `${fmtDayMonth(prev.start)} đến ${fmtDayMonth(prev.end)}` : fmtMonth(monthKey(prev.start)).toLowerCase()
  const notes = insights(d.txs, d.categories, 'month', anchor, now).slice(0, 3)

  if (!d.txs.length)
    return (
      <>
        <PageHeader title="Tiền của bạn đi đâu?" />
        <Card>
          <Empty icon={CircleGauge} title="Bắt đầu với một khoản bạn vừa chi" action={<><Button icon={Plus} onClick={() => open({ type: 'expense' })}>Thêm khoản chi</Button><Button variant="soft" onClick={() => open({ type: 'income' })}>Thêm khoản thu</Button><Link to="/money/transactions" className={btn('ghost')}>Nhập từ CSV</Link></>}>
            Ly cà phê sáng nay cũng được. Sau vài ngày, bạn sẽ thấy bức tranh chi tiêu của mình ở đây.
          </Empty>
          <ul className="mx-auto mt-2 max-w-md space-y-1.5 border-t border-line pt-5 text-sm text-ink-3">
            <li>Không kết nối ngân hàng, không hỏi mật khẩu.</li><li>Không gửi số liệu nào ra khỏi trình duyệt này.</li><li>Có sẵn hai ví với số dư 0 ₫. Bạn có thể đặt số dư ban đầu ở mục Ví.</li>
          </ul>
        </Card>
      </>
    )

  return (
    <>
      <PageHeader title={fmtMonth(ym)} actions={<Stepper label={fmtMonth(ym)} prevLabel="Tháng trước" nextLabel="Tháng sau" onPrev={() => setAnchor(addMonths(`${ym}-01`, -1))} onNext={() => { const n = addMonths(`${ym}-01`, 1); if (monthKey(n) <= monthKey(now)) setAnchor(monthKey(n) === monthKey(now) ? now : n) }} />} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <Card className="sm:p-7">
          <p className="text-ink-2">Thu chi ròng trong tháng</p>
          <p className={cx('num mt-1 font-display text-4xl font-semibold tracking-tight sm:text-5xl', s.net < 0 && 'text-warn')}>{signed(s.net)}</p>
          <div className="mt-6 flex h-3 gap-0.5 overflow-hidden rounded-full bg-sunken" aria-hidden>{flow > 0 && <><span className="bg-good transition-all duration-500" style={{ width: `${(s.income / flow) * 100}%` }} /><span className="bg-ink-2 transition-all duration-500" style={{ width: `${(s.expense / flow) * 100}%` }} /></>}</div>
          <dl className="mt-4 grid grid-cols-2 gap-4">
            <div><dt className="flex items-center gap-1.5 text-sm text-ink-3"><span className="size-2.5 rounded-[3px] bg-good" aria-hidden />Tổng thu</dt><dd className="num text-lg font-semibold sm:text-xl">{vnd(s.income)}</dd></div>
            <div><dt className="flex items-center gap-1.5 text-sm text-ink-3"><span className="size-2.5 rounded-[3px] bg-ink-2" aria-hidden />Tổng chi</dt><dd className="num text-lg font-semibold sm:text-xl">{vnd(s.expense)}</dd></div>
          </dl>
          <div className="mt-4 border-t border-line pt-4"><span className="text-sm text-ink-3">Chi tiêu: </span><Delta value={change(s.expense, p.expense)} invert suffix={vs} /></div>
        </Card>
        <Card className="flex flex-col">
          <CardTitle action={<Link to="/money/budgets" className={btn('ghost', 'sm')}>{b.items.length ? 'Điều chỉnh' : 'Mở ngân sách'}</Link>}>Ngân sách</CardTitle>
          {b.ratio === null ? <p className="text-ink-2">Đặt giới hạn cho một vài danh mục để biết mình còn được chi bao nhiêu.</p> : (
            <>
              <p className="num font-display text-3xl font-semibold">{pct(b.ratio)}</p>
              <p className="num text-sm text-ink-2">{b.left >= 0 ? `Còn ${vnd(b.left)} trong ${vnd(b.limit)}` : `Vượt ${vnd(-b.left)} so với ${vnd(b.limit)}`}</p>
              <Bar className="mt-3" ratio={b.ratio} label="Ngân sách đã dùng" tone={b.level === 'over' ? 'bad' : b.level === 'near' ? 'warn' : 'accent'} />
              <ul className="mt-4 space-y-1 text-sm">{b.items.filter((i) => i.level !== 'ok').slice(0, 3).map((i) => <li key={i.categoryId} className={i.level === 'over' ? 'text-bad' : 'text-warn'}>{d.categories.find((c) => c.id === i.categoryId)?.name}: {i.level === 'over' ? `vượt ${vnd(-i.left)}` : `còn ${vnd(i.left)}`}</li>)}</ul>
            </>
          )}
        </Card>
        <Card><CardTitle hint="Theo từng ngày trong tháng">Thu và chi</CardTitle><FlowChart data={buckets(d.txs, 'month', anchor)} title={`Thu chi theo ngày, ${fmtMonth(ym)}`} /></Card>
        <Card><CardTitle>Chi vào đâu</CardTitle>{cats.length ? <CategoryBars items={cats} limit={6} /> : <p className="text-ink-3">Tháng này chưa có khoản chi nào.</p>}</Card>
        <Card>
          <CardTitle action={<Link to="/money/transactions" className={btn('ghost', 'sm')}>Tất cả</Link>}>Giao dịch gần đây</CardTitle>
          <ul className="-mx-2">{[...d.txs].sort(newestFirst).slice(0, 6).map((t) => <TxRow key={t.id} tx={t} showDate={fmtDayMonth(t.date)} />)}</ul>
        </Card>
        <Card><CardTitle hint="Tính trực tiếp từ giao dịch của bạn">Nhận xét</CardTitle>{notes.length ? <ul className="space-y-3 text-ink-2">{notes.map((x) => <li key={x} className="border-l-2 border-accent pl-3">{x}</li>)}</ul> : <p className="text-ink-3">Chưa có giao dịch trong tháng này.</p>}</Card>
      </div>
    </>
  )
}

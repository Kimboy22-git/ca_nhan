import { ChartColumn } from 'lucide-react'
import { useState } from 'react'
import { fmtDate, fmtDayMonth, fmtLong, fmtMonth, monthKey } from '../lib/date.ts'
import { useTitle, useToday } from '../lib/hooks.ts'
import { cx } from '../lib/util.ts'
import { Button, Card, CardTitle, Empty, PageHeader, Segmented, Stepper } from '../ui/kit.tsx'
import { buckets, byCategory, change, comparableRange, insights, inRange, periodRange, shiftPeriod, summarize, type PeriodKind } from './calc.ts'
import { FlowChart } from './Charts.tsx'
import { useTxForm } from './form-context.ts'
import { pct, signed, vnd } from './format.ts'
import { moneyStore } from './model.ts'
import { CategoryBars, Delta, TxRow, useNames } from './parts.tsx'
import { newestFirst } from './Overview.tsx'

const NAME: Record<PeriodKind, string> = { day: 'ngày', week: 'tuần', month: 'tháng', year: 'năm' }
const label = (k: PeriodKind, d: string) => {
  const r = periodRange(k, d)
  return k === 'day' ? fmtDate(d) : k === 'week' ? `${fmtDayMonth(r.start)} đến ${fmtDayMonth(r.end)}` : k === 'month' ? fmtMonth(monthKey(d)) : `Năm ${d.slice(0, 4)}`
}

export function Reports() {
  useTitle('Báo cáo: Money Mirror')
  const d = moneyStore.use()
  const n = useNames()
  const now = useToday()
  const open = useTxForm()
  const [kind, setKind] = useState<PeriodKind>('month')
  const [anchor, setAnchor] = useState(now)
  const range = periodRange(kind, anchor)
  const prev = comparableRange(kind, anchor, now)
  const s = summarize(d.txs, range)
  const p = summarize(d.txs, prev)
  const cats = byCategory(d.txs, range)
  const before = new Map(byCategory(d.txs, prev).map((c) => [c.categoryId, c.amount]))
  const ids = [...new Set([...cats.map((c) => c.categoryId), ...before.keys()])]
  const cur = new Map(cats.map((c) => [c.categoryId, c.amount]))
  const notes = insights(d.txs, d.categories, kind, anchor, now)
  const vs = prev.partial ? (kind === 'year' ? 'cùng thời điểm năm trước' : `${fmtDayMonth(prev.start)} đến ${fmtDayMonth(prev.end)}`) : `${NAME[kind]} trước`
  const next = shiftPeriod(kind, anchor, 1)

  return (
    <>
      <PageHeader title="Báo cáo" actions={<Segmented label="Kỳ báo cáo" value={kind} onChange={(k) => { setKind(k); setAnchor(now) }} options={[{ value: 'day', label: 'Ngày' }, { value: 'week', label: 'Tuần' }, { value: 'month', label: 'Tháng' }, { value: 'year', label: 'Năm' }]} />} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Stepper label={label(kind, anchor)} prevLabel={`${NAME[kind]} trước`} nextLabel={`${NAME[kind]} sau`} onPrev={() => setAnchor(shiftPeriod(kind, anchor, -1))} onNext={() => { if (periodRange(kind, next).start <= now) setAnchor(inRange(now, periodRange(kind, next)) ? now : next) }} />
        {!inRange(now, range) && <Button variant="ghost" onClick={() => setAnchor(now)}>Về hiện tại</Button>}
        {kind === 'day' && <span className="text-ink-2">{fmtLong(anchor)}</span>}
      </div>
      {!s.count ? (
        <Card><Empty icon={ChartColumn} title={`Chưa có giao dịch trong ${NAME[kind]} này`} action={<Button onClick={() => open({})}>Thêm giao dịch</Button>}>Dùng mũi tên để xem kỳ khác, hoặc ghi thêm giao dịch.</Empty></Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          <Card className="lg:col-span-2">
            <dl className="grid grid-cols-1 gap-5 sm:grid-cols-3 sm:divide-x sm:divide-line">
              <div><dt className="text-ink-2">Tổng chi</dt><dd className="num font-display text-3xl font-semibold">{vnd(s.expense)}</dd><Delta value={change(s.expense, p.expense)} invert suffix={vs} /></div>
              <div className="sm:pl-5"><dt className="text-ink-2">Tổng thu</dt><dd className="num font-display text-3xl font-semibold">{vnd(s.income)}</dd><Delta value={change(s.income, p.income)} suffix={vs} /></div>
              <div className="sm:pl-5"><dt className="text-ink-2">Thu chi ròng</dt><dd className={cx('num font-display text-3xl font-semibold', s.net < 0 && 'text-warn')}>{signed(s.net)}</dd><span className="num text-sm text-ink-3">Kỳ so sánh: {signed(p.net)}</span></div>
            </dl>
          </Card>
          <Card><CardTitle hint={kind === 'day' ? 'Bảy ngày trong tuần chứa ngày này' : kind === 'year' ? 'Theo từng tháng' : 'Theo từng ngày'}>Xu hướng</CardTitle><FlowChart data={buckets(d.txs, kind === 'day' ? 'week' : kind, anchor)} title={`Thu chi ${label(kind, anchor)}`} keyLabel={kind === 'year' ? 'Tháng' : 'Ngày'} /></Card>
          <Card><CardTitle hint="Tính trực tiếp từ giao dịch của bạn">Nhận xét</CardTitle><ul className="space-y-3 text-ink-2">{notes.map((x) => <li key={x} className="border-l-2 border-accent pl-3">{x}</li>)}</ul></Card>
          <Card>
            <CardTitle hint={`So với ${vs}`}>So sánh từng danh mục</CardTitle>
            {ids.length ? (
              <div className="-mx-1 overflow-x-auto px-1">
                <table className="num w-full text-left max-sm:text-sm">
                  <thead className="text-sm text-ink-3"><tr><th className="pb-2 font-medium">Danh mục</th><th className="pb-2 text-right font-medium">Kỳ này</th><th className="pb-2 text-right font-medium max-sm:hidden">Kỳ trước</th><th className="pb-2 text-right font-medium">Thay đổi</th></tr></thead>
                  <tbody>{ids.map((id) => { const a = cur.get(id) ?? 0; const b = before.get(id) ?? 0; const c = change(a, b); return <tr key={id} className="border-t border-line"><td className="py-2 pr-2 font-medium">{n.cat(id)}</td><td className="py-2 text-right">{vnd(a)}</td><td className="py-2 text-right text-ink-3 max-sm:hidden">{vnd(b)}</td><td className={cx('py-2 text-right', c !== null && c > 0 ? 'text-warn' : 'text-ink-2')}>{c === null ? 'mới' : `${c > 0 ? '+' : c < 0 ? '−' : ''}${pct(Math.abs(c))}`}</td></tr> })}</tbody>
                </table>
              </div>
            ) : <p className="text-ink-3">Không có khoản chi để so sánh.</p>}
          </Card>
          <Card><CardTitle>Chi nhiều nhất</CardTitle>{cats.length ? <CategoryBars items={cats} /> : <p className="text-ink-3">Kỳ này chưa có khoản chi.</p>}</Card>
          <Card className="lg:col-span-2"><CardTitle>Khoản chi lớn nhất trong kỳ</CardTitle><ul className="-mx-2 grid grid-cols-1 md:grid-cols-2 md:gap-x-6">{d.txs.filter((t) => t.type === 'expense' && inRange(t.date, range)).sort((a, b) => b.amount - a.amount || newestFirst(a, b)).slice(0, 6).map((t) => <TxRow key={t.id} tx={t} showDate={fmtDayMonth(t.date)} />)}</ul></Card>
        </div>
      )}
    </>
  )
}

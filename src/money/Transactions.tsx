import { Download, FileUp, Pause, Play, Plus, ReceiptText, Repeat2, Search, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { addDays, fmtDate, fmtLong, today, WEEKDAYS_LONG, weekday } from '../lib/date.ts'
import { useTitle, useToday } from '../lib/hooks.ts'
import { download, matches } from '../lib/util.ts'
import { useFeedback } from '../ui/feedback-context.ts'
import { Button, Card, CardTitle, Empty, IconButton, PageHeader, Sheet } from '../ui/kit.tsx'
import { applyImport, removeRecurring, saveRecurring } from './actions.ts'
import { CSV_TEMPLATE, planImport, toCsv, type ImportPlan } from './csv.ts'
import { useTxForm } from './form-context.ts'
import { vnd } from './format.ts'
import { METHOD_LABEL, moneyStore, TYPE_LABEL, type Tx, type TxType } from './model.ts'
import { newestFirst } from './Overview.tsx'
import { TxRow, useNames } from './parts.tsx'

type Sort = 'new' | 'old' | 'big' | 'small'
const PAGE = 100
function groupByDate(list: Tx[]): [string, Tx[]][] {
  const m = new Map<string, Tx[]>()
  for (const t of list) m.set(t.date, [...(m.get(t.date) ?? []), t])
  return [...m]
}

export function Transactions() {
  useTitle('Giao dịch: Money Mirror')
  const d = moneyStore.use()
  const n = useNames()
  const now = useToday()
  const open = useTxForm()
  const { toast } = useFeedback()
  const [q, setQ] = useState('')
  const [type, setType] = useState<TxType | 'all'>('all')
  const [cat, setCat] = useState('')
  const [wallet, setWallet] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [sort, setSort] = useState<Sort>('new')
  const [shown, setShown] = useState(PAGE)
  const [plan, setPlan] = useState<ImportPlan | null>(null)
  const [withDup, setWithDup] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const file = useRef<HTMLInputElement>(null)

  const list = d.txs.filter((t) =>
    (type === 'all' || t.type === type) && (!cat || t.categoryId === cat) && (!wallet || t.walletId === wallet || t.toWalletId === wallet) &&
    (!from || t.date >= from) && (!to || t.date <= to) &&
    (!q || matches(q, t.note, t.categoryId ? n.cat(t.categoryId) : TYPE_LABEL.transfer, n.wallet(t.walletId), METHOD_LABEL[t.method], String(t.amount), vnd(t.amount), fmtDate(t.date))))
    .sort((a, b) => (sort === 'big' ? b.amount - a.amount : sort === 'small' ? a.amount - b.amount : sort === 'old' ? -newestFirst(a, b) : newestFirst(a, b)))
  const income = list.reduce((s, t) => s + (t.type === 'income' ? t.amount : 0), 0)
  const expense = list.reduce((s, t) => s + (t.type === 'expense' ? t.amount : 0), 0)
  const filtered = !!(q || type !== 'all' || cat || wallet || from || to)
  const clear = () => { setQ(''); setType('all'); setCat(''); setWallet(''); setFrom(''); setTo('') }
  const page = list.slice(0, shown)
  const groups = sort === 'new' || sort === 'old' ? groupByDate(page) : [['', page] as [string, Tx[]]]

  const load = async (f: File | undefined) => {
    if (!f) return
    setError(null)
    try {
      if (f.size > 10_000_000) throw new Error('Tệp quá lớn (trên 10 MB).')
      const p = planImport(await f.text(), moneyStore.get(), today())
      if (!p.fresh.length && !p.duplicates.length && !p.errors.length) throw new Error('Tệp không có dòng dữ liệu nào.')
      setWithDup(false)
      setPlan(p)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không đọc được tệp.')
    }
    if (file.current) file.current.value = ''
  }
  const total = plan ? plan.fresh.length + (withDup ? plan.duplicates.length : 0) : 0

  return (
    <>
      <PageHeader title="Giao dịch" actions={<>
        <Button variant="soft" icon={FileUp} onClick={() => file.current?.click()}>Nhập CSV</Button>
        <Button variant="soft" icon={Download} disabled={!list.length} onClick={() => { download(`giao-dich-${now}.csv`, toCsv(list, d), 'text/csv;charset=utf-8'); toast(`Đã xuất ${list.length} giao dịch`) }}>Xuất CSV</Button>
        <input ref={file} type="file" accept=".csv,text/csv" className="hidden" aria-label="Chọn tệp CSV" onChange={(e) => void load(e.target.files?.[0])} />
      </>} />
      {error && <p role="alert" className="mb-4 rounded-xl bg-bad-soft px-4 py-3 text-bad">{error} <button type="button" className="font-semibold underline" onClick={() => download('mau-giao-dich.csv', CSV_TEMPLATE, 'text/csv;charset=utf-8')}>Tải tệp mẫu</button></p>}

      {!d.txs.length ? (
        <Card><Empty icon={ReceiptText} title="Chưa có giao dịch nào" action={<><Button icon={Plus} onClick={() => open({})}>Thêm giao dịch</Button><Button variant="soft" onClick={() => download('mau-giao-dich.csv', CSV_TEMPLATE, 'text/csv;charset=utf-8')}>Tải tệp CSV mẫu</Button></>}>Thêm từng khoản, hoặc nhập hàng loạt từ tệp CSV. Bạn sẽ được xem trước rồi mới lưu.</Empty></Card>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-4">
            <label className="relative col-span-2"><span className="sr-only">Tìm giao dịch</span><Search size={17} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3" aria-hidden /><input type="search" className="control pl-10" placeholder="Tìm ghi chú, danh mục, số tiền" value={q} onChange={(e) => setQ(e.target.value)} /></label>
            <select aria-label="Lọc theo loại" className="control" value={type} onChange={(e) => { setType(e.target.value as typeof type); setCat('') }}><option value="all">Mọi loại</option>{Object.entries(TYPE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            <select aria-label="Sắp xếp" className="control" value={sort} onChange={(e) => setSort(e.target.value as Sort)}><option value="new">Mới nhất trước</option><option value="old">Cũ nhất trước</option><option value="big">Số tiền giảm dần</option><option value="small">Số tiền tăng dần</option></select>
            <select aria-label="Lọc theo danh mục" className="control" value={cat} disabled={type === 'transfer'} onChange={(e) => setCat(e.target.value)}><option value="">Mọi danh mục</option>{d.categories.filter((c) => type === 'all' || c.type === type).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <select aria-label="Lọc theo ví" className="control" value={wallet} onChange={(e) => setWallet(e.target.value)}><option value="">Mọi ví</option>{d.wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select>
            <label className="flex min-w-0 items-center gap-2 text-sm text-ink-3">Từ<input type="date" aria-label="Từ ngày" className="control min-w-0 flex-1" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label>
            <label className="flex min-w-0 items-center gap-2 text-sm text-ink-3">Đến<input type="date" aria-label="Đến ngày" className="control min-w-0 flex-1" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></label>
          </div>
          <Card className="px-3 sm:px-5">
            <p className="num mb-2 flex flex-wrap gap-x-5 gap-y-1 px-2 text-sm text-ink-2"><span>{list.length} giao dịch</span><span>Thu: {vnd(income)}</span><span>Chi: {vnd(expense)}</span>{filtered && <button type="button" className="ml-auto font-medium text-accent" onClick={clear}>Xóa bộ lọc</button>}</p>
            {!list.length && <Empty icon={Search} title="Không có giao dịch nào khớp" action={<Button variant="soft" onClick={clear}>Xóa bộ lọc</Button>}>Thử mở rộng khoảng ngày hoặc bỏ bớt điều kiện.</Empty>}
            {groups.map(([date, items]) => (
              <section key={date || 'all'}>
                {date && <h2 className="mt-4 mb-1 border-b border-line px-2 pb-1.5 font-sans text-sm font-medium text-ink-3">{fmtLong(date)}, {date.slice(0, 4)}</h2>}
                <ul>{items.map((t) => <TxRow key={t.id} tx={t} showDate={date ? undefined : fmtDate(t.date)} />)}</ul>
              </section>
            ))}
            {list.length > shown && <div className="mt-3 text-center"><Button variant="soft" onClick={() => setShown(shown + PAGE)}>Xem thêm {Math.min(PAGE, list.length - shown)} giao dịch</Button></div>}
          </Card>
        </>
      )}
      <RecurringList />

      {plan && (
        <Sheet title="Kiểm tra trước khi nhập" onClose={() => setPlan(null)}>
          <dl className="num grid grid-cols-3 gap-2 text-center">
            {[['Mới', plan.fresh.length, 'text-good'], ['Nghi trùng', plan.duplicates.length, 'text-warn'], ['Lỗi', plan.errors.length, 'text-bad']].map(([l, v, c]) => <div key={l} className="rounded-2xl bg-sunken py-3"><dd className={`font-display text-2xl font-semibold ${v ? c : 'text-ink-3'}`}>{v}</dd><dt className="text-sm text-ink-2">{l}</dt></div>)}
          </dl>
          {plan.fresh.length > 0 && <div className="mt-4"><p className="mb-1 text-sm text-ink-3">Vài dòng đầu tiên</p><ul className="divide-y divide-line text-sm">{plan.fresh.slice(0, 4).map((t) => <li key={t.id} className="num flex justify-between gap-3 py-2"><span className="min-w-0 truncate">{fmtDate(t.date)} {TYPE_LABEL[t.type]} {t.note}</span><span className="shrink-0 font-medium">{vnd(t.amount)}</span></li>)}</ul></div>}
          {(plan.newCategories.length > 0 || plan.newWallets.length > 0) && <p className="mt-3 text-sm text-ink-2">Sẽ tạo thêm nếu cần: {[...plan.newCategories.map((c) => `danh mục “${c.name}”`), ...plan.newWallets.map((w) => `ví “${w.name}”`)].join(', ')}.</p>}
          {plan.errors.length > 0 && <div className="mt-4 rounded-xl bg-bad-soft px-4 py-3 text-sm text-bad"><p className="font-semibold">Các dòng lỗi sẽ không được nhập:</p><ul className="mt-1 max-h-36 overflow-auto">{plan.errors.slice(0, 50).map((e) => <li key={e.line}>Dòng {e.line}: {e.reason}</li>)}</ul></div>}
          {plan.duplicates.length > 0 && <label className="mt-4 flex items-start gap-3 text-ink-2"><input type="checkbox" className="mt-1 size-5 accent-[var(--accent)]" checked={withDup} onChange={(e) => setWithDup(e.target.checked)} />Vẫn nhập {plan.duplicates.length} dòng nghi trùng với giao dịch đã có</label>}
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="soft" onClick={() => setPlan(null)}>Hủy</Button>
            <Button disabled={!total} onClick={() => { applyImport(plan, withDup); setPlan(null); toast(`Đã nhập ${total} giao dịch`) }}>Nhập {total} giao dịch</Button>
          </div>
        </Sheet>
      )}
    </>
  )
}

function RecurringList() {
  const { recurring } = moneyStore.use()
  const n = useNames()
  const { toast, confirm } = useFeedback()
  if (!recurring.length) return null
  return (
    <Card className="mt-4">
      <CardTitle hint="Tự ghi khi đến ngày và bạn mở ứng dụng. Mỗi kỳ chỉ ghi đúng một lần.">Khoản định kỳ</CardTitle>
      <ul className="divide-y divide-line">
        {recurring.map((r) => (
          <li key={r.id} className="flex items-center gap-3 py-3">
            <Repeat2 size={18} className={r.active ? 'text-accent' : 'text-ink-3'} aria-hidden />
            <div className="min-w-0 flex-1"><p className="truncate font-medium">{n.cat(r.categoryId)}{r.note && `, ${r.note}`}</p><p className="num text-sm text-ink-3">{TYPE_LABEL[r.type]} {vnd(r.amount)}, {r.freq === 'weekly' ? `${WEEKDAYS_LONG[weekday(r.start)]} hằng tuần` : `ngày ${Number(r.start.slice(8))} hằng tháng`}{!r.active && ', đang tạm dừng'}</p></div>
            <IconButton label={r.active ? 'Tạm dừng' : 'Tiếp tục'} icon={r.active ? Pause : Play} onClick={() => {
              // Khi bật lại, bỏ qua các kỳ rơi vào thời gian tạm dừng
              const y = addDays(today(), -1)
              saveRecurring({ ...r, active: !r.active, lastDate: r.active || (r.lastDate && r.lastDate > y) ? r.lastDate : y })
              toast(r.active ? 'Đã tạm dừng khoản định kỳ' : 'Khoản định kỳ sẽ ghi tiếp từ hôm nay')
            }} />
            <IconButton label="Xóa khoản định kỳ" icon={Trash2} onClick={async () => { if (await confirm({ title: 'Xóa khoản định kỳ?', body: 'Các giao dịch đã ghi trước đây vẫn được giữ nguyên.', action: 'Xóa' })) { removeRecurring(r.id); toast('Đã xóa khoản định kỳ') } }} />
          </li>
        ))}
      </ul>
    </Card>
  )
}

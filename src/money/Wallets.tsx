import { ArrowLeftRight, Pencil, Plus, Trash2, WalletMinimal } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTitle } from '../lib/hooks.ts'
import { fold, uid } from '../lib/util.ts'
import { useFeedback } from '../ui/feedback-context.ts'
import { Button, Card, CardTitle, Field, FormActions, IconButton, PageHeader, Segmented, Sheet } from '../ui/kit.tsx'
import { categoryInUse, removeCategory, removeWallet, saveCategory, saveWallet, walletInUse } from './actions.ts'
import { walletBalance } from './calc.ts'
import { useTxForm } from './form-context.ts'
import { parseAmount, vnd } from './format.ts'
import { moneyStore, type Category, type Wallet } from './model.ts'
import { AmountInput, amountText } from './TxForm.tsx'

export function Wallets() {
  useTitle('Ví: Money Mirror')
  const d = moneyStore.use()
  const open = useTxForm()
  const { toast, confirm } = useFeedback()
  const [wallet, setWallet] = useState<{ item?: Wallet } | null>(null)
  const [cat, setCat] = useState<{ item?: Category } | null>(null)
  const [type, setType] = useState<'expense' | 'income'>('expense')
  const total = d.wallets.reduce((s, w) => s + walletBalance(w, d.txs), 0)
  return (
    <>
      <PageHeader title="Ví và danh mục" actions={<><Button variant="soft" icon={ArrowLeftRight} disabled={d.wallets.length < 2} onClick={() => open({ type: 'transfer' })}>Chuyển ví</Button><Button icon={Plus} onClick={() => setWallet({})}>Thêm ví</Button></>} />
      <Card className="mb-4">
        <CardTitle hint={`Tổng số dư: ${vnd(total)}`}>Số dư từng ví</CardTitle>
        <ul className="divide-y divide-line">
          {d.wallets.map((w) => {
            const bal = walletBalance(w, d.txs)
            return (
              <li key={w.id} className="flex items-center gap-3 py-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent"><WalletMinimal size={19} aria-hidden /></span>
                <div className="min-w-0 flex-1"><p className="truncate font-medium">{w.name}</p><p className="num text-sm text-ink-3">Ban đầu {vnd(w.opening)}</p></div>
                <span className={`num font-semibold ${bal < 0 ? 'text-bad' : ''}`}>{vnd(bal)}</span>
                <IconButton label={`Sửa ví ${w.name}`} icon={Pencil} size={16} onClick={() => setWallet({ item: w })} />
              </li>
            )
          })}
        </ul>
      </Card>
      <Card className="mb-4">
        <CardTitle action={<Button size="sm" variant="ghost" icon={Plus} onClick={() => setCat({})}>Thêm danh mục</Button>}>Danh mục</CardTitle>
        <Segmented label="Loại danh mục" value={type} onChange={setType} options={[{ value: 'expense', label: 'Chi' }, { value: 'income', label: 'Thu' }]} />
        <ul className="mt-3 flex flex-wrap gap-2">
          {d.categories.filter((c) => c.type === type).map((c) => (
            <li key={c.id} className="flex items-center rounded-xl border border-line pl-3">
              <span className="font-medium">{c.name}</span>
              <IconButton label={`Đổi tên ${c.name}`} icon={Pencil} size={14} className="size-9" onClick={() => setCat({ item: c })} />
              <IconButton label={`Xóa ${c.name}`} icon={Trash2} size={14} className="-ml-2 size-9" onClick={async () => {
                if (categoryInUse(c.id)) return toast(`“${c.name}” đang có giao dịch. Hãy đổi danh mục của các giao dịch đó trước.`, true)
                if (d.categories.filter((x) => x.type === c.type).length === 1) return toast('Cần giữ lại ít nhất một danh mục.', true)
                if (await confirm({ title: `Xóa danh mục “${c.name}”?`, body: 'Giới hạn ngân sách của danh mục này cũng bị bỏ.', action: 'Xóa' })) { removeCategory(c.id); toast('Đã xóa danh mục') }
              }} />
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <CardTitle>Các con số được tính thế nào</CardTitle>
        <dl className="grid grid-cols-1 gap-4 text-ink-2 md:grid-cols-2">
          <div><dt className="font-semibold text-ink">Thu chi ròng</dt><dd>Tổng thu trừ tổng chi của các giao dịch có ngày nằm trong kỳ.</dd></div>
          <div><dt className="font-semibold text-ink">Số dư ví</dt><dd>Số dư ban đầu + thu − chi − chuyển đi + chuyển đến.</dd></div>
          <div><dt className="font-semibold text-ink">Chuyển ví</dt><dd>Không tính là thu hay chi. Rút 2 triệu từ ngân hàng chỉ đổi chỗ tiền, không làm bạn tiêu thêm 2 triệu.</dd></div>
          <div><dt className="font-semibold text-ink">So với kỳ trước</dt><dd>Nếu kỳ này chưa hết, chỉ so với đúng số ngày tương ứng của kỳ trước.</dd></div>
        </dl>
      </Card>
      {wallet && <WalletSheet item={wallet.item} onClose={() => setWallet(null)} />}
      {cat && <CategorySheet item={cat.item} type={type} onClose={() => setCat(null)} />}
    </>
  )
}

function WalletSheet({ item, onClose }: { item?: Wallet; onClose: () => void }) {
  const d = moneyStore.use()
  const { toast, confirm } = useFeedback()
  const [name, setName] = useState(item?.name ?? '')
  const [neg, setNeg] = useState((item?.opening ?? 0) < 0)
  const [opening, setOpening] = useState(item ? amountText(Math.abs(item.opening)) : '')
  const [err, setErr] = useState<{ name?: string; opening?: string }>({})
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const n = opening.trim() === '' ? 0 : parseAmount(opening)
    const bad = {
      name: !name.trim() ? 'Hãy đặt tên cho ví.' : d.wallets.some((w) => w.id !== item?.id && fold(w.name) === fold(name.trim())) ? 'Đã có ví tên này.' : undefined,
      opening: n === null ? 'Số tiền chưa đúng.' : undefined,
    }
    setErr(bad)
    if (bad.name || bad.opening || n === null) return
    saveWallet({ id: item?.id ?? uid(), name: name.trim(), opening: neg && n ? -n : n })
    toast(item ? 'Đã lưu ví' : 'Đã thêm ví')
    onClose()
  }
  const del = item && (async () => {
    if (walletInUse(item.id)) return setErr({ name: 'Ví này đang có giao dịch nên chưa thể xóa.' })
    if (d.wallets.length === 1) return setErr({ name: 'Cần giữ lại ít nhất một ví.' })
    if (await confirm({ title: `Xóa ví “${item.name}”?`, body: 'Ví này chưa có giao dịch nào.', action: 'Xóa' })) { removeWallet(item.id); toast('Đã xóa ví'); onClose() }
  })
  return (
    <Sheet title={item ? 'Sửa ví' : 'Thêm ví'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Tên ví" error={err.name}>{(p) => <input {...p} autoFocus className="control" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <Field label="Số dư ban đầu" error={err.opening} hint="Số tiền có trong ví trước giao dịch đầu tiên bạn ghi.">{(p) => <AmountInput {...p} value={opening} onChange={setOpening} placeholder="0" />}</Field>
        <label className="flex items-center gap-3 text-ink-2"><input type="checkbox" className="size-5 accent-[var(--accent)]" checked={neg} onChange={(e) => setNeg(e.target.checked)} />Đây là số đang nợ (thẻ tín dụng)</label>
        <FormActions onCancel={onClose} onDelete={del} submit={item ? 'Lưu ví' : 'Thêm ví'} />
      </form>
    </Sheet>
  )
}
function CategorySheet({ item, type, onClose }: { item?: Category; type: 'income' | 'expense'; onClose: () => void }) {
  const d = moneyStore.use()
  const { toast } = useFeedback()
  const [name, setName] = useState(item?.name ?? '')
  const [err, setErr] = useState<string>()
  const t = item?.type ?? type
  return (
    <Sheet title={item ? 'Đổi tên danh mục' : `Thêm danh mục ${t === 'income' ? 'thu' : 'chi'}`} onClose={onClose}>
      <form className="space-y-4" noValidate onSubmit={(e) => {
        e.preventDefault()
        const v = name.trim()
        if (!v) return setErr('Hãy nhập tên danh mục.')
        if (d.categories.some((c) => c.id !== item?.id && c.type === t && fold(c.name) === fold(v))) return setErr('Đã có danh mục tên này.')
        saveCategory({ id: item?.id ?? uid(), name: v, type: t })
        toast(item ? 'Đã đổi tên danh mục' : 'Đã thêm danh mục')
        onClose()
      }}>
        <Field label="Tên danh mục" error={err}>{(p) => <input {...p} autoFocus className="control" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <FormActions onCancel={onClose} submit={item ? 'Lưu tên' : 'Thêm danh mục'} />
      </form>
    </Sheet>
  )
}

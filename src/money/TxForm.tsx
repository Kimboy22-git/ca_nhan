import { useState, type ComponentProps, type FormEvent } from 'react'
import { isValidDate, today } from '../lib/date.ts'
import { uid } from '../lib/util.ts'
import { useFeedback } from '../ui/feedback-context.ts'
import { Field, FormActions, Segmented, Sheet } from '../ui/kit.tsx'
import { removeTx, saveRecurring, saveTx, syncRecurring } from './actions.ts'
import { fingerprint } from './calc.ts'
import type { TxFormState } from './form-context.ts'
import { parseAmount, vnd } from './format.ts'
import { METHOD_LABEL, METHODS, moneyStore, type Method, type Tx, type TxType } from './model.ts'

/** Ô nhập tiền: tự thêm dấu chấm hàng nghìn, hiểu cả "50k" và "1,5tr". */
export function AmountInput({ value, onChange, ...p }: Omit<ComponentProps<'input'>, 'value' | 'onChange'> & { value: string; onChange: (v: string) => void }) {
  return <input {...p} inputMode="text" autoComplete="off" className="control num" value={value} onChange={(e) => {
    const raw = e.target.value
    const digits = raw.replace(/\./g, '')
    onChange(/^\d{1,13}$/.test(digits) && /^[\d.]*$/.test(raw) ? new Intl.NumberFormat('vi-VN').format(Number(digits)) : raw)
  }} />
}
export const amountText = (n: number) => new Intl.NumberFormat('vi-VN').format(n)

export function TxSheet({ form: { item, type: preset }, onClose }: { form: TxFormState; onClose: () => void }) {
  const d = moneyStore.use()
  const { toast, confirm } = useFeedback()
  const [type, setType] = useState<TxType>(item?.type ?? preset ?? 'expense')
  const [amount, setAmount] = useState(item ? amountText(item.amount) : '')
  const [date, setDate] = useState(item?.date ?? today())
  const [cat, setCat] = useState(item?.categoryId ?? '')
  const [wallet, setWallet] = useState(item?.walletId ?? d.wallets[0]!.id)
  const [to, setTo] = useState(item?.toWalletId ?? d.wallets.find((w) => w.id !== wallet)?.id ?? '')
  const [method, setMethod] = useState<Method>(item?.method ?? 'cash')
  const [note, setNote] = useState(item?.note ?? '')
  const [repeat, setRepeat] = useState<'none' | 'weekly' | 'monthly'>('none')
  const [err, setErr] = useState<Record<string, string | undefined>>({})
  const [warned, setWarned] = useState<string | null>(null)

  const cats = d.categories.filter((c) => c.type === type)
  const parsed = parseAmount(amount)
  const plain = amount.replace(/\./g, '') === String(parsed)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const bad = {
      amount: !parsed ? 'Nhập số tiền lớn hơn 0, ví dụ 45.000 hoặc 45k.' : undefined,
      date: !isValidDate(date) ? 'Hãy chọn ngày hợp lệ.' : date > today() ? 'Ngày này chưa tới. Chỉ ghi khoản đã xảy ra để số dư luôn đúng.' : undefined,
      cat: type !== 'transfer' && !cats.some((c) => c.id === cat) ? 'Hãy chọn danh mục.' : undefined,
      to: type === 'transfer' && (!to || to === wallet) ? 'Hãy chọn một ví khác để chuyển đến.' : undefined,
    }
    setErr(bad)
    if (Object.values(bad).some(Boolean) || !parsed) return
    if (!item && repeat !== 'none' && type !== 'transfer') {
      saveRecurring({ id: uid(), type, amount: parsed, categoryId: cat, walletId: wallet, method, note: note.trim(), freq: repeat, start: date, lastDate: null, active: true })
      const n = syncRecurring()
      toast(`Đã tạo khoản định kỳ và ghi ${n} giao dịch`)
      return onClose()
    }
    const tx: Tx = { id: item?.id ?? uid(), type, amount: parsed, date, categoryId: type === 'transfer' ? null : cat, walletId: wallet, toWalletId: type === 'transfer' ? to : null, method: type === 'transfer' ? 'transfer' : method, note: note.trim(), createdAt: item?.createdAt ?? new Date().toISOString() }
    const fp = fingerprint(tx)
    if (warned !== fp && d.txs.some((t) => t.id !== tx.id && fingerprint(t) === fp)) return setWarned(fp)
    saveTx(tx)
    toast(item ? 'Đã lưu giao dịch' : `Đã ghi ${{ income: 'khoản thu', expense: 'khoản chi', transfer: 'chuyển ví' }[type]} ${vnd(parsed)}`)
    onClose()
  }
  const del = item && (async () => {
    if (await confirm({ title: 'Xóa giao dịch này?', body: `${vnd(item.amount)}${item.note ? `, “${item.note}”` : ''}. Báo cáo và số dư ví sẽ được tính lại.`, action: 'Xóa' })) {
      removeTx(item.id)
      toast('Đã xóa giao dịch')
      onClose()
    }
  })

  return (
    <Sheet title={item ? 'Sửa giao dịch' : 'Thêm giao dịch'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Segmented full label="Loại giao dịch" value={type} onChange={(t) => { setType(t); setErr({}) }} options={[{ value: 'expense', label: 'Chi' }, { value: 'income', label: 'Thu' }, { value: 'transfer', label: 'Chuyển ví' }]} />
        <Field label="Số tiền" error={err.amount} hint={parsed && !plain ? `= ${vnd(parsed)}` : 'Gõ nhanh được: 45k, 1,5tr'}>{(p) => <AmountInput {...p} autoFocus value={amount} onChange={setAmount} placeholder="0" style={{ fontSize: 22, fontWeight: 600 }} />}</Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {type !== 'transfer' && <Field label="Danh mục" error={err.cat}>{(p) => <select {...p} className="control" value={cats.some((c) => c.id === cat) ? cat : ''} onChange={(e) => setCat(e.target.value)}><option value="" disabled>Chọn danh mục</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}</Field>}
          <Field label="Ngày giao dịch" error={err.date}>{(p) => <input {...p} type="date" className="control" max={today()} value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
          <Field label={type === 'transfer' ? 'Từ ví' : 'Ví'}>{(p) => <select {...p} className="control" value={wallet} onChange={(e) => setWallet(e.target.value)}>{d.wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select>}</Field>
          {type === 'transfer'
            ? <Field label="Đến ví" error={err.to}>{(p) => <select {...p} className="control" value={to} onChange={(e) => setTo(e.target.value)}><option value="" disabled>Chọn ví</option>{d.wallets.filter((w) => w.id !== wallet).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select>}</Field>
            : <Field label="Phương thức">{(p) => <select {...p} className="control" value={method} onChange={(e) => setMethod(e.target.value as Method)}>{METHODS.map((m) => <option key={m} value={m}>{METHOD_LABEL[m]}</option>)}</select>}</Field>}
          {!item && type !== 'transfer' && <Field label="Lặp lại" hint={repeat === 'none' ? undefined : 'Tự ghi khi đến ngày và bạn mở ứng dụng.'} className="sm:col-span-2">{(p) => <select {...p} className="control" value={repeat} onChange={(e) => setRepeat(e.target.value as typeof repeat)}><option value="none">Không lặp lại</option><option value="weekly">Hằng tuần</option><option value="monthly">Hằng tháng</option></select>}</Field>}
        </div>
        <Field label="Ghi chú">{(p) => <input {...p} className="control" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
        {warned && <p role="alert" className="rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn">Đã có một giao dịch giống hệt trong cùng ngày. Nếu đây là khoản khác, bấm nút lần nữa để vẫn lưu.</p>}
        <FormActions onCancel={onClose} onDelete={del} submit={warned ? 'Vẫn lưu' : item ? 'Lưu thay đổi' : 'Thêm giao dịch'} />
      </form>
    </Sheet>
  )
}

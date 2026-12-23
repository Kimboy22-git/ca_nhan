import { useState } from 'react'
import { addMonths, fmtMonth, monthKey } from '../lib/date.ts'
import { useTitle, useToday } from '../lib/hooks.ts'
import { Bar, Card, CardTitle, Field, PageHeader, Segmented } from '../ui/kit.tsx'
import { monthlyNeeded, monthsToGoal, summarize, periodRange } from './calc.ts'
import { parseAmount, vnd } from './format.ts'
import { moneyStore } from './model.ts'
import { AmountInput } from './TxForm.tsx'

const duration = (m: number) => { const y = Math.floor(m / 12); const r = m % 12; return [y && `${y} năm`, (r || !y) && `${r} tháng`].filter(Boolean).join(' ') }

export function Tools() {
  useTitle('Công cụ: Money Mirror')
  const now = useToday()
  const { txs } = moneyStore.use()
  const [mode, setMode] = useState<'monthly' | 'time'>('monthly')
  const [target, setTarget] = useState('')
  const [current, setCurrent] = useState('')
  const [months, setMonths] = useState('12')
  const [monthly, setMonthly] = useState('')
  const [rate, setRate] = useState('0')

  const T = parseAmount(target)
  const C = current.trim() === '' ? 0 : parseAmount(current)
  const M = /^\d{1,4}$/.test(months.trim()) ? Number(months) : 0
  const P = parseAmount(monthly)
  const R = /^\d{1,2}([.,]\d{1,2})?$/.test(rate.trim()) ? Number(rate.replace(',', '.')) : null
  const rateErr = R === null || R > 50 ? 'Nhập từ 0 đến 50, ví dụ 5,5.' : null
  const ready = !!T && C !== null && !rateErr
  const need = ready && M > 0 && M <= 1200 ? monthlyNeeded(T, C, M, R!) : null
  const time = ready && P ? monthsToGoal(T, C, P, R!) : null
  // Thu chi ròng trung bình 3 tháng đã kết thúc gần nhất, chỉ hiện khi đủ dữ liệu
  const past = [1, 2, 3].map((k) => summarize(txs, periodRange('month', addMonths(now, -k))))
  const avg = past.every((p) => p.count > 0) ? Math.round(past.reduce((s, p) => s + p.net, 0) / 3) : null

  return (
    <>
      <PageHeader title="Máy tính tiết kiệm" lead="Biết cần để dành bao nhiêu mỗi tháng, hoặc bao lâu nữa thì đủ." />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <Card className="space-y-4">
          <Segmented full label="Bạn muốn tính gì" value={mode} onChange={setMode} options={[{ value: 'monthly', label: 'Cần bao nhiêu' }, { value: 'time', label: 'Mất bao lâu' }]} />
          <Field label="Số tiền mục tiêu" error={target && !T ? 'Nhập số tiền lớn hơn 0.' : null}>{(p) => <AmountInput {...p} value={target} onChange={setTarget} placeholder="Ví dụ 50.000.000 hoặc 50tr" />}</Field>
          <Field label="Đã có sẵn" error={C === null ? 'Số tiền chưa đúng.' : null}>{(p) => <AmountInput {...p} value={current} onChange={setCurrent} placeholder="0" />}</Field>
          {mode === 'monthly'
            ? <Field label="Trong bao nhiêu tháng" error={M < 1 || M > 1200 ? 'Nhập từ 1 đến 1200 tháng.' : null}>{(p) => <input {...p} inputMode="numeric" className="control num" value={months} onChange={(e) => setMonths(e.target.value)} />}</Field>
            : <Field label="Để dành mỗi tháng" error={monthly && !P ? 'Nhập số tiền lớn hơn 0.' : null}>{(p) => <AmountInput {...p} value={monthly} onChange={setMonthly} placeholder="Ví dụ 3.000.000" />}</Field>}
          <Field label="Lãi suất mỗi năm (%)" error={rateErr} hint="Để 0 nếu giữ tiền mặt.">{(p) => <input {...p} inputMode="decimal" className="control num" value={rate} onChange={(e) => setRate(e.target.value)} />}</Field>
        </Card>
        <Card className="sm:p-7" aria-live="polite">
          {mode === 'monthly' && need !== null && (
            <>
              <p className="text-ink-2">{need === 0 ? 'Bạn đã đủ, không cần để dành thêm' : 'Mỗi tháng cần để dành'}</p>
              <p className="num mt-1 font-display text-4xl font-semibold text-accent">{vnd(need)}</p>
              <p className="mt-3 text-ink-2">Trong {duration(M)}, bạn sẽ đạt {vnd(T!)} vào khoảng {fmtMonth(monthKey(addMonths(now, M))).toLowerCase()}.</p>
              {need > 0 && <p className="num mt-2 text-sm text-ink-3">Tổng bạn tự góp: {vnd(C! + need * M)}. Phần do lãi: khoảng {vnd(Math.max(0, T! - C! - need * M))}.</p>}
              {avg !== null && need > 0 && <p className={`num mt-4 rounded-xl px-4 py-3 text-sm ${avg >= need ? 'bg-accent-soft text-good' : 'bg-warn-soft text-warn'}`}>Ba tháng trước, trung bình bạn dư {vnd(avg)} mỗi tháng. {avg >= need ? 'Mức này nằm trong tầm tay.' : `Còn thiếu ${vnd(need - avg)} mỗi tháng.`}</p>}
            </>
          )}
          {mode === 'time' && ready && P && (time === null ? <p className="text-ink-2">Với mức này, sau 100 năm vẫn chưa đạt mục tiêu. Hãy tăng số tiền mỗi tháng.</p> : (
            <>
              <p className="text-ink-2">Bạn sẽ đạt mục tiêu sau</p>
              <p className="mt-1 font-display text-4xl font-semibold text-accent">{time === 0 ? 'Đã đạt rồi' : duration(time)}</p>
              {time > 0 && <p className="mt-3 text-ink-2">Khoảng {fmtMonth(monthKey(addMonths(now, time))).toLowerCase()}, nếu mỗi tháng để dành đều {vnd(P)}.</p>}
            </>
          ))}
          {((mode === 'monthly' && need === null) || (mode === 'time' && !(ready && P))) && <p className="text-ink-3">Điền số tiền mục tiêu{mode === 'time' ? ' và số để dành mỗi tháng' : ''} để xem kết quả.</p>}
          {ready && T! > 0 && <div className="mt-6"><div className="num mb-1.5 flex justify-between text-sm text-ink-3"><span>Hiện có {vnd(C!)}</span><span>{vnd(T!)}</span></div><Bar ratio={C! / T!} label="Đã tích lũy" /></div>}
        </Card>
      </div>
      <Card className="mt-4"><CardTitle>Cách tính</CardTitle><p className="max-w-[75ch] text-ink-2">Giả định bạn gửi vào cuối mỗi tháng, lãi nhập gốc hằng tháng với lãi suất tháng bằng lãi suất năm chia 12. Chưa tính thuế, phí và lạm phát. Kết quả là ước lượng để lập kế hoạch, không phải lời khuyên đầu tư.</p></Card>
    </>
  )
}

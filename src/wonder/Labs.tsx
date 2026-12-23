import { useState, type FormEvent } from 'react'
import { vnd } from '../money/format.ts'
import { btn, Chip } from '../ui/kit.tsx'
import type { Article } from './content/index.ts'

export function Lab({ kind }: { kind: NonNullable<Article['lab']> }) {
  return <section aria-label="Tự thử nghiệm" className="my-8 rounded-3xl border text-[15px] leading-relaxed border-line bg-surface p-5 shadow-card sm:p-6"><h2 className="mb-4 text-lg font-semibold">Tự thử nghiệm</h2>{{ birthday: <Birthday />, compound: <Compound />, rule246: <Rule /> }[kind]}</section>
}

const birthday = (n: number) => 1 - Array.from({ length: n }, (_, i) => (365 - i) / 365).reduce((a, b) => a * b, 1)
function Birthday() {
  const [n, setN] = useState(10)
  const p = birthday(n)
  const W = 560, H = 170
  const pt = (k: number) => [((k - 1) / 69) * W, H - birthday(k) * (H - 12)] as const
  return (
    <>
      <p className="num text-ink-2"><strong className="font-display text-3xl font-semibold text-accent">{(p * 100).toFixed(1).replace('.', ',')}%</strong> khả năng có ít nhất hai người trùng sinh nhật trong nhóm {n} người, với {(n * (n - 1)) / 2} cặp.</p>
      <svg viewBox={`-4 -4 ${W + 8} ${H + 8}`} className="mt-4 w-full" aria-hidden>
        <path d={`M0 ${H}H${W}`} stroke="var(--line)" /><path d={`M0 ${H - 0.5 * (H - 12)}H${W}`} stroke="var(--line)" strokeDasharray="4 6" /><text x="4" y={H - 0.5 * (H - 12) - 6} fontSize="13" fill="var(--ink-3)">50%</text>
        <polyline points={Array.from({ length: 70 }, (_, i) => pt(i + 1).join(',')).join(' ')} fill="none" stroke="var(--accent)" strokeWidth="3" /><circle cx={pt(n)[0]} cy={pt(n)[1]} r="8" fill="var(--accent)" stroke="var(--surface)" strokeWidth="3" />
      </svg>
      <label className="mt-3 block text-sm font-medium text-ink-2">Số người trong phòng: {n}<input type="range" min={1} max={70} value={n} onChange={(e) => setN(Number(e.target.value))} className="mt-2 block w-full accent-[var(--accent)]" /></label>
    </>
  )
}
function Compound() {
  const [rate, setRate] = useState(6)
  const [years, setYears] = useState(20)
  const P = 100_000_000
  const at = (y: number) => P * (1 + rate / 100) ** y
  const max = at(years)
  return (
    <>
      <p className="num text-ink-2">100 triệu sau {years} năm thành <strong className="block font-display text-3xl font-semibold text-accent">{vnd(max)}</strong><span className="text-sm">Quy tắc 72: gấp đôi sau khoảng {(72 / rate).toFixed(1).replace('.', ',')} năm. Tính chính xác: {(Math.log(2) / Math.log(1 + rate / 100)).toFixed(1).replace('.', ',')} năm.</span></p>
      <div className="mt-4 flex h-36 items-end gap-[2px]" role="img" aria-label="Giá trị theo từng năm, phần đậm là tiền lãi">
        {Array.from({ length: years + 1 }, (_, y) => <div key={y} className="flex flex-1 flex-col justify-end" style={{ height: `${(at(y) / max) * 100}%` }}><div className="rounded-t bg-accent" style={{ height: `${(1 - P / at(y)) * 100}%` }} /><div className="mt-[2px] bg-ink-3/45" style={{ height: `${(P / at(y)) * 100}%` }} /></div>)}
      </div>
      <p className="mt-2 flex gap-4 text-sm text-ink-3"><span className="inline-flex items-center gap-1.5"><i className="size-2.5 rounded-[3px] bg-accent" />Tiền lãi</span><span className="inline-flex items-center gap-1.5"><i className="size-2.5 rounded-[3px] bg-ink-3/45" />Tiền gốc</span></p>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-ink-2">Lãi suất: {rate}% mỗi năm<input type="range" min={1} max={24} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="mt-2 block w-full accent-[var(--accent)]" /></label>
        <label className="text-sm font-medium text-ink-2">Thời gian: {years} năm<input type="range" min={1} max={40} value={years} onChange={(e) => setYears(Number(e.target.value))} className="mt-2 block w-full accent-[var(--accent)]" /></label>
      </div>
    </>
  )
}
function Rule() {
  const [v, setV] = useState(['', '', ''])
  const [log, setLog] = useState<{ t: string; ok: boolean }[]>([])
  const [show, setShow] = useState(false)
  const nums = v.map((x) => (/^-?\d{1,5}([.,]\d+)?$/.test(x.trim()) ? Number(x.replace(',', '.')) : NaN))
  const ready = nums.every((n) => !Number.isNaN(n))
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!ready) return
    setLog([{ t: nums.join(', '), ok: nums[0]! < nums[1]! && nums[1]! < nums[2]! }, ...log].slice(0, 12))
    setV(['', '', ''])
  }
  const no = log.filter((l) => !l.ok).length
  return (
    <>
      <p className="text-ink-2">Dãy <strong className="font-semibold text-ink">2, 4, 6</strong> tuân theo quy luật bí mật. Gõ ba số để hỏi dãy của bạn có tuân theo không.</p>
      <form onSubmit={submit} className="mt-4 flex max-w-md gap-2">
        {v.map((x, i) => <input key={i} inputMode="numeric" aria-label={`Số thứ ${i + 1}`} className="control num min-w-0 text-center" value={x} onChange={(e) => setV(v.map((o, j) => (j === i ? e.target.value : o)))} />)}
        <button type="submit" disabled={!ready} className={btn()}>Thử</button>
      </form>
      <ul className="mt-4 flex flex-wrap gap-2" aria-live="polite">{log.map((l, i) => <li key={log.length - i}><Chip tone={l.ok ? 'good' : 'bad'}>{l.t}: {l.ok ? 'đúng' : 'không'}</Chip></li>)}</ul>
      {log.length >= 3 && no === 0 && !show && <p className="mt-3 text-sm text-warn">Bạn đã thử {log.length} dãy và lần nào cũng “đúng”. Thử một dãy mà bạn tin là sai xem sao.</p>}
      {show ? <p className="mt-4 rounded-xl bg-accent-soft px-4 py-3">Quy luật là: <strong className="font-semibold">ba số tăng dần</strong>, bất kỳ. Dãy 1, 2, 3 đúng, và 5, 87, 900 cũng đúng.</p>
        : log.length > 0 && <button type="button" className={`${btn('soft', 'sm')} mt-4`} onClick={() => setShow(true)}>Tôi có đáp án, xem quy luật</button>}
    </>
  )
}

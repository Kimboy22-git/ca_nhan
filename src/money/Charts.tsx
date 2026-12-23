import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Bucket } from './calc.ts'
import { short, vnd } from './format.ts'

const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const Key = ({ color, children }: { color: string; children: string }) => <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-[3px]" style={{ background: color }} aria-hidden />{children}</span>

const PANELS = [{ key: 'income', name: 'Thu', color: 'var(--good)', height: 104 }, { key: 'expense', name: 'Chi', color: 'var(--ink-2)', height: 172 }] as const

/**
 * Hai khung xếp chồng, chung trục ngày nhưng mỗi khung có thang đo riêng.
 * Nếu vẽ chung một thang, khoản lương lớn sẽ ép mọi khoản chi hằng ngày thành vệt không đọc được.
 */
export function FlowChart({ data, title, keyLabel = 'Ngày' }: { data: Bucket[]; title: string; keyLabel?: string }) {
  const rows = data.filter((b) => b.income || b.expense)
  return (
    <figure>
      <div className="space-y-2" role="img" aria-label={title}>
        {PANELS.map((p) => {
          const empty = !data.some((b) => b[p.key])
          if (empty) return <p key={p.key} className="text-sm text-ink-3">Kỳ này chưa có khoản {p.name.toLowerCase()} nào.</p>
          return (
            <div key={p.key}>
              <p className="mb-1 text-sm text-ink-2"><Key color={p.color}>{p.name}</Key></p>
              <div className="w-full min-w-0" style={{ height: p.height }}>
                <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 300, height: p.height }}>
                  <BarChart data={data} syncId={title} margin={{ top: 6, right: 4, bottom: 0, left: 0 }} barCategoryGap="22%">
                    <CartesianGrid vertical={false} stroke="var(--line)" />
                    <XAxis dataKey="label" hide={p.key === 'income' && data.some((b) => b.expense)} tickLine={false} axisLine={{ stroke: 'var(--line)' }} tick={{ fill: 'var(--ink-3)', fontSize: 12 }} minTickGap={10} interval="preserveStartEnd" />
                    <YAxis width={52} interval={0} tickCount={p.key === 'income' ? 3 : 5} tickLine={false} axisLine={false} tick={{ fill: 'var(--ink-3)', fontSize: 12 }} tickFormatter={short} />
                    <Tooltip cursor={{ fill: 'var(--sunken)', opacity: 0.7 }} content={({ active, payload }) => {
                      const b = payload?.[0]?.payload as Bucket | undefined
                      return active && b ? (
                        <div className="num rounded-xl border border-line bg-surface px-3 py-2 text-sm shadow-pop">
                          <p className="font-semibold">{b.key.length === 7 ? `Tháng ${Number(b.key.slice(5))}` : `${b.key.slice(8)}/${b.key.slice(5, 7)}`}</p>
                          <p>{p.name}: {vnd(b[p.key])}</p>
                        </div>
                      ) : null
                    }} />
                    <Bar dataKey={p.key} fill={p.color} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={!still} animationDuration={450} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )
        })}
      </div>
      <details className="mt-2 text-sm">
        <summary className="inline-block rounded-lg py-1 text-ink-3 hover:text-ink">Xem bảng số liệu</summary>
        <div className="mt-2 max-h-64 overflow-auto">
          <table className="num w-full text-left"><thead className="text-ink-3"><tr><th className="py-1 font-medium">{keyLabel}</th><th className="py-1 text-right font-medium">Thu</th><th className="py-1 text-right font-medium">Chi</th></tr></thead>
            <tbody>{rows.map((b) => <tr key={b.key} className="border-t border-line"><td className="py-1">{b.label}</td><td className="py-1 text-right">{vnd(b.income)}</td><td className="py-1 text-right">{vnd(b.expense)}</td></tr>)}</tbody></table>
        </div>
      </details>
    </figure>
  )
}

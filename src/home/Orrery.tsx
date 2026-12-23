import { Link } from 'react-router-dom'
import { APP_LABEL, type AppId } from '../routes.ts'

interface Item { app: AppId; to: string; ratio: number; caption: string }
const RADII: Record<AppId, number> = { life: 74, money: 128, wonder: 182 }
const C = 240

/**
 * Bản đồ quỹ đạo: vị trí mỗi hành tinh LÀ số liệu thật.
 * Bắt đầu ở đỉnh, đi theo chiều kim đồng hồ, trọn một vòng khi tỷ lệ đạt 100%.
 */
export function Orrery({ items }: { items: Item[] }) {
  return (
    <figure className="mx-auto w-full max-w-[500px]">
      <svg viewBox="0 0 480 480" className="w-full" role="group" aria-label="Tiến độ của ba ứng dụng">
        <defs>
          <radialGradient id="core"><stop offset="0" stopColor="#ffe2a0" /><stop offset=".55" stopColor="#ffc857" /><stop offset="1" stopColor="#f39a3d" /></radialGradient>
          <radialGradient id="halo"><stop offset="0" stopColor="#ffc857" stopOpacity=".34" /><stop offset="1" stopColor="#ffc857" stopOpacity="0" /></radialGradient>
        </defs>
        {[[52, 88], [418, 66], [446, 372], [70, 410], [128, 36], [352, 452], [22, 250], [462, 214]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.6 : 2.4} fill="var(--ink-3)" opacity=".5" />)}
        <circle cx={C} cy={C} r="104" fill="url(#halo)" />
        <circle cx={C} cy={C} r="25" fill="url(#core)" />
        {items.map(({ app, to, ratio, caption }) => {
          const r = RADII[app]
          const v = Math.min(Math.max(ratio, 0), 0.9999)
          const deg = v * 360
          const rad = (deg - 90) * (Math.PI / 180)
          const x = C + r * Math.cos(rad)
          const y = C + r * Math.sin(rad)
          return (
            <g key={app} data-app={app}>
              <circle cx={C} cy={C} r={r} fill="none" stroke="var(--line)" strokeWidth="1.500" />
              {v > 0 && <circle className="orbit-arc" cx={C} cy={C} r={r} fill="none" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" pathLength={1} strokeDasharray={`${v} 2`} transform={`rotate(-90 ${C} ${C})`} />}
              <Link to={to} aria-label={`${APP_LABEL[app]}: ${caption}`} className="group outline-none">
                <g className="planet-arm" style={{ transformOrigin: `${C}px ${C}px`, transform: `rotate(${deg}deg)` }}>
                  <circle cx={C} cy={C - r} r="24" fill="transparent" />
                  <circle cx={C} cy={C - r} r="12" fill="var(--accent)" stroke="var(--bg)" strokeWidth="4" className="transition-all duration-300 group-hover:[r:15px] group-focus-visible:[r:16px] group-focus-visible:stroke-[var(--ink)]" />
                </g>
                <text x={x} y={y + 27} textAnchor="middle" className="fill-ink font-display text-[15px] font-semibold" stroke="var(--bg)" strokeWidth="5" paintOrder="stroke" aria-hidden>{APP_LABEL[app]}</text>
              </Link>
            </g>
          )
        })}
      </svg>
      <figcaption className="-mt-1 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm text-ink-2">
        {items.map((i) => <span key={i.app} data-app={i.app} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-accent" aria-hidden />{i.caption}</span>)}
      </figcaption>
    </figure>
  )
}

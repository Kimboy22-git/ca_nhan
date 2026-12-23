/** Biểu tượng của từng ứng dụng: một hành tinh với quỹ đạo riêng. */
import { useId } from 'react'
import type { AppId } from '../routes.ts'
import { cx } from '../lib/util.ts'

export function Planet({ app, size = 40, className }: { app: AppId; size?: number; className?: string }) {
  // Mã riêng cho từng lần vẽ: nếu dùng chung, gradient sẽ mất khi bản đầu tiên nằm trong thanh bên đang ẩn
  const id = useId()
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className={cx('shrink-0', className)} aria-hidden data-app={app}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--accent)" /><stop offset="1" stopColor="var(--accent-2)" /></linearGradient>
      </defs>
      {app === 'life' && <><circle cx="24" cy="24" r="13" fill={`url(#${id})`} /><path d="M18 24.500l4.200 4.200L30.500 20" fill="none" stroke="var(--on-accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /><circle cx="42" cy="12" r="3" fill="var(--accent-2)" /></>}
      {app === 'money' && <><circle cx="24" cy="24" r="13" fill={`url(#${id})`} /><path d="M11 24a13 13 0 0 0 26 0z" fill="var(--on-accent)" opacity=".28" /><path d="M4 24h40" stroke="var(--accent)" strokeWidth="2.500" strokeLinecap="round" /></>}
      {app === 'wonder' && <><path d="M8 30c-6 6-3 9 6 6s20-11 26-18 3-10-5-7" fill="none" stroke="var(--accent-2)" strokeWidth="2.500" strokeLinecap="round" /><circle cx="24" cy="24" r="12" fill={`url(#${id})`} /><path d="M24 17l1.700 5.300L31 24l-5.300 1.700L24 31l-1.700-5.300L17 24l5.300-1.700z" fill="#ffd98a" /></>}
    </svg>
  )
}
export function Brand({ size = 34 }: { size?: number }) {
  return <img src={`${import.meta.env.BASE_URL}favicon.svg`} width={size} height={size} alt="" />
}

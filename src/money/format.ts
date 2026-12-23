const nf = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 })
/** 1250000 → "1.250.000 ₫" */
export const vnd = (n: number) => `${nf.format(Math.round(n)).replace(/^-/, '−')} ₫`
export const signed = (n: number) => (n > 0 ? `+${vnd(n)}` : vnd(n))
/** Rút gọn cho trục biểu đồ: 1.250.000 → "1,3 tr" */
export function short(n: number): string {
  const a = Math.abs(n)
  const f = (v: number, u: string) => `${n < 0 ? '−' : ''}${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(v)}${u}`
  if (a >= 1e9) return f(a / 1e9, ' tỷ')
  if (a >= 1e6) return f(a / 1e6, ' tr')
  if (a >= 1e3) return f(a / 1e3, 'k')
  return f(a, '')
}
export const pct = (r: number, digits = 0) => `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: digits }).format(r * 100)}%`

export const MAX_AMOUNT = 1_000_000_000_000 // 1.000 tỷ: chặn gõ nhầm và giữ phép cộng số nguyên chính xác

/**
 * Đọc số tiền người dùng gõ. Trả về số nguyên đồng, hoặc null nếu không chắc chắn.
 * Chấp nhận: 1250000 · 1.250.000 · 1,250,000 · 1.250.000 ₫ · 50k · 1,5tr · 2 tỷ
 * Từ chối: số âm, "12.5" (mơ hồ), chữ lẫn số.
 */
export function parseAmount(input: string): number | null {
  const s = input.trim().toLowerCase().replace(/\s+/g, '').replace(/(₫|đ|vnd|vnđ|đồng)$/u, '')
  const unit = /^(\d+(?:[.,]\d{1,3})?)(k|nghìn|ngàn|tr|triệu|tỷ|tỉ)$/u.exec(s)
  let n: number
  if (unit) {
    const mul = { k: 1e3, nghìn: 1e3, ngàn: 1e3, tr: 1e6, triệu: 1e6, tỷ: 1e9, tỉ: 1e9 }[unit[2]!]!
    n = Math.round(Number(unit[1]!.replace(',', '.')) * mul)
  } else if (/^\d+$/.test(s) || /^\d{1,3}(\.\d{3})+$/.test(s) || /^\d{1,3}(,\d{3})+$/.test(s)) {
    n = Number(s.replace(/[.,]/g, ''))
  } else return null
  return n >= 0 && n <= MAX_AMOUNT ? n : null
}

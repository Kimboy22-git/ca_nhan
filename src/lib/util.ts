export const uid = (): string =>
  globalThis.crypto && 'randomUUID' in globalThis.crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ')
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/** Bỏ dấu tiếng Việt để tìm kiếm "ca phe" vẫn ra "cà phê". */
export const fold = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
export const matches = (query: string, ...fields: string[]) => {
  const words = fold(query).split(/\s+/).filter(Boolean)
  const hay = fold(fields.join(' '))
  return words.every((w) => hay.includes(w))
}

export function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** Kiểm tra dữ liệu không tin cậy (từ localStorage hoặc tệp nhập). */
export type Obj = Record<string, unknown>
export const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
export const str = (v: unknown, max = 20_000): string => (typeof v === 'string' ? v.slice(0, max) : '')
export const isId = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 200

export interface Parsed<T> { data: T; issues: string[] }

/** Giữ lại các phần tử hợp lệ, bỏ phần tử hỏng và ID trùng, có ghi nhận lý do. */
export function parseList<T extends { id: string }>(raw: unknown, label: string, issues: string[], parse: (o: Obj) => T | null): T[] {
  if (raw === undefined) return []
  if (!Array.isArray(raw)) {
    issues.push(`${label}: sai định dạng danh sách`)
    return []
  }
  const seen = new Set<string>()
  const out: T[] = []
  let bad = 0
  let dup = 0
  for (const item of raw) {
    const parsed = isObj(item) && isId(item.id) ? parse(item) : null
    if (!parsed) bad++
    else if (seen.has(parsed.id)) dup++
    else {
      seen.add(parsed.id)
      out.push(parsed)
    }
  }
  if (bad) issues.push(`${label}: bỏ qua ${bad} mục không hợp lệ`)
  if (dup) issues.push(`${label}: bỏ qua ${dup} mục trùng`)
  return out
}

import { lifeStore, parseLife, type LifeData } from '../life/model.ts'
import { moneyStore, parseMoney, type MoneyData } from '../money/model.ts'
import { parseWonder, wonderStore, type WonderData } from '../wonder/model.ts'
import { today } from './date.ts'
import { prefsStore } from './prefs.ts'
import { download, isObj } from './util.ts'

export type AppKey = 'life' | 'money' | 'wonder'
export const APP_NAMES: Record<AppKey, string> = { life: 'Life OS', money: 'Money Mirror', wonder: 'WonderLab' }
const FORMAT = 'personal-universe-backup'
const VERSION = 1

export interface BackupPreview {
  exportedAt: string | null
  life?: LifeData
  money?: MoneyData
  wonder?: WonderData
  issues: string[]
}

export function buildBackup() {
  return {
    format: FORMAT,
    version: VERSION,
    exportedAt: new Date().toISOString(),
    data: { life: lifeStore.get(), money: moneyStore.get(), wonder: wonderStore.get() },
  }
}

export function exportBackup() {
  download(`personal-universe-${today()}.json`, JSON.stringify(buildBackup(), null, 2), 'application/json')
  prefsStore.set((p) => ({ ...p, lastBackup: new Date().toISOString() }))
}

/** Đọc và kiểm tra tệp sao lưu. Ném lỗi tiếng Việt nếu tệp không dùng được. Chưa ghi gì vào máy. */
export function readBackup(text: string): BackupPreview {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('Tệp này không phải JSON hợp lệ. Hãy chọn tệp .json đã xuất từ Personal Universe.')
  }
  if (!isObj(raw) || raw.format !== FORMAT || !isObj(raw.data)) throw new Error('Đây không phải tệp sao lưu của Personal Universe.')
  if (typeof raw.version !== 'number' || raw.version > VERSION) throw new Error('Tệp được tạo từ phiên bản mới hơn. Hãy cập nhật website rồi nhập lại.')
  const out: BackupPreview = { exportedAt: typeof raw.exportedAt === 'string' && !Number.isNaN(Date.parse(raw.exportedAt)) ? raw.exportedAt : null, issues: [] }
  const take = <T>(key: AppKey, parse: (r: unknown) => { data: T; issues: string[] }): T | undefined => {
    const section = (raw.data as Record<string, unknown>)[key]
    if (section === undefined) return undefined
    if (!isObj(section)) {
      out.issues.push(`${APP_NAMES[key]}: sai định dạng, sẽ không được nhập`)
      return undefined
    }
    const r = parse(section)
    out.issues.push(...r.issues.map((i) => `${APP_NAMES[key]}: ${i}`))
    return r.data
  }
  out.life = take('life', parseLife)
  out.money = take('money', parseMoney)
  out.wonder = take('wonder', parseWonder)
  if (!out.life && !out.money && !out.wonder) throw new Error('Tệp sao lưu không chứa dữ liệu của ứng dụng nào.')
  return out
}

export function restoreBackup(b: BackupPreview, keys: AppKey[]): boolean {
  let ok = true
  if (keys.includes('life') && b.life) ok = lifeStore.set(b.life) && ok
  if (keys.includes('money') && b.money) ok = moneyStore.set(b.money) && ok
  if (keys.includes('wonder') && b.wonder) ok = wonderStore.set(b.wonder) && ok
  return ok
}
export const resetApp = (key: AppKey) => ({ life: lifeStore, money: moneyStore, wonder: wonderStore })[key].reset()

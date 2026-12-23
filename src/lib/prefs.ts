import { createStore } from './store.ts'
import { isObj, str, type Parsed } from './util.ts'

export type Theme = 'light' | 'dark' | 'system'
export interface Prefs { theme: Theme; name: string; lastBackup: string | null }

const empty = (): Prefs => ({ theme: 'system', name: '', lastBackup: null })
export function parsePrefs(raw: unknown): Parsed<Prefs> {
  const p = empty()
  if (isObj(raw)) {
    if (raw.theme === 'light' || raw.theme === 'dark') p.theme = raw.theme
    p.name = str(raw.name, 40)
    if (typeof raw.lastBackup === 'string' && !Number.isNaN(Date.parse(raw.lastBackup))) p.lastBackup = raw.lastBackup
  }
  return { data: p, issues: [] }
}
export const prefsStore = createStore('pu:prefs', empty, parsePrefs)

const media = () => window.matchMedia('(prefers-color-scheme: dark)')
export const isDark = (theme: Theme) => theme === 'dark' || (theme === 'system' && media().matches)
export function applyTheme() {
  const dark = isDark(prefsStore.get().theme)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#0c1029' : '#f2f4fb')
}
export function watchSystemTheme() {
  media().addEventListener('change', applyTheme)
}
export function setTheme(theme: Theme) {
  prefsStore.set((p) => ({ ...p, theme }))
  applyTheme()
}

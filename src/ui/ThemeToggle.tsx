import { Moon, Sun } from 'lucide-react'
import { isDark, prefsStore, setTheme } from '../lib/prefs.ts'
import { IconButton } from './kit.tsx'

export function ThemeToggle() {
  const dark = isDark(prefsStore.use().theme)
  return <IconButton label={dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'} icon={dark ? Sun : Moon} onClick={() => setTheme(dark ? 'light' : 'dark')} />
}

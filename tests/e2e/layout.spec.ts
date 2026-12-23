import { expect, test } from '@playwright/test'
import { today } from '../../src/lib/date.ts'
import { SECTIONS } from '../../src/routes.ts'
import { seed } from './seed.ts'

const PATHS = ['/', '/settings', ...Object.values(SECTIONS).flatMap((l) => l.map((s) => s.path)), '/wonder/article/lai-kep', '/wonder/article/tu-hoc-xac-nhan', '/wonder/article/nghich-ly-sinh-nhat']
for (const width of [320, 390, 768, 1024, 1440])
  test(`không tràn ngang ở ${width}px`, async ({ page }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width, height: 800 })
    await page.addInitScript((s) => { for (const k in s) localStorage.setItem(`pu:${k}`, JSON.stringify(s[k as keyof typeof s])) }, seed(today()))
    for (const p of PATHS) {
      await page.goto(`.${p}`)
      await expect(page.locator('h1').first()).toBeVisible()
      await page.waitForTimeout(80)
      const over = await page.evaluate(() => {
        const w = document.documentElement.clientWidth
        if (document.documentElement.scrollWidth > w) return `trang rộng ${document.documentElement.scrollWidth} > ${w}`
        // Nút và liên kết phải nằm trong màn hình hoặc trong khung cuộn được
        const bad = [...document.querySelectorAll('button, a, input, select')].find((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && !e.closest('.sr-only, .overflow-x-auto, svg') && !e.classList.contains('sr-only') && (r.right > w + 1 || r.left < -1) })
        return bad ? `${bad.tagName} "${bad.textContent?.slice(0, 30)}" lệch ra ngoài` : ''
      })
      expect(over, p).toBe('')
    }
  })
test('độ tương phản chữ đạt 4,5:1 ở cả hai chế độ', async ({ page }) => {
  await page.goto('./')
  const low = await page.evaluate(() => {
    const rgb = (h: string) => { const c = document.createElement('canvas').getContext('2d')!; c.fillStyle = h.trim(); const s = c.fillStyle.slice(1); return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255) }
    const lum = (h: string) => { const [r, g, b] = rgb(h).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number]; return 0.2126 * r + 0.7152 * g + 0.0722 * b }
    const out: string[] = []
    for (const theme of ['light', 'dark']) {
      document.documentElement.dataset.theme = theme
      const v = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(`--${n}`)
      const pairs = [...['ink', 'ink-2', 'ink-3', 'good', 'warn', 'bad', 'life', 'money', 'wonder'].flatMap((f) => ['bg', 'surface'].map((b) => [f, b])), ['ink-3', 'sunken'], ['ink-2', 'sunken'], ['life', 'life-soft'], ['money', 'money-soft'], ['wonder', 'wonder-soft'], ['bad', 'bad-soft'], ['warn', 'warn-soft'], ['good', 'money-soft'], ['on-accent', 'life'], ['on-accent', 'money'], ['on-accent', 'wonder'], ['on-accent', 'bad'], ['on-accent', 'life-2']]
      for (const [f, b] of pairs) { const [x, y] = [lum(v(f!)), lum(v(b!))].sort((p, q) => q - p) as [number, number]; const c = (x + 0.05) / (y + 0.05); if (c < 4.5) out.push(`${theme} ${f}/${b} ${c.toFixed(2)}`) }
    }
    return out
  })
  expect(low).toEqual([])
})

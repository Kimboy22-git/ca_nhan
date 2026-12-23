import { expect, test } from '@playwright/test'
import { STATIC_ROUTES } from '../../src/static-routes.ts'

test('mọi đường dẫn mở trực tiếp được với mã 200, không lỗi JS, không thiếu tệp', async ({ page }) => {
  test.setTimeout(150_000)
  const problems: string[] = []
  page.on('pageerror', (e) => problems.push(`${page.url()} ${e.message}`))
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`${page.url()} ${m.text()}`) })
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`) })
  for (const { path, title } of [{ path: '/', title: 'Personal Universe' }, ...STATIC_ROUTES]) {
    const res = await page.goto(`.${path}`)
    expect(res?.status(), path).toBe(200)
    await expect(page.locator('main h1, #main h1').first(), path).toBeVisible()
    await expect(page, path).toHaveTitle(new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    await expect(page.getByText('Không có trang nào ở địa chỉ này')).toHaveCount(0)
  }
  expect(problems).toEqual([])
})
test('tải lại trang con vẫn ở đúng trang và đúng mục đang chọn', async ({ page }) => {
  await page.goto('./money/reports/')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Báo cáo', level: 1 })).toBeVisible()
  await expect(page.locator('nav a[aria-current=page]:visible').first()).toHaveText('Báo cáo')
})
test('đường dẫn lạ trả 404 kèm trang hướng dẫn', async ({ page }) => {
  const res = await page.goto('./khong-co-trang-nay')
  expect(res?.status()).toBe(404)
  await page.getByRole('link', { name: 'Về trang chủ' }).click()
  await expect(page).toHaveURL(/\/personal-universe\/$/)
})

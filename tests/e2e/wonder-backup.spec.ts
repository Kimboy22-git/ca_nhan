import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { today } from '../../src/lib/date.ts'
import { byId } from '../../src/wonder/content/index.ts'
import { articleOfDay } from '../../src/wonder/model.ts'
import { seed } from './seed.ts'

test('mở thẻ hôm nay, đọc, làm quiz, lưu, điểm không cộng trùng', async ({ page }) => {
  const a = articleOfDay(today())
  await page.goto('./wonder')
  await page.getByRole('button', { name: 'Mở thẻ' }).click()
  await page.locator('#main').getByRole('link', { name: 'Đọc tiếp' }).click()
  await expect(page.getByRole('heading', { level: 1, name: a.title })).toBeVisible()
  await page.getByRole('button', { name: 'Lưu vào mục yêu thích' }).first().click()
  await page.getByRole('button', { name: 'Đọc tập trung' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Đánh dấu đã đọc' }).click()
  for (let round = 0; round < 2; round++) {
    const quiz = page.getByRole('region', { name: 'Quiz nhanh' })
    for (const [i, q] of a.quiz.entries()) {
      await quiz.getByRole('button', { name: q.options[q.answer]! }).click()
      await expect(quiz.getByText('Đúng rồi.')).toBeVisible()
      await quiz.getByRole('button', { name: i === a.quiz.length - 1 ? 'Xem kết quả' : 'Câu tiếp theo' }).click()
    }
    await expect(quiz.getByText(`${a.quiz.length}/${a.quiz.length}`)).toBeVisible()
    if (!round) await quiz.getByRole('button', { name: 'Làm lại' }).click()
  }
  await page.goto('./wonder/journey')
  await expect(page.getByText(`${10 + a.quiz.length * 5 + 5} điểm`)).toBeVisible()
  await page.goto('./wonder/library')
  await page.getByRole('button', { name: 'Yêu thích', exact: true }).click()
  await expect(page.locator('#main article')).toHaveCount(1)
  await page.getByRole('button', { name: 'Tất cả' }).click()
  await expect(page.locator('#main article')).toHaveCount(32)
  await page.getByPlaceholder('Tìm: trí nhớ').fill('sao kim')
  await expect(page.locator('#main article').first()).toBeVisible()
  await page.getByPlaceholder('Tìm: trí nhớ').fill('')
  await page.getByRole('button', { name: 'Tư duy phản biện' }).click()
  await expect(page.locator('#main article')).toHaveCount(4)
})
test('câu đố ngẫu nhiên, thẻ ghi nhớ, khám phá tiếp và trò 2-4-6', async ({ page }) => {
  await page.goto('./wonder/quiz')
  await page.getByRole('button', { name: 'Bắt đầu 5 câu' }).click()
  for (let i = 0; i < 5; i++) {
    await page.locator('#main section li button').first().click()
    await page.getByRole('button', { name: i === 4 ? 'Xem kết quả' : 'Câu tiếp theo' }).click()
  }
  await expect(page.getByRole('button', { name: 'Bộ câu mới' })).toBeVisible()
  await page.goto('./wonder/cards')
  await page.getByRole('button', { name: 'Lật thẻ' }).click()
  await page.getByRole('button', { name: 'Đã thuộc' }).last().click()
  await expect(page.getByText('Bạn đã thuộc 1 trên')).toBeVisible()
  await page.locator('aside').getByRole('button', { name: 'Khám phá tiếp' }).click()
  await expect(page).toHaveURL(/wonder\/article\//)
  const first = page.url()
  await page.getByRole('button', { name: 'Khám phá điều tiếp theo' }).click()
  await expect(page).not.toHaveURL(first)
  await page.goto('./wonder/article/tu-hoc-xac-nhan')
  for (const [v, r] of [[[1, 2, 3], 'đúng'], [[3, 2, 1], 'không']] as const) {
    for (const [i, n] of v.entries()) await page.getByLabel(`Số thứ ${i + 1}`).fill(String(n))
    await page.getByRole('button', { name: 'Thử', exact: true }).click()
    await expect(page.getByText(`${v.join(', ')}: ${r}`)).toBeVisible()
  }
  expect(byId.size).toBe(32)
})

test('sao lưu JSON: xuất, xóa, khôi phục, từ chối tệp sai', async ({ page }) => {
  const s = seed(today())
  await page.goto('./settings')
  await page.evaluate((x) => { for (const k in x) localStorage.setItem(`pu:${k}`, JSON.stringify(x[k as keyof typeof x])) }, s)
  await page.reload()
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Xuất tệp JSON' }).click()])
  const text = await readFile(await dl.path(), 'utf8')
  const before = await page.evaluate(() => ['life', 'money', 'wonder'].map((k) => localStorage.getItem(`pu:${k}`)))
  for (const n of ['Life OS', 'Money Mirror', 'WonderLab']) {
    await page.getByRole('button', { name: `Xóa dữ liệu ${n}` }).click()
    await page.getByRole('button', { name: 'Xóa tất cả' }).click()
  }
  await page.reload()
  await expect(page.getByText('0 nhiệm vụ')).toBeVisible()
  const file = page.getByLabel('Chọn tệp sao lưu')
  await file.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') })
  await expect(page.getByRole('alert')).toContainText('không phải tệp sao lưu')
  await file.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('hỏng') })
  await expect(page.getByRole('alert')).toContainText('không phải JSON')
  await file.setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(text) })
  await page.getByRole('button', { name: 'Thay thế dữ liệu' }).click()
  await expect(page.getByText('27 giao dịch')).toBeVisible()
  await page.reload()
  const after = await page.evaluate(() => ['life', 'money', 'wonder'].map((k) => localStorage.getItem(`pu:${k}`)))
  expect(after.map((x) => JSON.parse(x!))).toEqual(JSON.parse(text).data ? Object.values(JSON.parse(text).data) : before)
})
test('dữ liệu trong trình duyệt bị hỏng: không sập, giữ bản gốc và báo cho người dùng', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('pu:money', '{hỏng'))
  await page.goto('./money')
  await expect(page.getByText('Bắt đầu với một khoản')).toBeVisible()
  await expect(page.getByText('Không đọc được dữ liệu đã lưu')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('pu:money:recovered'))).toBe('{hỏng')
})
test('giao diện sáng tối được nhớ; không có yêu cầu mạng nào ra ngoài', async ({ page }) => {
  const outside: string[] = []
  page.on('request', (r) => { if (!/^(http:\/\/localhost:4173|data:|blob:)/.test(r.url())) outside.push(r.url()) })
  await page.goto('./')
  await page.getByRole('button', { name: 'Chuyển sang giao diện tối' }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  for (const p of ['life', 'money', 'wonder/library']) await page.goto(`./${p}`)
  expect(outside).toEqual([])
})

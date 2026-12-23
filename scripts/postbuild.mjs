/**
 * GitHub Pages chỉ phục vụ tệp tĩnh. Nếu /money/reports không có tệp tương ứng, mở trực tiếp sẽ gặp 404.
 * Script này sao chép index.html đã build vào từng đường dẫn, kèm tiêu đề riêng, và tạo 404.html dự phòng.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { STATIC_ROUTES } from '../src/static-routes.ts'

const html = readFileSync('dist/index.html', 'utf8')
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
for (const { path, title, description } of STATIC_ROUTES) {
  const full = title.includes('Personal Universe') ? title : `${title} | Personal Universe`
  let page = html.replace(/<title>.*?<\/title>/, () => `<title>${esc(full)}</title>`).replace(/(<meta property="og:title" content=")[^"]*/, (_, a) => a + esc(title))
  if (description) page = page.replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*/g, (_, a) => a + esc(description))
  mkdirSync(`dist${path}`, { recursive: true })
  writeFileSync(`dist${path}/index.html`, page)
}
writeFileSync('dist/404.html', html)
writeFileSync('dist/.nojekyll', '')
console.log(`postbuild: đã tạo ${STATIC_ROUTES.length} trang tĩnh, 404.html và .nojekyll`)

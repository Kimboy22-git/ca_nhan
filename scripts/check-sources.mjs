/**
 * Kiểm tra mọi đường dẫn nguồn trong WonderLab còn mở được: npm run check:sources
 * Với DOI, hỏi Crossref để đối chiếu cả tên bài báo thật.
 */
import { ARTICLES } from '../src/wonder/content/index.ts'

let bad = 0
for (const a of ARTICLES) for (const s of a.sources) {
  const doi = /^https:\/\/doi\.org\/(.+)$/.exec(s.url)?.[1]
  try {
    const res = await fetch(doi ? `https://api.crossref.org/works/${encodeURIComponent(doi)}` : s.url, { headers: { 'user-agent': 'Mozilla/5.0 personal-universe-link-check' }, signal: AbortSignal.timeout(20_000) })
    if (doi && res.ok) console.log(`OK    ${a.id}\n      ghi trong bài: ${s.label}\n      Crossref:      ${(await res.json()).message.title?.[0]}`)
    else if (res.ok) console.log(`OK    ${a.id}: ${s.url}`)
    else if ([401, 403, 429].includes(res.status)) console.log(`XEM   ${a.id}: ${s.url} chặn kiểm tra tự động (${res.status}), hãy mở bằng trình duyệt`)
    else { bad++; console.log(`HỎNG  ${a.id}: ${s.url} trả mã ${res.status}`) }
  } catch (e) { bad++; console.log(`LỖI   ${a.id}: ${s.url} (${e.message})`) }
}
console.log(bad ? `\n${bad} nguồn cần xem lại.` : '\nMọi nguồn đều mở được.')
process.exitCode = bad ? 1 : 0

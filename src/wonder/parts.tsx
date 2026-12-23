import { BadgeCheck, Bookmark, CircleDashed, Check, Scale } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cx } from '../lib/util.ts'
import { useFeedback } from '../ui/feedback-context.ts'

import { Art } from './Art.tsx'
import { EVIDENCE, minutes, TOPICS, type Article, type Evidence } from './content/index.ts'
import { toggleSaved, wonderStore } from './model.ts'

export const EvidenceTag = ({ level }: { level: Evidence }) => {
  const Icon = { verified: BadgeCheck, mixed: Scale, open: CircleDashed }[level]
  return <span className={cx('inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium', { verified: 'bg-money-soft text-good', mixed: 'bg-warn-soft text-warn', open: 'bg-accent-soft text-accent' }[level])}><Icon size={15} aria-hidden />{EVIDENCE[level]}</span>
}
export function SaveButton({ id, className }: { id: string; className?: string }) {
  const saved = wonderStore.use().saved.includes(id)
  const { toast } = useFeedback()
  return <button type="button" aria-pressed={saved} aria-label={saved ? 'Bỏ khỏi mục yêu thích' : 'Lưu vào mục yêu thích'} title={saved ? 'Bỏ khỏi mục yêu thích' : 'Lưu vào mục yêu thích'} onClick={() => { toggleSaved(id); toast(saved ? 'Đã bỏ khỏi mục yêu thích' : 'Đã lưu vào mục yêu thích') }} className={cx('grid size-10 shrink-0 place-items-center rounded-xl transition active:scale-90', className)}><Bookmark key={String(saved)} size={19} className={saved ? 'pop' : ''} fill={saved ? 'currentColor' : 'none'} aria-hidden /></button>
}
export function ArticleCard({ a }: { a: Article }) {
  const d = wonderStore.use()
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-card transition-colors focus-within:border-accent hover:border-accent">
      <Art id={a.id} className="aspect-[16/9] transition-transform duration-500 group-hover:scale-[1.03]" />
      <div className="flex flex-1 flex-col bg-surface p-4 sm:p-5">
        <p className="flex items-center justify-between gap-2 text-sm text-ink-3"><span>{TOPICS[a.topic]}</span>{d.read[a.id] && <span className="inline-flex items-center gap-1 font-medium text-good"><Check size={15} aria-hidden />Đã đọc</span>}</p>
        <h3 className="mt-1.5 text-lg font-semibold"><Link to={`/wonder/article/${a.id}`} className="after:absolute after:inset-0 after:rounded-3xl">{a.title}</Link></h3>
        <p className="mt-auto pt-3 text-sm text-ink-3">{minutes(a)} phút đọc</p>
      </div>
      <SaveButton id={a.id} className="absolute top-2.5 right-2.5 bg-[#10133a]/70 text-white hover:bg-[#10133a]" />
    </article>
  )
}
export function useShare() {
  const { toast } = useFeedback()
  return async (a: Article) => {
    const url = `${location.origin}${import.meta.env.BASE_URL}wonder/article/${a.id}/`
    const data = { title: a.title, text: a.hook, url }
    try {
      if (navigator.share && navigator.canShare?.(data)) return await navigator.share(data)
      await navigator.clipboard.writeText(`${a.title}\n${a.hook}\n${url}`)
      toast('Đã chép đường dẫn bài viết')
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) toast('Trình duyệt không cho phép chia sẻ. Hãy chép đường dẫn trên thanh địa chỉ.', true)
    }
  }
}


import { ArrowLeft, Compass, ExternalLink, Lightbulb, Maximize2, Minimize2, Share2, Undo2 } from 'lucide-react'
import * as m from 'motion/react-m'
import { Fragment, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTitle, useToday } from '../lib/hooks.ts'
import { useFeedback } from '../ui/feedback-context.ts'
import { btn, Button, IconButton } from '../ui/kit.tsx'
import { NotFound } from '../ui/NotFound.tsx'
import { Art } from './Art.tsx'
import { byId, minutes, TOPICS, type Article } from './content/index.ts'
import { Lab } from './Labs.tsx'
import { markRead, nextArticle, POINTS, recordQuiz, unmarkRead, wonderStore } from './model.ts'
import { ArticleCard, EvidenceTag, SaveButton, useShare } from './parts.tsx'
import { Burst, QuizRunner } from './Quiz.tsx'

export function ArticlePage() {
  const a = byId.get(useParams().id ?? '')
  return a ? <Reader key={a.id} a={a} /> : <NotFound />
}

function Reader({ a }: { a: Article }) {
  useTitle(a.title)
  const d = wonderStore.use()
  const now = useToday()
  const nav = useNavigate()
  const share = useShare()
  const { toast } = useFeedback()
  const [focus, setFocus] = useState(false)
  const [round, setRound] = useState(0)
  const [result, setResult] = useState<number | null>(null)
  const read = !!d.read[a.id]

  useEffect(() => {
    if (!focus) return
    document.body.style.overflow = 'hidden'
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setFocus(false)
    window.addEventListener('keydown', esc)
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', esc) }
  }, [focus])

  const body = (
    <>
      <p className="font-display text-xl leading-snug text-accent sm:text-2xl">{a.hook}</p>
      <div className="mt-6 space-y-5 text-[17px] leading-[1.8]">{a.body.map((p, i) => (
        <Fragment key={p.slice(0, 40)}>
          <p>{p}</p>
          {/* Trò 2-4-6 đặt ngay sau đoạn đầu để người đọc chơi trước khi đáp án lộ ra */}
          {a.lab && i === (a.lab === 'rule246' ? 0 : a.body.length - 1) && <Lab kind={a.lab} />}
        </Fragment>
      ))}</div>
      <section className="mt-8 rounded-3xl bg-sunken p-5 sm:p-6"><h2 className="mb-2 text-lg font-semibold">Trong đời thường</h2><p className="text-[17px] leading-[1.75]">{a.example}</p></section>
      <section className="mt-8"><h2 className="mb-2 flex items-center gap-2 text-lg font-semibold"><Lightbulb size={20} className="text-star" aria-hidden />Vì sao điều này đáng chú ý</h2><p className="text-[17px] leading-[1.8]">{a.why}</p></section>
    </>
  )

  if (focus)
    return (
      <div role="dialog" aria-modal="true" aria-label={`Đọc tập trung: ${a.title}`} className="fixed inset-0 z-40 overflow-y-auto bg-bg">
        <div className="mx-auto max-w-[660px] px-5 py-8 sm:py-14">
          <div className="mb-8 flex justify-end"><Button variant="soft" size="sm" icon={Minimize2} autoFocus onClick={() => setFocus(false)}>Thoát đọc tập trung</Button></div>
          <h1 className="mb-6 text-3xl font-semibold sm:text-[2.6rem]">{a.title}</h1>
          {body}
          <div className="mt-10"><Button onClick={() => { markRead(a.id, now); setFocus(false); toast('Đã đánh dấu là đã đọc') }}>{read ? 'Đọc xong' : `Đọc xong, nhận ${POINTS.read} điểm`}</Button></div>
        </div>
      </div>
    )

  return (
    <div className="mx-auto max-w-[760px]">
      <div className="mb-4 flex items-center gap-1">
        <Link to="/wonder/library" className={`${btn('ghost', 'sm')} -ml-2`}><ArrowLeft size={17} aria-hidden />Thư viện</Link>
        <span className="ml-auto" />
        <IconButton label="Đọc tập trung" icon={Maximize2} onClick={() => setFocus(true)} />
        <IconButton label="Chia sẻ bài viết" icon={Share2} onClick={() => void share(a)} />
        <SaveButton id={a.id} className="text-accent hover:bg-sunken" />
      </div>
      <m.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45 }}><Art id={a.id} className="aspect-[16/9] rounded-[28px] sm:aspect-[2/1]" /></m.div>
      <header className="mt-6 mb-6">
        <p className="text-ink-3">{TOPICS[a.topic]}, {minutes(a)} phút đọc</p>
        <h1 className="mt-1.5 text-[1.9rem] font-semibold sm:text-[2.6rem]">{a.title}</h1>
      </header>
      {body}
      <section className="mt-8 border-t border-line pt-6">
        <div className="mb-3 flex flex-wrap items-center gap-3"><h2 className="text-lg font-semibold">Mức độ chắc chắn</h2><EvidenceTag level={a.evidence} /></div>
        <p className="text-ink-2">{a.evidenceNote}</p>
        <h3 className="mt-5 mb-2 font-semibold">Nguồn tham khảo</h3>
        <ul className="space-y-1.5">{a.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-baseline gap-1.5 text-accent underline decoration-accent/35 underline-offset-4 hover:decoration-accent">{s.label}<ExternalLink size={14} className="shrink-0 translate-y-0.5" aria-label="mở trang mới" /></a></li>)}</ul>
      </section>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        {read ? <><span className="font-medium text-good">Bạn đã đọc bài này</span><Button variant="ghost" size="sm" icon={Undo2} onClick={() => unmarkRead(a.id)}>Bỏ đánh dấu</Button></>
          : <Button onClick={() => { markRead(a.id, now); toast(`Đã đọc, thêm ${POINTS.read} điểm`) }}>Đánh dấu đã đọc</Button>}
      </div>

      <section className="mt-8 rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-7" aria-label="Quiz nhanh">
        <h2 className="mb-4 text-lg font-semibold">Thử lại trí nhớ</h2>
        {result === null ? <QuizRunner key={round} questions={a.quiz} onFinish={(n) => { recordQuiz(a.id, n, now); setResult(n) }} /> : (
          <div className="relative text-center">{result === a.quiz.length && <Burst />}<p className="font-display text-4xl font-semibold text-accent">{result}/{a.quiz.length}</p><p className="mt-1 text-ink-2">{result === a.quiz.length ? 'Trọn vẹn. Kiến thức này đã là của bạn.' : 'Đọc lại đoạn liên quan rồi thử lần nữa nhé.'}</p><Button variant="soft" className="mt-4" onClick={() => { setResult(null); setRound(round + 1) }}>Làm lại</Button></div>
        )}
      </section>

      <div className="night mt-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6"><p className="font-display text-xl font-semibold">Còn điều gì nữa ngoài kia?</p><button type="button" onClick={() => void nav(`/wonder/article/${nextArticle(d, a).id}`)} className={`${btn()} !bg-[#ffc857] !text-[#231d66]`}><Compass size={18} aria-hidden />Khám phá điều tiếp theo</button></div>
      <section className="mt-10"><h2 className="mb-4 text-xl font-semibold">Kiến thức liên quan</h2><div className="grid grid-cols-1 gap-4 sm:grid-cols-3">{a.related.map((id) => byId.get(id)!).map((r) => <ArticleCard key={r.id} a={r} />)}</div></section>
    </div>
  )
}

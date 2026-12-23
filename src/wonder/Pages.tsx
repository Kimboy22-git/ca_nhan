import { ArrowRight, Bookmark, Layers, RotateCcw, Search, Share2, Sparkles, Trophy } from 'lucide-react'
import * as m from 'motion/react-m'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { addDays, fmtDate, fmtLong, startOfWeek, WEEKDAYS_SHORT } from '../lib/date.ts'
import { useTitle, useToday } from '../lib/hooks.ts'
import { cx, matches } from '../lib/util.ts'
import { useFeedback } from '../ui/feedback-context.ts'
import { Bar, btn, Button, Card, CardTitle, Empty, PageHeader, Segmented } from '../ui/kit.tsx'
import { Art } from './Art.tsx'
import { ARTICLES, byId, minutes, TOPIC_IDS, TOPICS, type TopicId } from './content/index.ts'
import { articleOfDay, CARD_BANK, dayStreak, levelOf, markCard, openToday, POINTS, points, QUESTION_BANK, shuffle, wonderStore, type BankItem } from './model.ts'
import { ArticleCard, SaveButton, useShare } from './parts.tsx'
import { Burst, QuizRunner } from './Quiz.tsx'

/* ---------------- Hôm nay ---------------- */
export function Today() {
  useTitle('WonderLab')
  const d = wonderStore.use()
  const now = useToday()
  const share = useShare()
  const a = articleOfDay(now)
  const open = d.opened === now || !!d.read[a.id]
  const p = points(d)
  const lv = levelOf(p)
  const read = Object.keys(d.read).length
  const yesterday = articleOfDay(addDays(now, -1))
  const picks = [...(d.read[yesterday.id] ? [] : [yesterday]), ...a.related.map((id) => byId.get(id)!)].slice(0, 3)
  return (
    <>
      <PageHeader title="Điều của hôm nay" lead={`${fmtLong(now)}. Mỗi ngày một thẻ mới, mở ra xem bên trong có gì.`} />
      <div className="flip" data-flipped={open}>
        <div className="flip-inner">
          <div inert={open} className="night grid min-h-[420px] place-items-center overflow-hidden rounded-[28px] p-6 text-center shadow-pop sm:min-h-[440px]">
            <svg viewBox="0 0 600 440" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden><g fill="none" stroke="#b9a5ff" opacity=".3">{[90, 150, 215, 290].map((r) => <ellipse key={r} cx="300" cy="220" rx={r * 1.25} ry={r * 0.72} transform="rotate(-14 300 220)" />)}</g><circle cx="118" cy="122" r="9" fill="#ff9ec4" /><circle cx="468" cy="300" r="13" fill="#7be0d6" /><circle cx="506" cy="108" r="6" fill="#ffc857" /></svg>
            <div className="relative max-w-xl">
              <p className="text-[#cfc4ff]">{TOPICS[a.topic]}</p>
              <p className="mt-3 font-display text-2xl leading-snug font-semibold sm:text-[2.1rem]">{a.hook}</p>
              <button type="button" onClick={() => openToday(now)} className={`${btn()} mt-7 !bg-[#ffc857] !text-[#231d66]`}><Sparkles size={18} aria-hidden />Mở thẻ</button>
            </div>
          </div>
          <article inert={!open} className="grid grid-cols-1 overflow-hidden rounded-[28px] border border-line bg-surface shadow-card lg:grid-cols-2">
            <Art id={a.id} className="aspect-[16/9] lg:aspect-auto lg:min-h-full" />
            <div className="flex flex-col p-6 sm:p-8">
              <p className="text-ink-3">{TOPICS[a.topic]}, {minutes(a)} phút đọc</p>
              <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">{a.title}</h2>
              <p className="mt-3 line-clamp-4 text-ink-2">{a.body[0]}</p>
              <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
                <Link to={`/wonder/article/${a.id}`} className={btn()}>{d.read[a.id] ? 'Đọc lại' : 'Đọc tiếp'}<ArrowRight size={18} aria-hidden /></Link>
                <Button variant="soft" icon={Share2} onClick={() => void share(a)}>Chia sẻ</Button>
                <SaveButton id={a.id} className="border border-line text-accent" />
              </div>
            </div>
          </article>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-[1.3fr_1fr]">
        <Card>
          <div className="flex items-baseline justify-between gap-3"><h2 className="text-lg font-semibold">{lv.name}</h2><span className="num font-medium text-accent">{p} điểm</span></div>
          <Bar className="mt-3" ratio={lv.next ? lv.next.ratio : 1} label="Tiến độ lên bậc" />
          <p className="mt-2 text-sm text-ink-3">{lv.next ? `Còn ${lv.next.need} điểm nữa thành ${lv.next.name.toLowerCase()}. ` : 'Bạn đã ở bậc cao nhất. '}Đã đọc {read} trên {ARTICLES.length} bài.</p>
        </Card>
        <Card><h2 className="mb-3 text-lg font-semibold">Tuần này</h2><Week days={d.days} now={now} /></Card>
      </div>
      <section className="mt-10"><h2 className="mb-4 text-xl font-semibold">Khám phá thêm</h2><div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{picks.map((x) => <ArticleCard key={x.id} a={x} />)}</div></section>
    </>
  )
}
function Week({ days, now }: { days: string[]; now: string }) {
  const s = dayStreak(days, now)
  return (
    <>
      <ul className="grid grid-cols-7 gap-1.5">{WEEKDAYS_SHORT.map((l, i) => { const x = addDays(startOfWeek(now), i); const on = days.includes(x); return <li key={l} aria-label={`${fmtDate(x)}: ${on ? 'có khám phá' : 'chưa'}`} className={cx('grid h-10 place-items-center rounded-xl text-sm font-medium', on ? 'bg-accent text-on-accent' : 'bg-sunken text-ink-3', x === now && !on && 'ring-2 ring-accent')}>{l}</li> })}</ul>
      <p className="mt-2.5 text-sm text-ink-3">{s ? `${s} ngày khám phá liên tiếp, tổng cộng ${days.length} ngày.` : days.length ? `Tổng cộng ${days.length} ngày khám phá.` : 'Mở thẻ hôm nay để bắt đầu.'}</p>
    </>
  )
}

/* ---------------- Thư viện ---------------- */
export function Library() {
  useTitle('Thư viện: WonderLab')
  const d = wonderStore.use()
  const [q, setQ] = useState('')
  const [topic, setTopic] = useState<TopicId | 'all'>('all')
  const [state, setState] = useState<'all' | 'unread' | 'read' | 'saved'>('all')
  const list = ARTICLES.filter((a) => (topic === 'all' || a.topic === topic) && (state === 'all' || (state === 'saved' ? d.saved.includes(a.id) : state === 'read' ? !!d.read[a.id] : !d.read[a.id])) && (!q || matches(q, a.title, a.hook, TOPICS[a.topic], a.body.join(' '))))
  const clear = () => { setQ(''); setTopic('all'); setState('all') }
  return (
    <>
      <PageHeader title="Thư viện" lead={`${ARTICLES.length} bài ngắn trong ${TOPIC_IDS.length} chủ đề, mỗi bài đều có nguồn và ghi rõ mức độ chắc chắn.`} />
      <div className="mb-3 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
        <label className="relative block"><span className="sr-only">Tìm kiến thức</span><Search size={17} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3" aria-hidden /><input type="search" className="control pl-10" placeholder="Tìm: trí nhớ, vũ trụ, lãi suất" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <Segmented full label="Trạng thái" value={state} onChange={setState} options={[{ value: 'all', label: 'Tất cả' }, { value: 'unread', label: 'Chưa đọc' }, { value: 'read', label: 'Đã đọc' }, { value: 'saved', label: 'Yêu thích' }]} />
      </div>
      <div role="group" aria-label="Chủ đề" className="mb-6 flex flex-wrap gap-2">
        {(['all', ...TOPIC_IDS] as const).map((t) => <button key={t} type="button" aria-pressed={t === topic} onClick={() => setTopic(t)} className={cx('min-h-9 rounded-xl border px-3 text-sm font-medium transition', t === topic ? 'border-accent bg-accent text-on-accent' : 'border-line bg-surface text-ink-2 hover:border-ink-3')}>{t === 'all' ? 'Mọi chủ đề' : TOPICS[t]}</button>)}
      </div>
      {list.length ? <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((a) => <ArticleCard key={a.id} a={a} />)}</div>
        : <Card><Empty icon={state === 'saved' ? Bookmark : Search} title={state === 'saved' && !q ? 'Chưa lưu bài nào ở đây' : 'Không có bài nào khớp'} action={<Button variant="soft" onClick={clear}>Xem tất cả bài</Button>}>{state === 'saved' && !q ? 'Bấm biểu tượng dấu trang trên thẻ bài để giữ lại bài bạn thích.' : 'Thử từ khóa ngắn hơn hoặc chọn chủ đề khác.'}</Empty></Card>}
    </>
  )
}

/* ---------------- Câu đố ---------------- */
export function QuizPage() {
  useTitle('Câu đố: WonderLab')
  const d = wonderStore.use()
  const [topic, setTopic] = useState<TopicId | 'all' | 'read'>('all')
  const [set, setSet] = useState<BankItem[] | null>(null)
  const [round, setRound] = useState(0)
  const [score, setScore] = useState<number | null>(null)
  const pool = QUESTION_BANK.filter((q) => topic === 'all' || (topic === 'read' ? !!d.read[q.articleId] : byId.get(q.articleId)!.topic === topic))
  const start = () => { setSet(shuffle(pool).slice(0, 5)); setScore(null); setRound(round + 1) }
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Câu đố" lead={set ? undefined : 'Năm câu ngẫu nhiên. Đoán trước khi đọc cũng tốt: đoán sai rồi biết đáp án giúp nhớ lâu.'} />
      {!set ? (
        <Card className="sm:p-7">
          <label className="mb-1.5 block font-medium" htmlFor="quiz-topic">Chọn chủ đề</label>
          <select id="quiz-topic" className="control" value={topic} onChange={(e) => setTopic(e.target.value as typeof topic)}><option value="all">Mọi chủ đề</option><option value="read" disabled={!Object.keys(d.read).length}>Chỉ các bài đã đọc</option>{TOPIC_IDS.map((t) => <option key={t} value={t}>{TOPICS[t]}</option>)}</select>
          <Button className="mt-5" disabled={!pool.length} onClick={start}>Bắt đầu {Math.min(5, pool.length)} câu</Button>
        </Card>
      ) : score === null ? <Card className="sm:p-7"><QuizRunner key={round} questions={set} onFinish={setScore} /></Card> : (
        <Card className="relative py-10 text-center">
          {score === set.length && <Burst />}
          <p className="font-display text-6xl font-semibold text-accent">{score}/{set.length}</p>
          <p className="mt-2 text-ink-2">{score === set.length ? 'Không trượt câu nào.' : score >= set.length / 2 ? 'Khá lắm. Những câu còn lại đang chờ trong thư viện.' : 'Mỗi câu sai là một điều mới để đọc.'}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2"><Button icon={RotateCcw} onClick={start}>Bộ câu mới</Button><Button variant="soft" onClick={() => setSet(null)}>Đổi chủ đề</Button></div>
          <div className="mt-8 border-t border-line pt-5 text-left"><h2 className="mb-2 font-semibold">Đọc thêm về các câu vừa rồi</h2><ul className="space-y-1.5">{[...new Set(set.map((q) => q.articleId))].map((id) => <li key={id}><Link to={`/wonder/article/${id}`} className="text-accent underline decoration-accent/35 underline-offset-4">{byId.get(id)!.title}</Link></li>)}</ul></div>
        </Card>
      )}
    </div>
  )
}

/* ---------------- Thẻ ghi nhớ ---------------- */
export function Cards() {
  useTitle('Thẻ nhớ: WonderLab')
  const d = wonderStore.use()
  const now = useToday()
  const [scope, setScope] = useState<'todo' | 'all' | 'known'>('todo')
  const [topic, setTopic] = useState<TopicId | 'all'>('all')
  const build = (s: typeof scope, t: typeof topic) => shuffle(CARD_BANK.filter((c) => (t === 'all' || c.topic === t) && (s === 'all' || (s === 'known' ? d.cards[c.key] : !d.cards[c.key]))))
  const [deck, setDeck] = useState(() => build('todo', 'all'))
  const [i, setI] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const restart = (s = scope, t = topic) => { setDeck(build(s, t)); setI(0); setFlipped(false) }
  const card = deck[i]
  const known = CARD_BANK.filter((c) => d.cards[c.key]).length
  const answer = (ok: boolean) => { markCard(card!.key, ok, now); setFlipped(false); setTimeout(() => setI((x) => x + 1), 160) }
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Thẻ ghi nhớ" lead={`Tự nhớ trước, lật sau. Bạn đã thuộc ${known} trên ${CARD_BANK.length} thẻ.`} />
      <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Segmented full label="Bộ thẻ" value={scope} onChange={(s) => { setScope(s); restart(s) }} options={[{ value: 'todo', label: 'Chưa thuộc' }, { value: 'known', label: 'Đã thuộc' }, { value: 'all', label: 'Tất cả' }]} />
        <select aria-label="Chủ đề thẻ" className="control" value={topic} onChange={(e) => { const t = e.target.value as typeof topic; setTopic(t); restart(scope, t) }}><option value="all">Mọi chủ đề</option>{TOPIC_IDS.map((t) => <option key={t} value={t}>{TOPICS[t]}</option>)}</select>
      </div>
      {card ? (
        <>
          <button type="button" className="flip block w-full rounded-[28px] text-left" data-flipped={flipped} onClick={() => setFlipped(!flipped)} aria-label={flipped ? `Mặt sau: ${card.back}. Bấm để lật lại` : `Mặt trước: ${card.front}. Bấm để lật`}>
            <span className="flip-inner min-h-72">
              <span className="night flex flex-col justify-between rounded-[28px] p-6 shadow-pop sm:p-8"><span className="text-sm text-[#cfc4ff]">{TOPICS[card.topic]}</span><span className="font-display text-2xl leading-snug font-semibold sm:text-3xl">{card.front}</span><span className="text-sm text-[#cfc4ff]">Bấm để lật</span></span>
              <span className="flex flex-col justify-center rounded-[28px] border border-line bg-surface p-6 shadow-card sm:p-8"><span className="text-lg leading-relaxed">{card.back}</span></span>
            </span>
          </button>
          <div className="mt-4 flex items-center gap-2">
            <span className="num text-sm text-ink-3">Thẻ {i + 1} trên {deck.length}</span>
            <span className="ml-auto" />
            {flipped ? <><Button variant="soft" onClick={() => answer(false)}>Chưa nhớ</Button><Button onClick={() => answer(true)}>Đã thuộc</Button></> : <Button onClick={() => setFlipped(true)}>Lật thẻ</Button>}
          </div>
          {flipped && <p className="mt-3 text-right text-sm"><Link to={`/wonder/article/${card.articleId}`} className="text-accent underline decoration-accent/35 underline-offset-4">Đọc bài gốc</Link></p>}
        </>
      ) : <Card><Empty icon={Layers} title={deck.length ? 'Hết bộ thẻ này' : scope === 'known' ? 'Chưa có thẻ nào đã thuộc' : 'Bạn đã thuộc hết thẻ ở đây'} action={<Button icon={RotateCcw} onClick={() => (scope === 'todo' && !build('todo', topic).length ? (setScope('all'), restart('all')) : restart())}>Ôn lại</Button>}>{deck.length ? 'Nghỉ một chút rồi ôn lại vào ngày mai sẽ nhớ lâu hơn.' : 'Chọn bộ thẻ khác hoặc ôn lại từ đầu.'}</Empty></Card>}
    </div>
  )
}

/* ---------------- Hành trình ---------------- */
export function Journey() {
  useTitle('Hành trình: WonderLab')
  const d = wonderStore.use()
  const now = useToday()
  const { toast } = useFeedback()
  const readIds = Object.entries(d.read).sort((a, b) => b[1].localeCompare(a[1]))
  const p = points(d)
  const lv = levelOf(p)
  const perfect = Object.entries(d.quiz).filter(([id, n]) => n === byId.get(id)?.quiz.length).length
  if (!readIds.length && !d.days.length)
    return <><PageHeader title="Hành trình" /><Card><Empty icon={Trophy} title="Hành trình bắt đầu từ bài đầu tiên" action={<Link to="/wonder" className={btn()}>Mở thẻ hôm nay</Link>}>Mỗi bài đọc, câu trả lời đúng và thẻ đã thuộc sẽ hiện ở đây.</Empty></Card></>
  return (
    <>
      <PageHeader title="Hành trình" lead={`${lv.name}, ${p} điểm.${lv.next ? ` Còn ${lv.next.need} điểm nữa thành ${lv.next.name.toLowerCase()}.` : ''}`} actions={<Button variant="soft" icon={Share2} onClick={async () => {
        const text = `Mình đã khám phá ${readIds.length} trên ${ARTICLES.length} điều thú vị trong WonderLab, bậc ${lv.name.toLowerCase()}.`
        try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Đã chép lời tóm tắt') } } catch { /* người dùng hủy */ }
      }}>Chia sẻ</Button>} />
      <div className="night mb-4 rounded-[28px] p-6 sm:p-8">
        <h2 className="mb-1 text-lg font-semibold !text-white">Bản đồ sao của bạn</h2><p className="mb-5 text-sm text-[#cfc4ff]">Mỗi ngôi sao là một bài. Đọc xong, sao sáng lên.</p>
        <ul className="space-y-3">{TOPIC_IDS.map((t) => { const list = ARTICLES.filter((a) => a.topic === t); return <li key={t} className="gap-4 sm:flex sm:items-center"><span className="block shrink-0 text-sm sm:w-52 sm:text-base">{TOPICS[t]}</span><span className="relative flex flex-1 items-center justify-between before:absolute before:inset-x-3 before:h-px before:bg-white/20">{list.map((a) => <Link key={a.id} to={`/wonder/article/${a.id}`} title={a.title} aria-label={`${a.title}${d.read[a.id] ? ', đã đọc' : ', chưa đọc'}`} className="relative grid size-9 place-items-center rounded-full outline-[#ffc857]"><svg viewBox="0 0 24 24" className="size-7" aria-hidden><path d="M12 2l2.400 7.600L22 12l-7.600 2.400L12 22l-2.400-7.600L2 12l7.600-2.400z" fill={d.read[a.id] ? '#ffc857' : '#2b2580'} stroke={d.read[a.id] ? '#ffc857' : '#8f80e0'} strokeWidth="1.300" style={d.read[a.id] ? { filter: 'drop-shadow(0 0 4px #ffc857)' } : undefined} /></svg></Link>)}</span></li> })}</ul>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card><CardTitle>Ngày khám phá</CardTitle><Week days={d.days} now={now} />
          <dl className="num mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4">{[['Bài đã đọc', readIds.length], ['Quiz trọn vẹn', perfect], ['Thẻ đã thuộc', Object.values(d.cards).filter(Boolean).length]].map(([l, v]) => <div key={l}><dd className="font-display text-2xl font-semibold">{v}</dd><dt className="text-sm text-ink-3">{l}</dt></div>)}</dl>
          <p className="mt-4 text-sm text-ink-3">Đọc một bài: {POINTS.read} điểm. Mỗi câu quiz cuối bài đúng: {POINTS.answer}, trọn vẹn thêm {POINTS.perfect}. Mỗi thẻ thuộc: {POINTS.card}. Làm lại không cộng trùng.</p></Card>
        <Card><CardTitle>Đã học gần đây</CardTitle>{readIds.length ? <ul className="space-y-3">{readIds.slice(0, 8).map(([id, date]) => <m.li key={id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-baseline justify-between gap-3"><Link to={`/wonder/article/${id}`} className="font-medium hover:text-accent">{byId.get(id)!.title}</Link><span className="num shrink-0 text-sm text-ink-3">{fmtDate(date)}</span></m.li>)}</ul> : <p className="text-ink-3">Chưa có bài nào được đánh dấu đã đọc.</p>}</Card>
      </div>
    </>
  )
}

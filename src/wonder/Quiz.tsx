import { Check, X } from 'lucide-react'
import * as m from 'motion/react-m'
import { useMemo, useState } from 'react'
import { cx } from '../lib/util.ts'
import { Button } from '../ui/kit.tsx'
import type { Question } from './content/index.ts'
import { shuffle } from './model.ts'

const COLORS = ['#ffc857', '#b592ff', '#3ccb94', '#ff9ec4']
export const Burst = () => <span className="burst pointer-events-none absolute inset-0" aria-hidden>{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ '--r': `${i * 25.7}deg`, background: COLORS[i % 4], animationDelay: `${(i % 3) * 40}ms` } as React.CSSProperties} />)}</span>

/** Bộ câu hỏi dùng chung cho quiz cuối bài và trang Câu đố. */
export function QuizRunner({ questions, onFinish, finishLabel = 'Xem kết quả' }: { questions: Question[]; onFinish: (correct: number) => void; finishLabel?: string }) {
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [correct, setCorrect] = useState(0)
  const q = questions[i]!
  const order = useMemo(() => shuffle(q.options.map((_, k) => k)), [q])
  const right = picked === q.answer
  const last = i === questions.length - 1
  const choose = (k: number) => {
    if (picked !== null) return
    setPicked(k)
    if (k === q.answer) setCorrect((c) => c + 1)
  }
  return (
    <div>
      <div className="mb-4 flex items-center gap-3"><div className="flex flex-1 gap-1.5" aria-hidden>{questions.map((_, k) => <span key={k} className={cx('h-1.5 flex-1 rounded-full transition-colors', k < i || (k === i && picked !== null) ? 'bg-accent' : 'bg-sunken dark:bg-line')} />)}</div><span className="num text-sm text-ink-3">Câu {i + 1} trên {questions.length}</span></div>
      <m.div key={i} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}>
        <h3 className="text-xl font-semibold">{q.q}</h3>
        <ul className="mt-4 space-y-2">
          {order.map((k) => {
            const state = picked === null ? 'idle' : k === q.answer ? 'right' : k === picked ? 'wrong' : 'dim'
            return (
              <li key={k} className="relative">
                <button type="button" onClick={() => choose(k)} aria-disabled={picked !== null}
                  className={cx('flex min-h-12 w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left font-medium transition', { idle: 'border-line bg-surface hover:border-accent hover:bg-accent-soft', right: 'border-good bg-money-soft text-ink', wrong: 'border-bad bg-bad-soft text-ink', dim: 'border-line text-ink-3' }[state])}>
                  <span className="flex-1">{q.options[k]}</span>
                  {state === 'right' && <Check size={20} className="pop text-good" aria-label="Đáp án đúng" />}
                  {state === 'wrong' && <X size={20} className="text-bad" aria-label="Chưa đúng" />}
                </button>
                {state === 'right' && right && <Burst />}
              </li>
            )
          })}
        </ul>
        <div aria-live="polite">{picked !== null && (
          <m.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
            <p className="rounded-2xl bg-sunken px-4 py-3 text-ink-2"><strong className={cx('font-semibold', right ? 'text-good' : 'text-bad')}>{right ? 'Đúng rồi. ' : 'Chưa đúng. '}</strong>{q.explain}</p>
            <Button className="mt-4" onClick={() => { if (last) onFinish(correct); else { setI(i + 1); setPicked(null) } }}>{last ? finishLabel : 'Câu tiếp theo'}</Button>
          </m.div>
        )}</div>
      </m.div>
    </div>
  )
}

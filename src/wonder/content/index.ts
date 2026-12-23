import { PART_A } from './a.ts'
import { PART_B } from './b.ts'
import type { Article, Evidence, TopicId } from './types.ts'

export type { Article, Evidence, Question, TopicId } from './types.ts'

export const TOPICS: Record<TopicId, string> = {
  psy: 'Tâm lý học đời thường',
  sci: 'Khoa học và vũ trụ',
  his: 'Lịch sử và văn minh',
  tech: 'Công nghệ và AI',
  life: 'Sự thật thú vị',
  eco: 'Kinh tế và tài chính',
  lang: 'Ngôn ngữ và văn hóa',
  think: 'Tư duy phản biện',
}
export const TOPIC_IDS = Object.keys(TOPICS) as TopicId[]
export const EVIDENCE: Record<Evidence, string> = {
  verified: 'Đã được kiểm chứng',
  mixed: 'Còn điều chỉnh hoặc tranh luận',
  open: 'Câu hỏi còn bỏ ngỏ',
}

const all = [...PART_A, ...PART_B]
/** Xếp xen kẽ chủ đề để hai ngày liên tiếp luôn khác chủ đề. */
export const ARTICLES: Article[] = Array.from({ length: 4 }, (_, i) => TOPIC_IDS.map((t) => all.filter((a) => a.topic === t)[i])).flat().filter((a): a is Article => a !== undefined)
export const byId = new Map(ARTICLES.map((a) => [a.id, a]))

const words = (a: Article) => [a.hook, ...a.body, a.example, a.why, a.evidenceNote].join(' ').split(/\s+/).length
/** Khoảng 200 tiếng mỗi phút với tiếng Việt, làm tròn lên. */
export const minutes = (a: Article) => Math.max(1, Math.ceil(words(a) / 200))

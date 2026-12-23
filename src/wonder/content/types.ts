export type TopicId = 'psy' | 'sci' | 'his' | 'tech' | 'life' | 'eco' | 'lang' | 'think'
/** verified: đồng thuận mạnh · mixed: đúng nhưng còn điều chỉnh/tranh luận · open: câu hỏi còn bỏ ngỏ */
export type Evidence = 'verified' | 'mixed' | 'open'
export interface Source { label: string; url: string }
export interface Question { q: string; options: string[]; answer: number; explain: string }
export interface Article {
  id: string
  topic: TopicId
  title: string
  /** Câu hỏi khơi gợi, hiện trên mặt trước của thẻ */
  hook: string
  body: string[]
  example: string
  why: string
  evidence: Evidence
  evidenceNote: string
  sources: Source[]
  quiz: Question[]
  cards: { front: string; back: string }[]
  related: string[]
  lab?: 'compound' | 'birthday' | 'rule246'
}

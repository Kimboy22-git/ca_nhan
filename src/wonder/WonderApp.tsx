import { Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { NotFound } from '../ui/NotFound.tsx'
import { Shell } from '../ui/Shell.tsx'
import { ArticlePage } from './ArticlePage.tsx'
import { byId } from './content/index.ts'
import { nextArticle, wonderStore } from './model.ts'
import { Cards, Journey, Library, QuizPage, Today } from './Pages.tsx'

export default function WonderApp() {
  const nav = useNavigate()
  const { pathname } = useLocation()
  const current = byId.get(/\/article\/([^/]+)/.exec(pathname)?.[1] ?? '')
  return (
    <Shell app="wonder" addLabel="Khám phá tiếp" onAdd={() => void nav(`/wonder/article/${nextArticle(wonderStore.get(), current).id}`)}>
      <Routes>
        <Route index element={<Today />} />
        <Route path="library" element={<Library />} />
        <Route path="quiz" element={<QuizPage />} />
        <Route path="cards" element={<Cards />} />
        <Route path="journey" element={<Journey />} />
        <Route path="article/:id" element={<ArticlePage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Shell>
  )
}

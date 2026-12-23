import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { NotFound } from './ui/NotFound.tsx'
import { Loading } from './ui/Shell.tsx'

const Home = lazy(() => import('./home/Home.tsx'))
const Settings = lazy(() => import('./home/Settings.tsx'))
const LifeApp = lazy(() => import('./life/LifeApp.tsx'))
const MoneyApp = lazy(() => import('./money/MoneyApp.tsx'))
const WonderApp = lazy(() => import('./wonder/WonderApp.tsx'))

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    // Chrome mới trả về Promise từ scrollTo, nên không được return giá trị này cho useEffect
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}
export function App() {
  return (
    <Suspense fallback={<Loading />}>
      <ScrollTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/life/*" element={<LifeApp />} />
        <Route path="/money/*" element={<MoneyApp />} />
        <Route path="/wonder/*" element={<WonderApp />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}

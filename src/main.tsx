import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource-variable/bricolage-grotesque'
import './index.css'
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App.tsx'
import { ErrorBoundary } from './ui/ErrorBoundary.tsx'
import { applyTheme, watchSystemTheme } from './lib/prefs.ts'
import { FeedbackProvider } from './ui/feedback.tsx'

// GitHub Pages thêm "/" vào cuối khi mở trực tiếp (/money/ thay vì /money). Bỏ đi để thanh điều hướng nhận đúng trang.
const { pathname, search, hash } = location
if (pathname.endsWith('/') && pathname !== import.meta.env.BASE_URL) history.replaceState(null, '', pathname.slice(0, -1) + search + hash)

applyTheme()
watchSystemTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user" transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}>
          <BrowserRouter basename={import.meta.env.BASE_URL}>
            <FeedbackProvider><App /></FeedbackProvider>
          </BrowserRouter>
        </MotionConfig>
      </LazyMotion>
    </ErrorBoundary>
  </StrictMode>,
)

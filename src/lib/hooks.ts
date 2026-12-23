import { useEffect, useState } from 'react'
import { today } from './date.ts'

/** Ngày hôm nay, tự cập nhật khi qua nửa đêm hoặc khi quay lại tab. */
export function useToday() {
  const [d, setD] = useState(today)
  useEffect(() => {
    const check = () => setD(today())
    const t = setInterval(check, 30_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  return d
}

export function useTitle(title: string) {
  useEffect(() => {
    document.title = title === 'Personal Universe' ? title : `${title} | Personal Universe`
  }, [title])
}

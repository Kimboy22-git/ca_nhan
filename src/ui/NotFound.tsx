import { Link } from 'react-router-dom'
import { useTitle } from '../lib/hooks.ts'
import { btn } from './kit.tsx'

export function NotFound() {
  useTitle('Không tìm thấy trang')
  return (
    <div className="mx-auto max-w-lg px-6 py-24">
      <h1 className="text-3xl font-semibold">Không có trang nào ở địa chỉ này</h1>
      <p className="mt-3 text-ink-2">Đường dẫn có thể bị gõ thiếu hoặc đã đổi tên.</p>
      <Link to="/" className={`${btn()} mt-6`}>Về trang chủ</Link>
    </div>
  )
}

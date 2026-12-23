import { Component, type ReactNode } from 'react'
import { btn } from './kit.tsx'

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    const { error } = this.state
    if (!error) return this.props.children
    // Sau khi cập nhật website, tab cũ có thể tìm tệp JS không còn tồn tại
    const stale = /dynamically imported module|importing a module|Failed to fetch/i.test(error.message)
    return (
      <div className="mx-auto max-w-lg px-6 py-24">
        <h1 className="text-3xl font-semibold">{stale ? 'Có phiên bản mới, hoặc bạn đang mất mạng' : 'Trang này gặp lỗi'}</h1>
        <p className="mt-3 text-ink-2">{stale ? 'Tải lại trang để dùng phiên bản mới nhất.' : 'Dữ liệu của bạn vẫn nằm nguyên trong trình duyệt. Tải lại trang thường sẽ khắc phục được.'}</p>
        {!stale && <pre className="mt-4 overflow-auto rounded-xl bg-sunken p-3 text-sm whitespace-pre-wrap">{error.message}</pre>}
        <div className="mt-6 flex gap-2">
          <button type="button" className={btn()} onClick={() => location.reload()}>Tải lại trang</button>
          <a className={btn('soft')} href={import.meta.env.BASE_URL}>Về trang chủ</a>
        </div>
      </div>
    )
  }
}

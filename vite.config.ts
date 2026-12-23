import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * Đường dẫn cơ sở (base path):
 *  - GitHub Actions tự truyền BASE_PATH (ví dụ "/personal-universe"), không cần sửa tay khi đổi tên repo.
 *  - Chạy ở máy: mặc định là "/".
 */
const raw = process.env.BASE_PATH ?? '/'
const base = `/${raw.replace(/^\/+|\/+$/g, '')}/`.replace('//', '/')

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  build: { target: 'safari15', chunkSizeWarningLimit: 600 },
})

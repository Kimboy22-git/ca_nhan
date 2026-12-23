import { APP_LABEL, SECTIONS, type AppId } from './routes.ts'
import { ARTICLES } from './wonder/content/index.ts'

/**
 * Mọi đường dẫn của website. scripts/postbuild.mjs tạo tệp HTML thật cho từng đường dẫn,
 * nhờ đó GitHub Pages không báo 404 khi mở trực tiếp hoặc tải lại trang.
 * Thêm trang mới: thêm vào SECTIONS trong routes.ts hoặc vào danh sách này.
 */
export interface StaticRoute { path: string; title: string; description?: string }
export const STATIC_ROUTES: StaticRoute[] = [
  { path: '/settings', title: 'Cài đặt và sao lưu' },
  ...(Object.keys(SECTIONS) as AppId[]).flatMap((app) => SECTIONS[app].map((s, i) => ({ path: s.path, title: i === 0 ? APP_LABEL[app] : `${s.label}: ${APP_LABEL[app]}` }))),
  ...ARTICLES.map((a) => ({ path: `/wonder/article/${a.id}`, title: a.title, description: a.hook })),
]

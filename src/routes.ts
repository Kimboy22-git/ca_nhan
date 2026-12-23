/** Các mục trong từng ứng dụng, dùng cho thanh điều hướng. */
export const SECTIONS = {
  life: [
    { path: '/life', label: 'Tổng quan' },
    { path: '/life/tasks', label: 'Nhiệm vụ' },
    { path: '/life/habits', label: 'Thói quen' },
    { path: '/life/goals', label: 'Mục tiêu' },
    { path: '/life/calendar', label: 'Lịch' },
    { path: '/life/notes', label: 'Ghi chú' },
  ],
  money: [
    { path: '/money', label: 'Tổng quan' },
    { path: '/money/transactions', label: 'Giao dịch' },
    { path: '/money/budgets', label: 'Ngân sách' },
    { path: '/money/reports', label: 'Báo cáo' },
    { path: '/money/tools', label: 'Công cụ' },
    { path: '/money/wallets', label: 'Ví' },
  ],
  wonder: [
    { path: '/wonder', label: 'Hôm nay' },
    { path: '/wonder/library', label: 'Thư viện' },
    { path: '/wonder/quiz', label: 'Câu đố' },
    { path: '/wonder/cards', label: 'Thẻ nhớ' },
    { path: '/wonder/journey', label: 'Hành trình' },
  ],
} as const
export type AppId = keyof typeof SECTIONS
export const APP_LABEL: Record<AppId, string> = { life: 'Life OS', money: 'Money Mirror', wonder: 'WonderLab' }


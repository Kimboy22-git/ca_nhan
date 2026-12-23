/** Dữ liệu mẫu CHỈ dùng cho kiểm thử, không được đóng gói vào website. */
import { addDays, monthKey, startOfMonth, addMonths } from '../../src/lib/date.ts'
export function seed(now: string) {
  const id = (() => { let n = 0; return () => `s${++n}` })()
  const c = '2026-01-01T00:00:00.000Z'
  const task = (title: string, due: string | null, priority = 'medium', status = 'todo', tags: string[] = []) => ({ id: id(), title, note: '', status, priority, due, tags, createdAt: c, completedOn: status === 'done' ? now : null })
  const tx = (type: string, amount: number, date: string, categoryId: string | null, note: string, walletId = 'bank', toWalletId: string | null = null) => ({ id: id(), type, amount, date, categoryId, walletId, toWalletId, method: 'transfer', note, createdAt: `${date}T0${(amount % 9)}:00:00.000Z` })
  const m = startOfMonth(now), p = addMonths(m, -1)
  const clip = (d: string) => (d > now ? now : d)
  const spend = [[1, 'home', 6500000, 'Tiền nhà'], [2, 'groceries', 740000, 'Đi chợ đầu tuần'], [3, 'food', 65000, 'Bún bò'], [5, 'transport', 320000, 'Đổ xăng'], [7, 'bills', 890000, 'Điện nước'], [9, 'food', 480000, 'Ăn tối cùng nhóm'], [11, 'shopping', 1250000, 'Áo khoác'], [13, 'groceries', 610000, ''], [15, 'health', 350000, 'Khám răng'], [17, 'fun', 240000, 'Xem phim'], [19, 'food', 155000, 'Cà phê với Lan'], [21, 'education', 990000, 'Khóa học tiếng Anh giao tiếp nâng cao dành cho người đi làm, học phí trả trước ba tháng']] as const
  return {
    life: {
      tasks: [task('Gửi báo cáo tuần cho nhóm và nhớ đính kèm https://example.com/mot-duong-dan-rat-dai-khong-co-khoang-trang-nao-ca-de-thu-tran-dong', now, 'high', 'doing', ['công việc']), task('Gia hạn bảo hiểm xe', addDays(now, -2), 'high', 'todo', ['giấy tờ']), task('Mua quà sinh nhật mẹ', addDays(now, 3), 'medium', 'todo', ['gia đình']), task('Đặt lịch khám răng định kỳ', addDays(now, 6), 'low'), task('Dọn thư mục ảnh', null, 'low'), task('Trả sách thư viện', now, 'medium', 'done')],
      habits: [{ id: id(), name: 'Đọc 10 trang sách', days: [0, 1, 2, 3, 4, 5, 6], createdOn: addDays(now, -60), log: Array.from({ length: 50 }, (_, i) => addDays(now, -i - 1)).filter((_, i) => i < 9 || i % 3).sort() }, { id: id(), name: 'Chạy bộ buổi sáng', days: [0, 2, 4], createdOn: addDays(now, -40), log: [addDays(now, -1), addDays(now, -4)].sort() }],
      goals: [{ id: id(), title: 'Thi IELTS đạt 7.0', why: 'Để nộp hồ sơ thạc sĩ mùa thu năm sau.', deadline: addDays(now, 120), manual: 0, createdOn: m, steps: ['Làm bài thi thử đầu tiên', 'Học xong 1.000 từ', 'Viết 20 bài luận', 'Đăng ký ngày thi'].map((t, i) => ({ id: id(), title: t, done: i < 2 })) }, { id: id(), title: 'Chạy được 10 km', why: '', deadline: null, manual: 45, createdOn: m, steps: [] }],
      notes: [{ id: id(), title: 'Ý tưởng cho kỳ nghỉ', body: 'Đà Lạt hoặc Quy Nhơn.\nHỏi Lan xem tuần nào rảnh.\nĐặt vé trước ngày 10.', pinned: true, updatedAt: c }, { id: id(), title: '', body: 'Câu hay: hỏi điều gì sẽ chứng minh mình sai.', pinned: false, updatedAt: c }],
      events: [{ id: id(), title: 'Họp phụ huynh đầu học kỳ hai cùng giáo viên chủ nhiệm và ban giám hiệu', date: addDays(now, 1), start: '18:30', end: '20:00', place: 'Trường tiểu học' }, { id: id(), title: 'Cưới Minh và Hà', date: addDays(now, 5), start: null, end: null, place: 'Hải Phòng' }],
    },
    money: {
      txs: [tx('income', 24000000, m, 'salary', 'Lương'), tx('income', 24000000, p, 'salary', 'Lương'), tx('transfer', 3000000, m, null, 'Rút tiền mặt', 'bank', 'cash'),
        ...spend.map(([d, cat, a, n]) => tx('expense', a, clip(addDays(m, d - 1)), cat, n)), ...spend.map(([d, cat, a]) => tx('expense', Math.round((a * (d % 2 ? 0.8 : 1.15)) / 1000) * 1000, addDays(p, d - 1), cat, ''))],
      budgets: { [monthKey(now)]: { food: 800000, groceries: 3000000, shopping: 1000000, fun: 1000000 } }, recurring: [],
      wallets: [{ id: 'cash', name: 'Tiền mặt', opening: 500000 }, { id: 'bank', name: 'Tài khoản ngân hàng', opening: 12000000 }],
    },
    wonder: { read: { 'hoc-ngat-quang': addDays(now, -1), 'ngay-sao-kim': addDays(now, -1), 'lai-kep': now, 'ot-cay': addDays(now, -3) }, saved: ['lai-kep'], quiz: { 'lai-kep': 2, 'ot-cay': 1 }, cards: { 'lai-kep:0': true }, days: [addDays(now, -3), addDays(now, -1), now], opened: null },
  }
}

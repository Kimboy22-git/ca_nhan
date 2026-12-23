import { ArrowLeft, Download, HardDrive, Monitor, Moon, Sun, Trash2, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { APP_NAMES, exportBackup, readBackup, resetApp, restoreBackup, type AppKey, type BackupPreview } from '../lib/backup.ts'
import { useTitle } from '../lib/hooks.ts'
import { prefsStore, setTheme } from '../lib/prefs.ts'
import { lifeStore, type LifeData } from '../life/model.ts'
import { moneyStore, type MoneyData } from '../money/model.ts'
import { useFeedback } from '../ui/feedback-context.ts'
import { btn, Button, Card, CardTitle, Field, PageHeader, Segmented, Sheet } from '../ui/kit.tsx'
import { Planet } from '../ui/Orbits.tsx'
import { wonderStore, type WonderData } from '../wonder/model.ts'

const KEYS: AppKey[] = ['life', 'money', 'wonder']
const describe = {
  life: (d: LifeData) => `${d.tasks.length} nhiệm vụ, ${d.habits.length} thói quen, ${d.goals.length} mục tiêu, ${d.notes.length} ghi chú, ${d.events.length} sự kiện`,
  money: (d: MoneyData) => `${d.txs.length} giao dịch, ${Object.keys(d.budgets).length} tháng có ngân sách, ${d.wallets.length} ví`,
  wonder: (d: WonderData) => `${Object.keys(d.read).length} bài đã đọc, ${d.saved.length} bài đã lưu`,
}
const count = (key: AppKey, b: BackupPreview) => (key === 'life' ? b.life && describe.life(b.life) : key === 'money' ? b.money && describe.money(b.money) : b.wonder && describe.wonder(b.wonder))

export default function Settings() {
  useTitle('Cài đặt và sao lưu')
  const { hash } = useLocation()
  const prefs = prefsStore.use()
  const life = lifeStore.use()
  const money = moneyStore.use()
  const wonder = wonderStore.use()
  const { toast, confirm } = useFeedback()
  const file = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<BackupPreview | null>(null)
  const [picked, setPicked] = useState<AppKey[]>([])
  const [error, setError] = useState<string | null>(null)
  const current: Record<AppKey, string> = { life: describe.life(life), money: describe.money(money), wonder: describe.wonder(wonder) }

  useEffect(() => { if (hash === '#sao-luu') document.getElementById('sao-luu')?.scrollIntoView() }, [hash])

  const load = async (f: File | undefined) => {
    if (!f) return
    setError(null)
    try {
      if (f.size > 20_000_000) throw new Error('Tệp quá lớn (trên 20 MB).')
      const b = readBackup(await f.text())
      setPreview(b)
      setPicked(KEYS.filter((k) => b[k]))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không đọc được tệp.')
    }
    if (file.current) file.current.value = ''
  }
  const remove = async (k: AppKey) => {
    if (await confirm({ title: `Xóa toàn bộ dữ liệu ${APP_NAMES[k]}?`, body: `Sẽ xóa ${current[k]}. Không thể hoàn tác. Hai ứng dụng còn lại không bị ảnh hưởng.`, action: 'Xóa tất cả' })) {
      resetApp(k)
      toast(`Đã xóa dữ liệu ${APP_NAMES[k]}`)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pt-4 pb-20 sm:px-6">
      <Link to="/" className={`${btn('ghost')} mb-4 -ml-3`}><ArrowLeft size={18} aria-hidden />Trang chủ</Link>
      <main id="main" className="space-y-4">
        <PageHeader title="Cài đặt và sao lưu" />
        <Card>
          <CardTitle>Giao diện</CardTitle>
          <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-sm font-medium text-ink-2">Chế độ màu</p>
              <Segmented full label="Chế độ màu" value={prefs.theme} onChange={setTheme} options={[{ value: 'light', label: 'Sáng', icon: Sun }, { value: 'dark', label: 'Tối', icon: Moon }, { value: 'system', label: 'Theo máy', icon: Monitor }]} />
            </div>
            <Field label="Tên bạn muốn được chào" hint="Không bắt buộc, chỉ hiện trên trang chủ.">
              {(p) => <input {...p} className="control" maxLength={40} value={prefs.name} onChange={(e) => prefsStore.set((s) => ({ ...s, name: e.target.value }))} />}
            </Field>
          </div>
        </Card>

        <Card id="sao-luu" className="scroll-mt-4">
          <CardTitle hint={prefs.lastBackup ? `Lần xuất gần nhất: ${new Date(prefs.lastBackup).toLocaleString('vi-VN')}` : 'Bạn chưa xuất tệp sao lưu nào từ trình duyệt này.'}>Sao lưu và khôi phục</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Button icon={Download} onClick={() => { exportBackup(); toast('Đã xuất tệp sao lưu') }}>Xuất tệp JSON</Button>
            <Button variant="soft" icon={Upload} onClick={() => file.current?.click()}>Khôi phục từ tệp</Button>
            <input ref={file} type="file" accept=".json,application/json" className="hidden" aria-label="Chọn tệp sao lưu" onChange={(e) => void load(e.target.files?.[0])} />
          </div>
          {error && <p role="alert" className="mt-4 rounded-xl bg-bad-soft px-4 py-3 text-bad">{error}</p>}
          <div className="mt-6 border-t border-line pt-5 text-ink-2">
            <h3 className="mb-2 font-semibold">Cách giữ dữ liệu an toàn</h3>
            <ol className="list-decimal space-y-1.5 pl-5">
              <li>Bấm “Xuất tệp JSON” mỗi tuần một lần, hoặc trước khi dọn dẹp trình duyệt.</li>
              <li>Cất tệp ở nơi riêng tư như iCloud Drive hay ổ cứng ngoài. Tệp chứa dữ liệu tài chính và không được mã hóa.</li>
              <li>Sang máy mới: mở website, bấm “Khôi phục từ tệp” và chọn tệp vừa chép sang.</li>
            </ol>
          </div>
        </Card>

        <Card>
          <CardTitle>Dữ liệu nằm ở đâu</CardTitle>
          <div className="flex gap-3 text-ink-2">
            <HardDrive className="mt-0.5 shrink-0 text-accent" size={20} aria-hidden />
            <div className="space-y-2">
              <p>Mọi thứ bạn nhập được lưu trong bộ nhớ của trình duyệt này, trên máy này. Website không có đăng nhập, không có máy chủ và không gửi dữ liệu của bạn đi đâu. Dữ liệu cũng không tự đồng bộ sang điện thoại hay trình duyệt khác.</p>
              <p><strong className="font-semibold text-ink">Xóa dữ liệu trình duyệt sẽ xóa luôn dữ liệu ở đây.</strong> Cửa sổ ẩn danh cũng xóa khi đóng. Safari có thể tự xóa dữ liệu của trang bạn không ghé lại trong thời gian dài, nên hãy sao lưu đều.</p>
            </div>
          </div>
        </Card>

        <Card>
          <CardTitle hint="Xóa riêng từng ứng dụng. Hãy xuất tệp sao lưu trước nếu bạn còn phân vân.">Xóa dữ liệu</CardTitle>
          <ul className="divide-y divide-line">
            {KEYS.map((k) => (
              <li key={k} className="flex items-center gap-3 py-3">
                <Planet app={k} size={36} />
                <div className="min-w-0 flex-1"><p className="font-medium">{APP_NAMES[k]}</p><p className="text-sm text-ink-3">{current[k]}</p></div>
                <Button variant="soft" size="sm" icon={Trash2} className="text-bad" onClick={() => void remove(k)} aria-label={`Xóa dữ liệu ${APP_NAMES[k]}`}>Xóa</Button>
              </li>
            ))}
          </ul>
        </Card>
      </main>

      {preview && (
        <Sheet title="Khôi phục từ tệp này?" onClose={() => setPreview(null)}>
          <p className="text-ink-2">{preview.exportedAt ? `Tệp được xuất lúc ${new Date(preview.exportedAt).toLocaleString('vi-VN')}. ` : ''}Dữ liệu hiện có của các ứng dụng được chọn sẽ bị <strong className="font-semibold text-ink">thay thế hoàn toàn</strong>.</p>
          <ul className="mt-4 space-y-2">
            {KEYS.filter((k) => preview[k]).map((k) => (
              <li key={k}>
                <label className="flex items-start gap-3 rounded-2xl border border-line p-3">
                  <input type="checkbox" className="mt-1 size-5 accent-[var(--accent)]" checked={picked.includes(k)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, k] : p.filter((x) => x !== k)))} />
                  <span><span className="font-medium">{APP_NAMES[k]}</span><span className="block text-sm text-ink-2">Trong tệp: {count(k, preview)}</span><span className="block text-sm text-ink-3">Hiện có: {current[k]}</span></span>
                </label>
              </li>
            ))}
          </ul>
          {preview.issues.length > 0 && <div className="mt-4 rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn"><p className="font-semibold">Một số mục không hợp lệ và sẽ được bỏ qua:</p><ul className="mt-1 list-disc pl-5">{preview.issues.map((i) => <li key={i}>{i}</li>)}</ul></div>}
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="soft" onClick={() => setPreview(null)}>Hủy</Button>
            <Button variant="danger" disabled={!picked.length} onClick={() => { const ok = restoreBackup(preview, picked); setPreview(null); if (ok) toast('Đã khôi phục dữ liệu') }}>Thay thế dữ liệu</Button>
          </div>
        </Sheet>
      )}
    </div>
  )
}

# Personal Universe

*Your life, your money, your curiosity.*

Bộ ba ứng dụng cá nhân chạy hoàn toàn trong trình duyệt:

| Ứng dụng | Dùng để | Đường dẫn |
|---|---|---|
| **Life OS** | Nhiệm vụ, thói quen, mục tiêu, lịch, ghi chú | `/life` |
| **Money Mirror** | Thu chi, ngân sách, báo cáo, tiết kiệm, CSV | `/money` |
| **WonderLab** | 32 bài kiến thức có nguồn, quiz, thẻ ghi nhớ | `/wonder` |

Không có máy chủ, không đăng nhập, không API key. Dữ liệu nằm trong trình duyệt của bạn.

---

## 1. Đưa lên GitHub Pages lần đầu

Cần: một tài khoản GitHub và ứng dụng [GitHub Desktop](https://desktop.github.com) (cách A) hoặc `git` (cách B).

> Gói GitHub miễn phí chỉ dùng được Pages với repository **Public**. Mã nguồn sẽ công khai, nhưng dữ liệu bạn nhập thì không: nó chỉ nằm trong trình duyệt của bạn.

### Bước 1: Tạo repository và đẩy mã lên

**Cách A: GitHub Desktop (dễ nhất)**

1. Giải nén dự án, ví dụ vào `Documents/personal-universe`.
2. Mở GitHub Desktop, chọn **File → Add Local Repository**, trỏ tới thư mục đó.
3. Ứng dụng báo thư mục chưa phải repository: bấm **create a repository**, đặt tên `ca_nhan`, phần *Git ignore* chọn **None** (dự án đã có sẵn), rồi bấm **Create Repository**.
4. Bấm **Publish repository**, **bỏ chọn** *Keep this code private*, rồi xác nhận.

**Cách B: dòng lệnh**

1. Vào <https://github.com/new>, đặt tên `ca_nhan`, chọn **Public**, không tích thêm README hay .gitignore, bấm **Create repository**.
2. Mở Terminal:

```bash
cd ~/Documents/personal-universe
git init -b main
git add .
git commit -m "Phiên bản đầu tiên"
git remote add origin https://github.com/Kimboy22-git/ca_nhan.git
git push -u origin main
```

> Đừng kéo thả tệp lên trang web GitHub: Finder ẩn thư mục `.github`, nên phần tự động deploy rất dễ bị thiếu.

### Bước 2: Bật GitHub Pages

Trong repository: **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions**. Không cần bấm lưu.

### Bước 3: Chạy deploy

Lần đẩy đầu tiên có thể đã chạy **trước khi** bạn bật Pages và báo lỗi đỏ. Điều đó bình thường. Vào tab **Actions**, chọn *Build và deploy lên GitHub Pages*, bấm **Run workflow → Run workflow**.

Vòng tròn vàng là đang chạy, dấu tích xanh là xong. Thường mất một đến vài phút.

### Bước 4: Lấy đường link

Đường link nằm ở **Settings → Pages**, và trong ô *deploy* của lần chạy vừa xong. Nó có dạng:

```
https://kimboy22-git.github.io/ca_nhan/
```

Trên iPhone: mở link bằng Safari, bấm Chia sẻ, chọn **Thêm vào MH chính** để mở như một ứng dụng.

---

## 2. Cập nhật website

Sửa mã, rồi trong GitHub Desktop bấm **Commit to main** và **Push origin**. Hoặc:

```bash
git add . && git commit -m "Mô tả thay đổi" && git push
```

GitHub tự kiểm tra lỗi, chạy test, build và deploy. Nếu test hỏng, website cũ vẫn giữ nguyên. Dữ liệu người dùng đã nhập không bị ảnh hưởng khi cập nhật, **miễn là địa chỉ website không đổi**. Trước khi đổi tên repo hoặc tên miền, hãy xuất tệp sao lưu.

---

## 3. Dữ liệu và sao lưu

- Dữ liệu lưu trong LocalStorage của trình duyệt, ở các khóa `pu:life`, `pu:money`, `pu:wonder`, `pu:prefs`.
- **Không tự đồng bộ** giữa các thiết bị hay các trình duyệt.
- **Xóa dữ liệu trình duyệt là mất dữ liệu** nếu chưa sao lưu. Safari có thể tự xóa dữ liệu của trang lâu không mở.
- Sao lưu: **Cài đặt → Xuất tệp JSON**, nên làm mỗi tuần. Tệp không mã hóa, hãy cất nơi riêng tư.
- Khôi phục hoặc chuyển máy: **Cài đặt → Khôi phục từ tệp**. Bạn được xem trước và chọn ứng dụng muốn thay thế.
- `.gitignore` đã chặn tệp sao lưu và CSV xuất ra, tránh lỡ tay đưa lên GitHub.
- Mọi trang `*.github.io` của cùng một tài khoản dùng chung một vùng lưu trữ. Đừng chạy mã lạ trên tài khoản GitHub đang chứa website này.

### Quy tắc tính tiền

- Số tiền là số nguyên đồng. **Thu chi ròng** = tổng thu − tổng chi, theo ngày giao dịch trong kỳ.
- **Số dư ví** = số dư ban đầu + thu − chi − chuyển đi + chuyển đến. Chuyển ví không tính là thu hay chi.
- Kỳ chưa kết thúc chỉ so với đúng số ngày tương ứng của kỳ trước.
- Tỷ lệ ngân sách chỉ tính các danh mục đã đặt giới hạn. Vàng từ 80%, đỏ khi vượt 100%.
- Khoản định kỳ được ghi khi bạn mở ứng dụng, mỗi kỳ đúng một lần. Ngày 31 tự lùi về cuối tháng ngắn.

---

## 4. Chạy trên máy

Cần Node.js 22.18 trở lên ([nodejs.org](https://nodejs.org), bản LTS).

```bash
npm install
npm run dev            # mở http://localhost:5173
npm run check          # kiểm tra kiểu + lint + test + build
npm run check:sources  # kiểm tra mọi link nguồn của WonderLab, đối chiếu tên bài báo với Crossref
```

Thử bản build đúng như trên GitHub Pages:

```bash
BASE_PATH=/personal-universe npm run build && npm run preview
```

Kiểm thử bằng trình duyệt thật:

```bash
npx playwright install chromium webkit
npm run test:e2e            # Chrome, máy tính và điện thoại
SAFARI=1 npm run test:e2e   # thêm Safari và iPhone
```

---

## 5. Xử lý lỗi thường gặp

| Hiện tượng | Nguyên nhân và cách sửa |
|---|---|
| Actions báo đỏ ở bước *configure-pages*, có chữ `Get Pages site failed` | Chưa bật Pages. Làm Bước 2 rồi chạy lại workflow. |
| Không thấy workflow nào trong tab Actions | Thiếu thư mục `.github`. Trong Finder bấm `Cmd + Shift + .` để thấy tệp ẩn, rồi commit lại. |
| Mở link thấy 404 của GitHub | Deploy chưa xong, repo đang Private ở gói miễn phí, hoặc *Source* chưa phải *GitHub Actions*. |
| **Trang trắng** | Thường do *Source* đang là *Deploy from a branch* nên GitHub phục vụ mã nguồn thô. Đổi sang *GitHub Actions* và chạy lại. |
| Thiếu CSS/JS, Console báo 404 ở `/assets/...` | Build sai base path. Đừng tự sửa `base` trong `vite.config.ts`, workflow đã truyền giá trị đúng. |
| Trang con bị 404 khi tải lại | Trang mới chưa có trong `src/routes.ts` hoặc `src/static-routes.ts`. Thêm vào để có tệp HTML riêng. |
| Vẫn thấy bản cũ | Tải lại bằng `Cmd + Shift + R`. GitHub có thể giữ bản đệm khoảng 10 phút. |
| Dữ liệu "biến mất" | Bạn đang ở trình duyệt khác, cửa sổ ẩn danh, hoặc địa chỉ khác. Mở đúng nơi cũ hoặc khôi phục từ JSON. |

---

## 6. Cấu trúc dự án

```
src/
  main.tsx, App.tsx      khởi động và định tuyến
  index.css              hệ thống thiết kế: màu sáng/tối, màu từng ứng dụng, hiệu ứng
  routes.ts              các mục trong thanh điều hướng
  static-routes.ts       danh sách trang cần tạo tệp HTML
  lib/                   ngày tháng, lưu trữ, sao lưu, tiện ích
  ui/                    thành phần dùng chung: nút, thẻ, hộp thoại, khung trang
  home/                  trang chủ, sơ đồ quỹ đạo, cài đặt
  life/                  model.ts (dữ liệu + phép tính) và giao diện
  money/                 model.ts, calc.ts (mọi phép tính), csv.ts và giao diện
  wonder/                content/ (32 bài), model.ts, Art.tsx (hình vẽ), Labs.tsx (tương tác)
scripts/                 tạo trang tĩnh, máy chủ giả lập Pages, kiểm tra nguồn
tests/unit, tests/e2e    kiểm thử
.github/workflows/       tự động deploy
```

## 7. Thêm tính năng sau này

- **Thêm bài WonderLab:** chép một bài trong `src/wonder/content/`, đổi `id` và nội dung, vẽ hình cùng `id` trong `Art.tsx`. Mỗi chủ đề cần cùng số bài vì lịch mỗi ngày xếp theo vòng: tăng số `4` trong `content/index.ts` và cập nhật test tương ứng.
- **Đổi màu:** sửa các biến ở đầu `src/index.css`. Test tương phản sẽ báo nếu chữ khó đọc.
- **Thêm trường dữ liệu:** sửa kiểu và hàm `parse…` trong `model.ts`, có giá trị mặc định cho dữ liệu cũ để bản sao lưu cũ vẫn nhập được.
- **Thêm trang:** khai báo trong `routes.ts`, thêm biểu tượng trong `ui/Shell.tsx` và `<Route>` trong `…App.tsx`.
- **Thêm AI (tùy chọn):** cho người dùng tự nhập key lúc chạy. Không ghi key vào mã nguồn, vì mọi thứ trên GitHub Pages đều công khai.
- **Hướng nên làm tiếp:** dùng ngoại tuyến (PWA), nhắc việc, đồng bộ qua dịch vụ riêng của bạn.

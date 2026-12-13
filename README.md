# Website Dự Đoán Điểm Số Qua Số Giờ Tự Học Bằng Mô Hình AI By TeeTan

Website chạy **100% miễn phí trên Cloudflare Pages (`*.pages.dev`)** kết hợp **Cloudflare Pages Functions** và **Cloudflare D1** để lưu dữ liệu đóng góp và tham số `a`, `b`. Phần huấn luyện mô hình AI giữ nguyên file `training.py` chạy trực tiếp trên máy cá nhân.

## 1. Cấu trúc thư mục

- `public/` — Giao diện trang chủ (`index.html`), trang quản trị (`admin.html`), CSS (`styles.css`), JS (`app.js`, `admin.js`) và bộ dữ liệu gốc 497 dòng (`base-data.txt`).
- `functions/api/` — Cloudflare Pages Functions API (`/api/model`, `/api/submissions`, `/api/admin/*`).
- `lib/` — Xác thực Admin, kiểm tra dữ liệu và thao tác Cloudflare D1 (tự động tạo bảng khi chạy lần đầu).
- `wrangler.toml` — Cấu hình Cloudflare Pages (mật khẩu mặc định `ADMIN_PASSWORD = "teetan1402"`).

## 2. Đẩy lên Cloudflare Pages (`*.pages.dev`) qua GitHub

1. Đẩy thư mục `webdudoan` lên 1 repository trên GitHub của bạn.
2. Vào **Cloudflare Dashboard → Storage & Databases → D1 SQL Database → Create** → đặt tên ví dụ `webdudoan-db`.
3. Vào **Workers & Pages → Create → Pages → Connect to Git** → chọn repo vừa đẩy:
   - **Framework preset:** `None`
   - **Build command:** *(để trống)*
   - **Build output directory:** `public`
   - Nhấn **Save and Deploy**.
4. Gắn D1 Database vào Pages project:
   - Vào **Pages project → Settings → Bindings → Add → D1 database**
   - **Variable name:** `DB`
   - **D1 database:** chọn `webdudoan-db`
   - *(Tùy chọn)* Vào **Settings → Variables and Secrets** để đổi `ADMIN_PASSWORD` nếu muốn (mặc định đang là `teetan1402`).
5. Vào tab **Deployments → Retry deployment** (1 lần duy nhất sau khi gắn `DB`) là xong!

## 3. Quy trình train lại AI trên máy bằng `training.py`

1. Truy cập `https://<ten-web>.pages.dev/admin` và đăng nhập bằng mật khẩu `teetan1402`.
2. Kiểm tra/xóa dữ liệu spam, sau đó bấm **"Tải data.txt đầy đủ (Gốc + Mới)"**.
3. Chép đè file `data.txt` vừa tải vào `d:\DuDoanAI\data.txt`, rồi chạy `python training.py` trên máy để ra tham số mới trong `tsn.txt`.
4. Quay lại trang `/admin`, dán dòng trong `tsn.txt` vào ô dán nhanh (hoặc nhập trực tiếp `a`, `b`) → bấm **Lưu tham số a, b lên website**. Toàn bộ người dùng sẽ nhận ngay công thức mới!

## 4. Chạy thử trên máy (Local)

```bash
npm install
npm test
npm run dev
```

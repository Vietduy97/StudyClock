# PERSONAL STUDY TRACKER

Ứng dụng web quản lý thời gian và tiến độ học tập cá nhân với giao diện Dark Modern Dashboard, tối giản, đáp ứng tốt trên desktop và mobile. Toàn bộ dữ liệu được lưu tự động trên `LocalStorage`, không cần backend, database hay đăng nhập, sẵn sàng đưa lên GitHub và deploy trực tiếp trên Vercel.

## Tính năng chính

1. **Dashboard tổng quan**
   - Đồng hồ đếm ngược tổng, tổng thời gian đã học của 6 môn, tiến độ học tập chung (%).
   - Thống kê trực tiếp từ dữ liệu thực tế của 6 môn và 90 tuần: số tuần hoàn thành (`100%`), đang thực hiện (`10%–90%`), chưa bắt đầu (`0%`), môn có tiến độ cao nhất và thấp nhất.
   - Hiển thị ngày hiện tại và trạng thái các bộ đếm đang chạy.

2. **Đồng hồ đếm ngược tổng (> 24 giờ)**
   - Nhập giờ, phút, giây tùy ý (hỗ trợ vượt quá 24 giờ như `50h`, `60h`, `100h+`).
   - Hiển thị `HH:MM:SS` không giới hạn ở 24 giờ.
   - Đầy đủ `Start`, `Pause`, `Resume`, `Reset`, hiển thị trạng thái hoàn thành khi về `00:00:00`.
   - Tính toán hoàn toàn dựa trên `Date.now()` và timestamp thực tế; giữ chính xác sau khi reload, ẩn tab, sleep hoặc đóng mở lại trình duyệt.

3. **Quản lý 6 môn học độc lập**
   - 6 môn hoạt động hoàn toàn độc lập, cho phép chạy nhiều bộ đếm song song.
   - Chỉnh sửa tên môn học và mục tiêu số giờ (hỗ trợ số thập phân như `15.5`, `24.25`) mà không làm mất lịch sử.
   - Hiển thị tổng thời gian đã học (không cho chỉnh sửa trực tiếp), thời gian còn lại so với mục tiêu, phần trăm hoàn thành mục tiêu và progress bar.
   - Khi đạt 100% mục tiêu, bộ đếm vẫn tiếp tục chạy (không tự động dừng).
   - Reset bộ đếm yêu cầu xác nhận và không ảnh hưởng đến tiến độ 15 tuần.

4. **Theo dõi tiến độ 15 tuần cho từng môn**
   - 6 tab tự động đồng bộ theo tên môn người dùng nhập.
   - Mỗi môn có bảng 15 tuần (`Tuần 1` – `Tuần 15`) với các nút `-10%` và `+10%`, giới hạn nghiêm ngặt từ `0%` đến `100%`.
   - Reset tiến độ 15 tuần có xác nhận và không ảnh hưởng đến timer.

5. **Công thức tính tiến độ chính xác**
   - Tiến độ mỗi môn: `(W1 + W2 + ... + W15) / 15`
   - Tiến độ chung 6 môn: `Tổng tiến độ của 90 tuần / 90`
   - Hiển thị chính xác với 2 chữ số thập phân, tự động cập nhật ngay khi thay đổi bất kỳ tuần nào.

6. **Lưu trữ & Độ chính xác**
   - Tự động lưu và khôi phục toàn bộ trạng thái qua `LocalStorage`.
   - Chống thời gian âm và bảo vệ tổng thời gian đã học không bị giảm nếu đồng hồ hệ thống bị chỉnh lùi.

## Tech Stack

- **Next.js** (App Router) + **TypeScript**
- **Tailwind CSS**
- **Lucide React**
- **LocalStorage**

## Cấu trúc thư mục

```text
study-tracker/
├── package.json
├── tsconfig.json
├── next.config.ts
├── postcss.config.mjs
├── README.md
└── src/
    ├── app/
    │   ├── globals.css
    │   ├── layout.tsx
    │   └── page.tsx
    ├── components/
    │   ├── ConfirmModal.tsx
    │   ├── Header.tsx
    │   ├── MasterCountdownCard.tsx
    │   ├── OverallStatsPanel.tsx
    │   ├── StudyTrackerApp.tsx
    │   ├── SubjectOverviewGrid.tsx
    │   ├── SubjectTabs.tsx
    │   ├── SubjectTimerCard.tsx
    │   └── WeeklyTrackerTable.tsx
    ├── hooks/
    │   └── useStudyTracker.ts
    ├── lib/
    │   ├── constants.ts
    │   ├── stats.ts
    │   ├── storage.ts
    │   └── time.ts
    └── types/
        └── study.ts
```

## Cài đặt và chạy local

Yêu cầu: **Node.js 18.18+** (khuyến nghị Node.js 20 LTS hoặc 22 LTS).

```bash
# 1. Di chuyển vào thư mục dự án
cd study-tracker

# 2. Cài đặt dependencies
npm install

# 3. Chạy môi trường phát triển
npm run dev
```

Mở trình duyệt tại [http://localhost:3000](http://localhost:3000).

### Kiểm tra TypeScript & Production Build

```bash
npm run typecheck
npm run build
npm run start
```

## Đưa lên GitHub

```bash
cd study-tracker
git init
git add .
git commit -m "Initial commit: Personal Study Tracker"
git branch -M main
git remote add origin https://github.com/<username>/<repo-name>.git
git push -u origin main
```

## Deploy trực tiếp lên Vercel

1. Truy cập [https://vercel.com](https://vercel.com) và đăng nhập bằng tài khoản GitHub.
2. Chọn **Add New... → Project** và import repository vừa tạo.
3. Nếu repository chứa thư mục `study-tracker` ở cấp con, thiết lập **Root Directory** là `study-tracker` (nếu push trực tiếp từ bên trong `study-tracker` thì giữ mặc định `./`).
4. Giữ nguyên Framework Preset là **Next.js** (Build Command: `npm run build`).
5. Nhấn **Deploy** — ứng dụng sẽ được build và cấp URL trực tuyến sau khoảng 1 phút.

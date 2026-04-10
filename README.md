# 📰 Nhịp Đập Tin Tức (News Pulse)

[![Tech Stack](https://img.shields.io/badge/Stack-Next.js%20|%20NestJS%20|%20Prisma-blue)](https://github.com/hoclaptrinh33/NEWS-Nhip-Dap-Tin-Tuc)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

**Nhịp Đập Tin Tức** là một nền tảng quản lý và xuất bản tin tức hiện đại, được xây dựng với cấu trúc Monorepo hiệu năng cao. Hệ thống tích hợp AI để tự động tóm tắt nội dung, cung cấp trải nghiệm đọc tin nhanh chóng và quản trị nội dung chuyên nghiệp.

---

## ✨ Tính năng chính

### 📝 Hệ quản trị nội dung (CMS)
- **Editor hiện đại**: Trình soạn thảo Rich Text dựa trên Tiptap với khả năng chèn ảnh, định dạng chuyên nghiệp.
- **Quy trình kiểm duyệt**: Quản lý bài viết từ nháp, đang chờ duyệt đến xuất bản.
- **AI Analytics**: Tự động tạo tóm tắt và đánh dấu bài viết nổi bật bằng trí tuệ nhân tạo.

### 🌐 Trang tin công cộng (Public Site)
- **Giao diện mượt mà**: Xây dựng bằng Next.js 15, tối ưu SEO và tốc độ tải trang.
- **Widgets thông minh**: Cập nhật thông tin thời tiết, tỷ giá, chứng khoán thời gian thực.
- **Tìm kiếm & Phân loại**: Hệ thống phân loại tin tức đa cấp và tìm kiếm nhanh chóng.

### ⚙️ Hạ tầng & Giám sát
- **Giám sát thời gian thực**: Tích hợp Prometheus và Grafana để theo dõi sức khỏe hệ thống.
- **Xử lý ngầm**: Sử dụng BullMQ & Redis để xử lý các tác vụ nặng (gửi mail, AI processing).

---

## 🛠 Bộ công nghệ (Tech Stack)

| Thành phần | Công nghệ |
|---|---|
| **Frontend** | Next.js 15 (App Router), React 18, Tailwind CSS |
| **Backend** | NestJS 11, TypeScript |
| **Database** | PostgreSQL, Prisma ORM |
| **Caching/Queue** | Redis, BullMQ |
| **Monitoring** | Prometheus, Grafana, Grafana Loki |
| **Media** | Cloudinary |
| **Testing** | Playwright (E2E), Jest (Unit/Integration) |

---

## 📂 Cấu trúc dự án

```text
.
├── apps/
│   ├── web/          # Frontend Next.js dành cho độc giả
│   ├── cms-api/      # Backend NestJS quản lý dữ liệu và logic
│   └── workers/      # Xử lý các tác vụ nền (AI, Email, Sync)
├── packages/
│   ├── ui/           # Thư viện component giao diện dùng chung
│   └── shared-types/ # Định nghĩa kiểu dữ liệu dùng chung (Typescript)
├── infra/            # Cấu hình Docker, Monitoring, Logging
├── docs/             # Tài liệu chi tiết về dự án (C4 Model, Business Logic)
└── baocao/           # Bản thuyết trình và Mockup thiết kế
```

---

## 🚀 Cài đặt nhanh

### Yêu cầu hệ thống
- Node.js 18+
- Docker & Docker Compose
- Tài khoản Cloudinary (cho quản lý ảnh)

### Các bước cài đặt

1. **Clone repository:**
   ```bash
   git clone https://github.com/hoclaptrinh33/NEWS-Nhip-Dap-Tin-Tuc.git
   cd NEWS-Nhip-Dap-Tin-Tuc
   ```

2. **Cài đặt dependencies:**
   ```bash
   npm install
   ```

3. **Cấu hình môi trường:**
   Sao chép file `.env.example` thành `.env` và điền đầy đủ các thông số cần thiết.

4. **Khởi chạy hạ tầng (DB, Redis, Monitoring):**
   ```bash
   docker-compose up -d
   ```

5. **Chạy dự án ở chế độ phát triển:**
   - Chạy Backend: `cd apps/cms-api && npm run start:dev`
   - Chạy Frontend: `cd apps/web && npm run dev`

---

## 🧪 Kiểm thử (Testing)

- **Backend (Unit/Int):** `npm run test:unit` hoặc `npm run test:integration` trong thư mục `apps/cms-api`.
- **Frontend (E2E):** `npm run test:e2e` trong thư mục `apps/web`.
- **Smoke Test:** Chạy các file `.ps1` trong thư mục gốc để kiểm tra nhanh hệ thống.

---

## 📄 Bản quyền
Dự án được phát hành dưới giấy phép [MIT](LICENSE).

---
*Phát triển bởi team Nhịp Đập Tin Tức với tâm thế mang lại trải nghiệm tin tức tốt nhất.*

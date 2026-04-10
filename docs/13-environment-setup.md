# 13 - Thiết lập môi trường phát triển

## 🎯 Mục tiêu

Tài liệu này hướng dẫn từng bước để developer mới có thể chạy hệ thống Nhịp Đập Tin Tức trong khoảng 30 phút.

**Loại Diátaxis chính:** Tutorial

**Đối tượng đọc:** Developer mới tham gia dự án

## Prerequisites

| Công cụ        | Phiên bản khuyến nghị | Bắt buộc | Link                                           |
| -------------- | --------------------- | -------- | ---------------------------------------------- |
| Node.js        | LTS 22.x              | Có       | https://nodejs.org                             |
| npm            | 10.x trở lên          | Có       | Đi kèm Node.js                                 |
| Docker Desktop | Mới nhất ổn định      | Có       | https://www.docker.com/products/docker-desktop |
| Git            | 2.45+                 | Có       | https://git-scm.com                            |
| VS Code        | Mới nhất ổn định      | Nên có   | https://code.visualstudio.com                  |

## Bước 1: Clone repository

```bash
git clone <REPO_URL>
cd News
```

## Bước 2: Cài đặt dependencies

```bash
npm install
```

Nếu dự án dùng workspace packages, lệnh trên sẽ cài dependencies cho toàn bộ packages con.

## Bước 3: Copy và cấu hình `.env`

```bash
cp .env.example .env
```

Chỉnh sửa các biến tối thiểu:

```env
APP_ENV=development
APP_PORT=38789

POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=news_dev
POSTGRES_USER=news_user
POSTGRES_PASSWORD=your_password_here

REDIS_HOST=localhost
REDIS_PORT=6379

OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=gemma4:e4b

JWT_ACCESS_SECRET=your_access_secret_here
JWT_REFRESH_SECRET=your_refresh_secret_here
```

> **Cảnh báo:** Không commit file `.env` thật hoặc bất kỳ secret nào lên Git.

## Bước 4: Khởi động dịch vụ nền bằng Docker

```bash
docker compose up -d postgres redis ollama
```

Pull model mặc định cho dự án:

```bash
docker compose exec ollama ollama pull gemma4:e4b
docker compose exec ollama ollama list
```

Kiểm tra dịch vụ đang chạy:

```bash
docker compose ps
```

## Bước 5: Tạo schema và seed dữ liệu

```bash
npm run db:migrate
npm run db:seed
```

Nếu có script reset nhanh cho môi trường local:

```bash
npm run db:reset
```

## Bước 6: Chạy ứng dụng ở chế độ phát triển

```bash
npm run dev
```

Hoặc chạy tách service:

```bash
npm run dev:web
npm run dev:api
npm run dev:worker
```

## Bước 7: Verify hệ thống hoạt động

Checklist kiểm tra nhanh:

1. Mở trang public tại `http://localhost:3000`.
2. Mở API health check tại `http://localhost:38789/v1/health`.
3. Đăng nhập CMS bằng tài khoản seed.
4. Tạo một bài viết nháp và submit review.
5. Approve và publish bài, xác nhận bài xuất hiện ở trang chủ.

## Danh sách biến môi trường chính

| Key                  | Mô tả                     | Bắt buộc | Mặc định                       | Ví dụ                      |
| -------------------- | ------------------------- | -------- | ------------------------------ | -------------------------- |
| `APP_ENV`            | Môi trường chạy           | Có       | `development`                  | `development`              |
| `APP_PORT`           | Cổng API                  | Có       | `38789`                        | `38789`                    |
| `POSTGRES_*`         | Kết nối PostgreSQL        | Có       | `localhost:5432/news_dev`      | `POSTGRES_DB=news_dev`     |
| `REDIS_*`            | Kết nối Redis             | Có       | `localhost:6379`               | `REDIS_HOST=localhost`     |
| `OLLAMA_HOST`        | Endpoint Ollama           | Có       | `http://localhost:11434`       | `http://localhost:11434`   |
| `OLLAMA_MODEL`       | Model tóm tắt             | Có       | `gemma4:e4b`                   | `gemma4:e4b`               |
| `JWT_ACCESS_SECRET`  | Secret access token       | Có       | Không có, bắt buộc tự cấu hình | `your_access_secret_here`  |
| `JWT_REFRESH_SECRET` | Secret refresh token      | Có       | Không có, bắt buộc tự cấu hình | `your_refresh_secret_here` |
| `ALLOWED_ORIGINS`    | Danh sách origin cho CORS | Có       | `http://localhost:3000`        | `http://localhost:3000`    |

## Chạy bằng Docker toàn phần

Nếu muốn chạy toàn stack qua Docker Compose:

```bash
docker compose up -d --build
```

Khác biệt so với native setup:

- Native setup: dễ debug IDE và hot reload chi tiết.
- Docker full stack: gần production hơn, setup đồng nhất hơn.

## Khuyến nghị thiết lập IDE

| Thành phần       | Khuyến nghị                                        |
| ---------------- | -------------------------------------------------- |
| Extensions       | ESLint, Prettier, Docker, EditorConfig, Playwright |
| Format on save   | Bật cho TypeScript và Markdown                     |
| Type checking    | Bật strict mode theo cấu hình dự án                |
| Terminal profile | Dùng shell thống nhất trong team                   |

## Troubleshooting FAQ

| Vấn đề                   | Triệu chứng                         | Cách xử lý                                                                               |
| ------------------------ | ----------------------------------- | ---------------------------------------------------------------------------------------- |
| Không kết nối PostgreSQL | API báo timeout DB                  | Kiểm tra `docker compose ps`, xác nhận host/port trong `.env`                            |
| Redis không phản hồi     | Trang chủ chậm, cache miss liên tục | Khởi động lại container Redis và kiểm tra port 6379                                      |
| Ollama quá chậm          | Job AI pending kéo dài              | Kiểm tra model đã pull đúng `gemma4:e4b`, giảm concurrency worker và tăng tài nguyên GPU |
| Lỗi CORS                 | Frontend không gọi được API         | Cập nhật `ALLOWED_ORIGINS` đúng domain                                                   |
| Login CMS thất bại       | 401 dù tài khoản đúng               | Kiểm tra clock hệ thống và JWT secret                                                    |

## Tài khoản phát triển mặc định

| Vai trò | Email                        | Mật khẩu mặc định |
| ------- | ---------------------------- | ----------------- |
| Admin   | `admin@nhipdaptintuc.local`  | `ChangeMe123!`    |
| Editor  | `editor@nhipdaptintuc.local` | `ChangeMe123!`    |
| Writer  | `writer@nhipdaptintuc.local` | `ChangeMe123!`    |

> **Quan trọng:** Đổi mật khẩu mặc định ngay khi setup xong môi trường dùng chung.

## ✅ Checklist nghiệm thu

- [ ] Developer mới có thể chạy hệ thống theo 7 bước mà không cần tài liệu ngoài.
- [ ] Biến môi trường có placeholder, không chứa secret thật.
- [ ] Có hướng dẫn cả native và Docker.
- [ ] Có FAQ cho lỗi thường gặp.
- [ ] Có tài khoản seed để kiểm thử nhanh.

## 🔗 Tham chiếu

- [03-database-schema.md](./03-database-schema.md)
- [12-devops-deployment.md](./12-devops-deployment.md)
- [11-testing-strategy.md](./11-testing-strategy.md)
- [04-backend-plan.md](./04-backend-plan.md)
- [14-glossary-conventions.md](./14-glossary-conventions.md)

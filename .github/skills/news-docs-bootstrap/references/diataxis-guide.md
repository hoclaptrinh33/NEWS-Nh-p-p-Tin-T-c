# Hướng dẫn áp dụng Diátaxis Framework

## Diátaxis là gì?

Diátaxis là framework tổ chức nội dung tài liệu kỹ thuật, chia nội dung thành 4 loại dựa trên mục đích đọc của người dùng. Framework này giúp tránh tình trạng "tài liệu trộn lẫn" — nơi hướng dẫn thực hành lẫn lộn với giải thích lý thuyết.

---

## 4 loại nội dung

### 1. Tutorial (Hướng dẫn từng bước)

**Đặc điểm:**
- Dạy người đọc bằng cách dẫn dắt qua từng bước cụ thể.
- Tập trung vào **learning** — người đọc đang học.
- Có đầu vào và đầu ra rõ ràng.

**Khi nào dùng:**
- Hướng dẫn setup môi trường lần đầu.
- Hướng dẫn tạo feature đầu tiên.
- Onboarding developer mới.

**Ví dụ trong bộ docs:**
- `13-environment-setup.md` → phần hướng dẫn cài đặt step-by-step.
- `06-implementation-phases.md` → phần hướng dẫn triển khai phase đầu tiên.

**Cách viết:**
```markdown
## Hướng dẫn: Cài đặt môi trường phát triển

### Bước 1: Clone repository
\```bash
git clone https://github.com/org/project.git
cd project
\```

### Bước 2: Cài đặt dependencies
\```bash
composer install
npm install
\```

### Bước 3: Cấu hình môi trường
Sao chép file `.env.example` thành `.env` và chỉnh sửa...
```

---

### 2. How-to Guide (Hướng dẫn giải quyết vấn đề)

**Đặc điểm:**
- Giải quyết một bài toán cụ thể.
- Tập trung vào **task** — người đọc cần làm một việc cụ thể.
- Giả định người đọc đã có kiến thức cơ bản.

**Khi nào dùng:**
- Cách thêm migration mới.
- Cách deploy lên staging.
- Cách debug một vấn đề cụ thể.

**Ví dụ trong bộ docs:**
- `04-backend-plan.md` → phần cách tạo controller/service mới.
- `12-devops-deployment.md` → phần cách rollback khi deploy lỗi.

**Cách viết:**
```markdown
## Cách thêm migration mới

### Điều kiện tiên quyết
- Đã hiểu cấu trúc database trong `03-database-schema.md`
- Đã cài đặt môi trường theo `13-environment-setup.md`

### Thực hiện
1. Chạy lệnh tạo migration: `php artisan make:migration ...`
2. Định nghĩa schema trong file migration
3. Chạy migrate: `php artisan migrate`
4. Cập nhật file `03-database-schema.md`
```

---

### 3. Explanation (Giải thích kiến trúc/lý do)

**Đặc điểm:**
- Giải thích **tại sao** hệ thống được thiết kế theo cách đó.
- Tập trung vào **understanding** — người đọc muốn hiểu.
- Cung cấp bối cảnh, trade-off, và quyết định thiết kế.

**Khi nào dùng:**
- Giải thích kiến trúc hệ thống.
- Giải thích tại sao chọn công nghệ X thay vì Y.
- Mô tả luồng dữ liệu phức tạp.

**Ví dụ trong bộ docs:**
- `01-project-overview.md` → toàn bộ file.
- `02-architecture.md` → phần quyết định thiết kế và trade-off.
- `07-advanced-features.md` → phần giải thích giá trị và phụ thuộc kỹ thuật.

**Cách viết:**
```markdown
## Tại sao chọn Redis làm cache driver?

### Bối cảnh
Hệ thống cần cache cho session, query results, và queue. 
Các lựa chọn đã xem xét: file cache, Memcached, Redis.

### Lý do chọn Redis
1. **Hỗ trợ đa mục đích** — Redis vừa làm cache, session, queue
2. **Persistence** — Dữ liệu không mất khi restart
3. **Pub/Sub** — Hỗ trợ realtime broadcasting

### Trade-off
- Cần thêm infrastructure component
- Tốn thêm RAM
- Team cần học thêm Redis commands
```

---

### 4. Reference (Tham chiếu tra cứu)

**Đặc điểm:**
- Thông tin mang tính **tra cứu** — cấu trúc, API, schema.
- Tập trung vào **information** — người đọc cần tìm thông tin cụ thể.
- Đầy đủ, chính xác, có cấu trúc rõ ràng (bảng, code block).

**Khi nào dùng:**
- Danh sách API endpoints.
- Schema database.
- Ma trận phân quyền.
- Danh sách biến môi trường.

**Ví dụ trong bộ docs:**
- `03-database-schema.md` → phần danh sách bảng và cột.
- `08-authorization-plan.md` → phần ma trận role-action-resource.
- `09-page-data-contract.md` → toàn bộ file.
- `10-api-reference.md` → toàn bộ file.
- `14-glossary-conventions.md` → phần thuật ngữ.

**Cách viết:**
```markdown
## API Endpoints — Movies

| Method | Path | Mô tả | Auth | Rate Limit |
|--------|------|-------|------|-----------|
| GET | /api/movies | Lấy danh sách phim | No | 60/min |
| GET | /api/movies/{id} | Chi tiết phim | No | 60/min |
| POST | /api/movies | Tạo phim mới | Admin | 30/min |
| PUT | /api/movies/{id} | Cập nhật phim | Admin | 30/min |
| DELETE | /api/movies/{id} | Xóa phim | Admin | 10/min |
```

---

## Ma trận mapping: File docs → Loại Diátaxis

| File | Tutorial | How-to | Explanation | Reference |
|------|----------|--------|-------------|-----------|
| README.md | — | — | ✅ chính | ✅ phụ |
| 01-project-overview | — | — | ✅ chính | — |
| 02-architecture | — | — | ✅ chính | ✅ phụ |
| 03-database-schema | — | — | ✅ phụ | ✅ chính |
| 04-backend-plan | — | ✅ phụ | ✅ chính | ✅ phụ |
| 05-frontend-plan | — | ✅ phụ | ✅ chính | ✅ phụ |
| 06-implementation-phases | ✅ phụ | ✅ chính | — | — |
| 07-advanced-features | — | — | ✅ chính | — |
| 08-authorization-plan | — | — | ✅ phụ | ✅ chính |
| 09-page-data-contract | — | — | — | ✅ chính |
| 10-api-reference | — | — | — | ✅ chính |
| 11-testing-strategy | — | ✅ chính | ✅ phụ | ✅ phụ |
| 12-devops-deployment | — | ✅ chính | ✅ phụ | ✅ phụ |
| 13-environment-setup | ✅ chính | ✅ phụ | — | ✅ phụ |
| 14-glossary-conventions | — | — | — | ✅ chính |
| 15-changelog | — | — | — | ✅ chính |

---

## Quy tắc áp dụng

### KHÔNG trộn lẫn loại nội dung trong cùng section

❌ **Sai:**
```markdown
## API Tạo phim mới
POST /api/movies — tạo phim mới vào database.

Lý do chúng tôi dùng POST thay vì PUT là vì REST convention quy định...

Để tạo phim mới, bạn cần:
1. Đăng nhập với quyền Admin
2. Gửi request POST với body...
```

✅ **Đúng:** Tách riêng từng loại
```markdown
## API Tạo phim (Reference)
| Method | Path | Auth | Body |
|--------|------|------|------|
| POST | /api/movies | Admin | {title, content, ...} |

## Cách tạo phim mới (How-to)
1. Đăng nhập với quyền Admin
2. Gửi request POST...

## Tại sao dùng POST? (Explanation)
Theo REST convention, POST dùng cho tạo mới resource...
```

### Ưu tiên loại nội dung theo file

- Mỗi file có một loại nội dung **chính** (xem bảng mapping ở trên).
- Các loại phụ được phép nhưng phải tách riêng section.
- Label section theo loại nếu file có nhiều loại: `## Giải thích: ...`, `## Tham chiếu: ...`.

### Ánh xạ persona → loại nội dung

| Persona | Loại ưu tiên đọc |
|---------|-------------------|
| Developer mới vào dự án | Tutorial → How-to → Explanation |
| Developer đang code | Reference → How-to |
| Tech Lead / Architect | Explanation → Reference |
| DevOps Engineer | How-to → Reference → Tutorial |
| Product Owner | Explanation |

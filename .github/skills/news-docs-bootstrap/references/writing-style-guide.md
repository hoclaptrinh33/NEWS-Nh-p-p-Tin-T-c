# Hướng dẫn phong cách viết tài liệu dự án

## 1. Nguyên tắc chung

### Tone of voice

- Chuyên nghiệp nhưng dễ tiếp cận — viết cho developer đọc, không phải luận văn.
- Ưu tiên câu ngắn, rõ ràng. Tránh câu phức có nhiều mệnh đề lồng nhau.
- Dùng thể chủ động: "Hệ thống gửi email" thay vì "Email được gửi bởi hệ thống".
- Viết tiếng Việt đầy đủ dấu, đúng chính tả, không viết tắt tùy tiện.

### Ngôn ngữ kỹ thuật

- Giữ nguyên thuật ngữ tiếng Anh cho khái niệm kỹ thuật phổ biến (middleware, controller, migration, seed, cache, queue...).
- Khi dùng thuật ngữ lần đầu, giải thích ngắn gọn hoặc link đến file `14-glossary-conventions.md`.
- Không dịch tên framework, library, tool sang tiếng Việt.

---

## 2. Heading hierarchy

### Quy tắc bắt buộc

```markdown
# Tiêu đề file (H1) — Mỗi file chỉ có DUY NHẤT MỘT H1
## Section chính (H2) — Phân chia nội dung lớn
### Subsection (H3) — Chi tiết bên trong section
#### Detail (H4) — Dùng khi cần phân tách sâu thêm
```

### Quy tắc đặt tiêu đề

- Tiêu đề phải mô tả nội dung, không dùng tiêu đề mơ hồ.
- ✅ `## Luồng xác thực đăng nhập bằng Google`
- ❌ `## Thêm mới`
- ❌ `## Phần 3`
- Không dùng emoji trong heading text — emoji chỉ dùng ở đầu heading nếu cần.

### Emoji cho heading (tùy chọn)

Nếu dùng emoji, tuân theo bảng sau để nhất quán:

| Emoji | Ý nghĩa | Ví dụ |
|-------|----------|-------|
| 🎯 | Mục tiêu / Target | `## 🎯 Mục tiêu` |
| 📋 | Danh sách / Checklist | `## 📋 Checklist nghiệm thu` |
| ⚙️ | Cấu hình / Config | `## ⚙️ Cấu hình môi trường` |
| 🔐 | Bảo mật / Auth | `## 🔐 Phân quyền` |
| 🗄️ | Database / Storage | `## 🗄️ Schema dữ liệu` |
| 🚀 | Deploy / Release | `## 🚀 Triển khai` |
| ⚠️ | Cảnh báo / Risk | `## ⚠️ Rủi ro` |
| ✅ | Hoàn thành / Done | `## ✅ Tiêu chí hoàn thành` |
| 🧪 | Test / Kiểm thử | `## 🧪 Chiến lược kiểm thử` |
| 📊 | Dữ liệu / Analytics | `## 📊 Thống kê` |
| 🔗 | Liên kết / Reference | `## 🔗 Tham chiếu` |

---

## 3. Quy tắc dùng bảng vs danh sách vs code block

### Khi nào dùng bảng

- So sánh nhiều đối tượng theo nhiều tiêu chí.
- Ma trận role-action-resource.
- Danh sách API endpoints với method, path, mô tả.
- Danh sách biến môi trường với key, kiểu, mô tả, giá trị mặc định.

```markdown
| Method | Endpoint | Mô tả | Auth |
|--------|----------|-------|------|
| GET | /api/movies | Danh sách phim | No |
| POST | /api/movies | Tạo phim mới | Admin |
```

### Khi nào dùng danh sách

- Liệt kê bước thực hiện (có thứ tự → dùng numbered list).
- Liệt kê đặc điểm, yêu cầu (không thứ tự → dùng bullet list).
- Checklist nghiệm thu (dùng checkbox list).

```markdown
1. Clone repository
2. Copy `.env.example` thành `.env`
3. Chạy `composer install`

- [x] Đã tạo migration
- [ ] Chưa viết seeder
```

### Khi nào dùng code block

- Hiển thị command cần chạy.
- Hiển thị cấu hình, JSON, YAML.
- Hiển thị code mẫu, SQL query.
- Luôn chỉ định ngôn ngữ cho syntax highlighting.

```bash
# Ví dụ code block đúng
php artisan migrate --seed
```

---

## 4. Template cho các section type

### Template: Mục tiêu section

```markdown
## 🎯 Mục tiêu

[Mô tả ngắn gọn mục tiêu chính của section/file này — 1-2 câu]

**Đối tượng đọc:** [Developer | DevOps | Product Owner | Tất cả]

**Tài liệu liên quan:**
- [Tên file](./tên-file.md) — mô tả ngắn
```

### Template: Quyết định thiết kế

```markdown
### Quyết định: [Tên quyết định]

**Bối cảnh:** [Vấn đề cần giải quyết]

**Lựa chọn đã xét:**
1. [Phương án A] — Ưu: ... / Nhược: ...
2. [Phương án B] — Ưu: ... / Nhược: ...

**Quyết định:** Chọn phương án [X] vì [lý do].

**Hệ quả:** [Tác động của quyết định lên hệ thống]
```

### Template: Checklist nghiệm thu

```markdown
### ✅ Checklist nghiệm thu

- [ ] [Tiêu chí 1]
- [ ] [Tiêu chí 2]
- [ ] [Tiêu chí 3]
- [ ] Không chứa secrets, token, mật khẩu
- [ ] Nội dung nhất quán với các file liên quan
```

### Template: Ví dụ minh họa

```markdown
### Ví dụ: [Tên ví dụ]

> **Lưu ý:** Đây là ví dụ minh họa, không phải ràng buộc bắt buộc.

[Nội dung ví dụ với code block hoặc diagram]
```

---

## 5. Cross-reference (liên kết chéo)

### Quy tắc

- Khi đề cập nội dung chi tiết nằm ở file khác, **bắt buộc** link đến file đó.
- Dùng relative path: `[Xem chi tiết](./03-database-schema.md#bảng-users)`.
- Không copy lại toàn bộ nội dung từ file khác — chỉ tóm tắt 1-2 câu rồi link.
- Mỗi file nên có section "Tham chiếu" ở cuối liệt kê các file liên quan.

### Format liên kết

```markdown
<!-- Link đến file khác -->
Xem chi tiết tại [Database Schema](./03-database-schema.md).

<!-- Link đến section cụ thể -->
Tham khảo [ma trận phân quyền](./08-authorization-plan.md#ma-trận-role-action-resource).

<!-- Tóm tắt + link -->
Hệ thống sử dụng Redis cho caching (chi tiết tại [Backend Plan → Caching](./04-backend-plan.md#caching-strategy)).
```

---

## 6. Quy tắc đặc biệt

### Cảnh báo và ghi chú

Dùng blockquote với prefix cho các loại ghi chú:

```markdown
> **Lưu ý:** Thông tin bổ sung hữu ích.

> **Cảnh báo:** Hành động có rủi ro, cần cẩn thận.

> **Quan trọng:** Thông tin bắt buộc phải đọc.

> **Mẹo:** Gợi ý giúp làm việc hiệu quả hơn.
```

### Placeholder và TODO

- Dùng `<!-- TODO: [mô tả] -->` cho nội dung cần bổ sung sau.
- Dùng `[TBD]` trong bảng khi giá trị chưa xác định.
- Không để section trống — viết ít nhất 1 câu mô tả nội dung dự kiến.

### Đánh số file

- Giữ nguyên format `XX-tên-file.md` với XX là số thứ tự 2 chữ số.
- Không đổi số thứ tự sau khi đã publish.
- File mới thêm tiếp tục đánh số từ số tiếp theo.

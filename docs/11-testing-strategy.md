# 11 - Chiến lược kiểm thử

## 🎯 Mục tiêu

Tài liệu này xác định chiến lược kiểm thử toàn diện cho hệ thống Nhịp Đập Tin Tức nhằm bảo đảm chất lượng chức năng, hiệu năng và an toàn vận hành trước khi phát hành.

**Loại Diátaxis chính:** How-to

**Loại Diátaxis phụ:** Explanation

**Đối tượng đọc:** QA Engineer, Backend Developer, Frontend Developer, Tech Lead, DevOps

## Testing pyramid

Tỷ lệ mục tiêu đề xuất cho giai đoạn MVP đến mở rộng:

- Unit tests: 60%
- Integration tests: 25%
- End-to-end tests: 15%

Lý do: nghiệp vụ biên tập và cache/queue có nhiều nhánh logic cần unit test dày, trong khi các luồng độc giả quan trọng vẫn cần E2E để kiểm chứng từ đầu cuối.

## Unit tests

### Scope

- Backend: services, scoring engine, policy guards, helpers.
- Frontend: hooks xử lý dữ liệu, UI components quan trọng, formatter utilities.

### Tools

| Layer             | Tool                         |
| ----------------- | ---------------------------- |
| Backend NestJS    | Jest                         |
| Frontend Next.js  | Jest + React Testing Library |
| Type-level checks | TypeScript compiler          |

### Naming convention

- Backend: `*.spec.ts` theo module.
- Frontend: `*.test.tsx` hoặc `*.test.ts`.

### Commands

```bash
# Chạy unit tests toàn workspace
npm run test:unit

# Chạy unit tests backend
npm run test:unit:api

# Chạy unit tests frontend
npm run test:unit:web
```

## Integration tests

### Scope

- API routes public và CMS.
- Middleware/guards cho auth, CSRF và RBAC.
- Luồng auth recovery (`forgot-password`, `reset-password`).
- Endpoint telemetry (`impression`, `click`) và ghi nhận CTR.
- Tương tác PostgreSQL, Redis và queue ở mức tích hợp.

### Database strategy

- Dùng PostgreSQL test database riêng (`news_test`).
- Mỗi test suite chạy trong transaction và rollback sau test.
- Migration chạy trước test run để đồng bộ schema.

### Commands

```bash
# Chạy integration tests
npm run test:integration

# Chuẩn bị database test
npm run db:test:reset
```

## End-to-end tests

### Scope

- Luồng độc giả: vào trang chủ, mở highlights, đọc bài chi tiết, tìm kiếm.
- Luồng CMS: đăng nhập, tạo bài, submit, approve, publish.
- Luồng cache-first: xác thực fallback khi cache miss.
- Luồng telemetry: ghi impression/click khi người dùng tương tác highlights.

### Tool

- Playwright cho E2E trình duyệt.
- Supertest cho smoke E2E API nếu cần nhanh.

### Danh sách E2E flows bắt buộc

| Mã flow       | Mô tả                                            |
| ------------- | ------------------------------------------------ |
| `E2E-PUB-001` | Trang chủ render block tin + highlights          |
| `E2E-PUB-002` | Tìm kiếm theo từ khóa và lọc theo thời gian      |
| `E2E-PUB-003` | Đọc bài chi tiết theo slug hợp lệ                |
| `E2E-PUB-004` | Ghi telemetry impression/click cho highlights    |
| `E2E-CMS-001` | Writer tạo bài nháp và submit review             |
| `E2E-CMS-002` | Editor approve và publish bài                    |
| `E2E-CMS-003` | Admin đổi role và kiểm tra audit log             |
| `E2E-CMS-004` | Luồng quên mật khẩu và reset mật khẩu thành công |

### Commands

```bash
# Chạy E2E headless
npm run test:e2e

# Chạy E2E có giao diện debug
npm run test:e2e:ui
```

## Coverage targets

| Loại test     | Mục tiêu coverage                                                                 |
| ------------- | --------------------------------------------------------------------------------- |
| Backend unit  | >= 85% statements, >= 80% branches                                                |
| Frontend unit | >= 80% statements                                                                 |
| Integration   | Cover 100% endpoint quan trọng trong [10-api-reference.md](./10-api-reference.md) |
| E2E           | Cover tối thiểu 8 critical flows                                                  |

## CI integration

Pipeline test chạy theo thứ tự:

1. Lint và type-check.
2. Unit tests.
3. Integration tests.
4. E2E smoke tests ở staging.

Fail threshold:

- Dừng pipeline nếu coverage thấp hơn ngưỡng.
- Dừng pipeline nếu E2E critical flow thất bại.

## Test data strategy

- Factory cho `users`, `articles`, `categories`, `tags`.
- Factory cho `telemetry_events` để kiểm thử CTR.
- Fixture cho dữ liệu widget snapshots và highlights.
- Seed profile vai trò chuẩn: writer, editor, admin.
- Snapshot test cho contract JSON từ endpoint public home.

## Mocking strategy

| Thành phần ngoài hệ thống         | Cách mock                                 |
| --------------------------------- | ----------------------------------------- |
| Weather/Finance/Crypto APIs       | Mock HTTP responses theo scenario         |
| Ollama AI inference (Gemma 4 E4B) | Mock adapter trả score và summary cố định |
| Email provider                    | Fake SMTP hoặc mock transport             |
| Clock/time                        | Fake timer để test TTL và lịch job        |

## Performance testing

- Dùng k6 hoặc Artillery cho endpoint public đọc nhiều.
- Kịch bản baseline: 300 RPS cho `/v1/public/home` với 80% cache hit.
- Kịch bản ingestion: 600 RPS cho `/v1/telemetry/impression` và `/v1/telemetry/click` với p95 < 200ms.
- Kịch bản stress: tăng dần đến ngưỡng lỗi 1% để xác định giới hạn.

## Security testing

- Kiểm tra OWASP Top 10 trọng điểm cho CMS.
- Test quyền chéo role cho endpoint write.
- Test brute-force giới hạn login và lockout policy.
- Test CSRF token thiếu/sai/hết hạn cho endpoint ghi.
- Test reset token replay và token hết hạn ở luồng đặt lại mật khẩu.
- Quét dependency định kỳ và kiểm tra secret leakage trong CI.

## Mermaid: Testing pipeline flow

```mermaid
flowchart LR
    Commit["Code commit"] --> Lint["Lint và type-check"]
    Lint --> Unit["Unit tests"]
    Unit --> Integration["Integration tests"]
    Integration --> E2E["E2E smoke tests"]
    E2E --> Gate{"Đạt quality gate"}
    Gate -->|Yes| Deploy["Cho phép deploy"]
    Gate -->|No| Block["Chặn pipeline"]
```

## ✅ Checklist nghiệm thu

- [ ] Có testing pyramid và tỷ lệ mục tiêu rõ ràng.
- [ ] Có command chạy cho unit, integration, E2E.
- [ ] Có coverage target định lượng.
- [ ] Có chiến lược mock external dependencies.
- [ ] Có kiểm thử hiệu năng và bảo mật.

## 🔗 Tham chiếu

- [04-backend-plan.md](./04-backend-plan.md)
- [05-frontend-plan.md](./05-frontend-plan.md)
- [08-authorization-plan.md](./08-authorization-plan.md)
- [10-api-reference.md](./10-api-reference.md)
- [12-devops-deployment.md](./12-devops-deployment.md)

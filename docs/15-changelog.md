# 15 - Changelog

## 🎯 Mục tiêu

Tài liệu này theo dõi lịch sử thay đổi của hệ thống Nhịp Đập Tin Tức theo từng phiên bản phát hành.

**Loại Diátaxis chính:** Reference

**Đối tượng đọc:** Toàn bộ thành viên dự án

## Quy ước changelog

Changelog tuân thủ cấu trúc tương thích Keep a Changelog:

- `Added`: Tính năng mới.
- `Changed`: Thay đổi hành vi hiện có.
- `Deprecated`: Thành phần sẽ bị loại bỏ.
- `Removed`: Thành phần đã loại bỏ.
- `Fixed`: Sửa lỗi.
- `Security`: Bản vá và tăng cường bảo mật.

Mỗi bản phát hành phải có:

- Ngày release.
- Liên kết tag Git (nếu có).
- Ghi chú migration khi có breaking changes.

## Mẫu entry tiêu chuẩn

```markdown
## [x.y.z] - YYYY-MM-DD

### Added

- ...

### Changed

- ...

### Deprecated

- ...

### Removed

- ...

### Fixed

- ...

### Security

- ...

### Migration Notes

- ...
```

## [0.1.0] - 2026-04-06

**Release type:** MVP foundation

**Tag:** Chưa gắn tag chính thức

### Added

- Khởi tạo bộ tài liệu chuẩn 16 file theo Diátaxis + C4 cho dự án Nhịp Đập Tin Tức.
- Đặc tả kiến trúc cache-first, pipeline AI bất đồng bộ và mô hình RBAC.
- Đặc tả schema PostgreSQL, API internal contract và chiến lược kiểm thử.
- Kế hoạch triển khai theo phase, DevOps pipeline, setup environment cho onboarding.

### Changed

- Chuẩn hóa naming conventions và Git workflow cho toàn dự án.
- Chuẩn hóa quy tắc quản lý credentials bằng biến môi trường.

### Deprecated

- Chưa có.

### Removed

- Chưa có.

### Fixed

- Chưa có.

### Security

- Bổ sung quy tắc không hardcode secrets.
- Bổ sung nguyên tắc container least-privilege và giới hạn expose port.

### Migration Notes

- Chưa có migration breaking change ở phiên bản này.

## [Unreleased]

### Added

- Bổ sung workflow deploy Phase 5 tại `.github/workflows/deploy-phase5.yml` với hai luồng `staging` và `production`, có manual approval qua GitHub Environment trước khi phát hành production.
- Bổ sung monitoring profile trong `docker-compose.yml` với `prometheus`, `alertmanager`, `grafana`, `uptime-kuma`, `postgres-exporter`, `redis-exporter`.
- Bổ sung bộ cấu hình monitoring tại `infra/monitoring/**` gồm Prometheus scrape, alert rules, Alertmanager route và Grafana provisioning/dashboard mặc định.
- Bổ sung khung kiểm thử API cho Phase 5 với `jest` + `ts-jest` + `supertest`, gồm script `test:unit` và `test:integration`.
- Bổ sung unit test `AiPipelineService` và integration test `HealthController` làm baseline coverage backend.
- Bổ sung script vận hành `infra/docker/backup_postgres.ps1` và `infra/docker/rollback_rehearsal.ps1` để phục vụ backup và rollback rehearsal.
- Khởi tạo workflow CI Phase 5 tại `.github/workflows/ci-phase5.yml` với các gate `quality`, `security`, `e2e_public` cho push/PR.
- Bổ sung script quality gate ở root workspace: `lint`, `typecheck`, `quality:phase5`, `security:audit`, `ci:phase5`, `db:test:reset`, `test:e2e`.
- Bổ sung smoke script `smoke_test_phase5_quality_gate.ps1` để chạy quality, security audit và E2E smoke theo một luồng local thống nhất.
- Bổ sung bảng `telemetry_events` trong schema để ghi nhận impression/click và tính KPI CTR.
- Bổ sung đặc tả endpoint `GET /auth/csrf`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /telemetry/impression`, `POST /telemetry/click`.
- Bổ sung AI runtime requirements cho model Gemma 4 E4B trong tài liệu DevOps và setup môi trường.
- Khởi tạo monorepo nền tảng với cấu trúc `apps/`, `packages/`, `infra/` để bắt đầu Phase 1.
- Khởi tạo `docker-compose.yml` cho `postgres`, `redis`, `ollama` và bổ sung `.env.example` chuẩn local.
- Khởi tạo backend `apps/cms-api` (NestJS) với `GET /v1/health` và nhóm endpoint auth: `GET /v1/auth/csrf`, `POST /v1/auth/login`, `POST /v1/auth/refresh`, `POST /v1/auth/logout`, `POST /v1/auth/forgot-password`, `POST /v1/auth/reset-password`.
- Khởi tạo guard bảo mật cho CMS gồm JWT cookie guard, CSRF guard, permission guard và route CMS bài viết cơ bản (`POST/PATCH /v1/cms/articles`).
- Khởi tạo Prisma schema, migration Phase 1 và seed dữ liệu roles/permissions/users mặc định cho môi trường phát triển.
- Bắt đầu Phase 2 backend: bổ sung endpoint workflow `POST /v1/cms/articles/{id}/submit`, `POST /v1/cms/articles/{id}/approve`, `POST /v1/cms/articles/{id}/publish`.
- Bổ sung bảng `audit_logs` và ghi log cho các thao tác workflow nhạy cảm (`submit_review`, `approve`, `publish`).
- Bổ sung CRUD cho taxonomy trong CMS với nhóm endpoint `GET/POST/PATCH/DELETE /v1/cms/categories` và `GET/POST/PATCH/DELETE /v1/cms/tags`.
- Bổ sung các bảng taxonomy `categories`, `tags`, `article_categories`, `article_tags` để gắn danh mục và thẻ cho bài viết.
- Bổ sung endpoint media cho CMS gồm `GET /v1/cms/media`, `POST /v1/cms/media`, `DELETE /v1/cms/media/{id}`.
- Bổ sung bảng `media_assets` và `article_media` để quản lý upload và liên kết media vào bài viết.
- Bổ sung endpoint bài viết CMS gồm `GET /v1/cms/articles`, `GET /v1/cms/articles/{id}`, `DELETE /v1/cms/articles/{id}`.
- Bổ sung endpoint workflow `POST /v1/cms/articles/{id}/unpublish` để gỡ bài từ trạng thái xuất bản về chờ biên tập lại.
- Bổ sung endpoint quản trị người dùng CMS gồm `GET /v1/cms/users` và `PATCH /v1/cms/users/{id}/roles`.
- Bổ sung module `telemetry` trong `cms-api` với endpoint `POST /v1/telemetry/impression` và `POST /v1/telemetry/click`, lưu dữ liệu vào bảng `telemetry_events`.
- Bổ sung module `ai-pipeline` trong `cms-api` để enqueue job chấm điểm AI sau khi bài viết được publish.
- Khởi tạo workspace `apps/workers` với BullMQ worker xử lý `ai.score.article` và `ai.summarize.article` theo cơ chế background.
- Bổ sung fallback cho AI scoring và AI summarization khi Ollama timeout/lỗi để không chặn luồng xuất bản.
- Bổ sung cơ chế refresh cache highlights theo ngày với key có version (`HOME_LAYOUT_VERSION`) và key tương thích ngược.

### Changed

- Cập nhật workflow CI Phase 5 để thêm gate `coverage_critical` và upload artifact `phase5-critical-coverage` trước các gate security/E2E.
- Cập nhật root scripts để bổ sung `test:coverage:critical`, `ops:monitoring:up`, `ops:monitoring:down` và nối coverage vào `ci:phase5`.
- Cập nhật smoke gate local `smoke_test_phase5_quality_gate.ps1` để chạy thêm bước `test:coverage:critical`.
- Cập nhật workflow CI Phase 5 để chạy thêm gate `api-unit-integration` trước `security` và `e2e_public`.
- Cập nhật smoke gate local Phase 5 để bao gồm `test:unit` và `test:integration` trước security và E2E.
- Nâng cấp dependency hardening: `next` lên `15.5.14`, `@playwright/test` lên `1.59.1`, đồng bộ `@nestjs/*` lên `11.1.18` và `@nestjs/jwt` lên `11.0.2`.
- Loại bỏ phụ thuộc runtime `@nestjs/config` trong `cms-api`, chuyển sang đọc biến môi trường trực tiếp để giảm cảnh báo bảo mật chuỗi phụ thuộc.
- Chuẩn hóa toàn bộ tài liệu AI model sang `gemma4:e4b` (Gemma 4 E4B).
- Chuẩn hóa cache key versioning với `home_layout_version` và `category_tree_version`.
- Đổi tiêu đề tài liệu 09 theo hướng `Page Data Contract` để tránh hiểu nhầm với Inertia.
- Cập nhật vòng đời workflow bài viết với trạng thái trung gian `APPROVED` để tách bước duyệt và xuất bản.
- Bổ sung lưu trữ trường `excerpt` trong bảng `articles` cho CMS.
- Luồng tạo/cập nhật bài viết đã ghi nhận và kiểm tra tính tồn tại của `categoryIds` và `tagIds` trước khi lưu.
- Luồng tạo/cập nhật bài viết đã hỗ trợ gắn `mediaIds` và kiểm tra tính tồn tại của media trước khi lưu.
- Cập nhật seed permission với `media.delete` cho editor/admin.
- Cập nhật seed permission với `articles.delete` cho admin và áp dụng audit log khi xóa bài.
- Cập nhật seed permission với `articles.unpublish` cho editor/admin và `users.read` cho admin.
- Chuẩn hóa workflow `submit/approve/publish/unpublish` trả về HTTP `200` để đồng nhất hành vi API nội bộ.
- Siết bảo mật endpoint quản trị role: chặn admin tự cập nhật role của chính mình để giảm rủi ro khóa quyền.
- Siết validate trường `folder` khi upload media: giới hạn path hợp lệ và chặn chuỗi `..`.
- Cập nhật workflow publish bài viết để kích hoạt pipeline AI bất đồng bộ ngay sau khi chuyển trạng thái `PUBLISHED`.

### Deprecated

- Chưa có.

### Removed

- Chưa có.

### Fixed

- Bổ sung luồng E2E `E2E-PUB-004` để kiểm chứng telemetry `impression/click` tại homepage, hoàn chỉnh nhóm critical flow public.
- Sửa lỗi build Next.js ở route `/cms/login`: tách phần dùng `useSearchParams` vào component con và bọc `Suspense` để tương thích App Router prerender.
- Ổn định E2E public smoke bằng cách đồng nhất host test về `127.0.0.1`, làm sạch cache `.next` trước khi chạy dev server test và giảm độ giòn của assertion heading/filter.
- Sửa lỗi trùng lặp cột SEO trong schema `articles`.
- Sửa lỗi ERD của bảng nối `article_categories` và bổ sung định nghĩa bảng `tags`.
- Sửa lỗi nội dung hỏng mã hóa và trùng section trong đặc tả API upload media.

### Security

- Bổ sung rõ chính sách storage media cho staging/production qua object storage và whitelist static path qua Nginx.

### Migration Notes

- Cần chạy migration `20260407090000_phase4_ai_telemetry` để tạo enum `TelemetryEventType`, bảng `highlight_scores`, `highlight_summaries`, `telemetry_events` và index tương ứng.
- Cần chạy migration `20260406183000_phase2_workflow_audit` để thêm trạng thái workflow `APPROVED`, cột `articles.excerpt` và bảng `audit_logs`.
- Cần chạy migration `20260406200000_phase2_taxonomy` để tạo các bảng taxonomy và bảng nối với bài viết.
- Cần chạy migration `20260406165145_name_2` để đồng bộ cột `updated_at` của bảng taxonomy theo hành vi `@updatedAt`.
- Cần chạy migration `20260406213000_phase2_media` để tạo bảng media và bảng nối `article_media`.

## Liên kết release

- `0.1.0` -> Chưa gắn link tag chính thức
- `Unreleased` -> nhánh phát triển hiện tại

## ✅ Checklist nghiệm thu

- [ ] Có mô tả rõ format changelog.
- [ ] Có template entry cho phiên bản mới.
- [ ] Có ít nhất một entry mẫu cho phiên bản hiện tại.
- [ ] Có phần migration notes.
- [ ] Có liên kết hoặc placeholder liên kết release.

## 🔗 Tham chiếu

- [06-implementation-phases.md](./06-implementation-phases.md)
- [12-devops-deployment.md](./12-devops-deployment.md)
- [14-glossary-conventions.md](./14-glossary-conventions.md)
- [README.md](./README.md)

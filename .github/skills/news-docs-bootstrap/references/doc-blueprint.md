# Blueprint nội dung cho bộ docs

> Tài liệu này mô tả nội dung bắt buộc và gợi ý cho từng file trong bộ 16 file docs.
> Agent phải dùng blueprint này làm khung nội dung khi viết từng file.

---

## 1. README.md

🎯 Mục tiêu:

- Cửa ngõ vào bộ tài liệu — giới thiệu dự án, phạm vi, stack, cách dùng bộ tài liệu.

Bắt buộc có:

- Tóm tắt dự án (1-3 đoạn).
- Bảng danh sách file docs, vai trò từng file và loại nội dung Diátaxis.
- Hướng dẫn đọc theo thứ tự (theo persona: developer mới, tech lead, devops).
- Stack kỹ thuật chính (bảng hoặc danh sách ngắn).
- Giả định chính đang áp dụng (nếu còn điểm chưa chốt).
- Badge hoặc metadata: version docs, ngày cập nhật, trạng thái.

Mermaid diagrams đề xuất:
- Không bắt buộc — có thể dùng System Context diagram nhỏ gọn.

---

## 2. 01-project-overview.md

🎯 Mục tiêu:

- Chốt bài toán nghiệp vụ, mục tiêu sản phẩm và KPI.
- Loại Diátaxis chính: **Explanation**.

Bắt buộc có:

- Bối cảnh dự án (bài toán, thị trường, lý do tồn tại).
- Persona và nhóm người dùng (bảng mô tả chi tiết).
- Scope và out-of-scope (2 danh sách rõ ràng).
- Non-functional requirements (performance, scalability, availability, security).
- Mục tiêu UI/UX và nguyên tắc trải nghiệm chính.
- KPI hoặc metrics đo thành công (nếu có).
- Constraints và dependencies bên ngoài.

Mermaid diagrams đề xuất:
- User Journey Flowchart cho persona chính.

---

## 3. 02-architecture.md

🎯 Mục tiêu:

- Chốt kiến trúc tổng thể và flow request chính.
- Loại Diátaxis chính: **Explanation**.

Bắt buộc có:

- Thành phần hệ thống và ranh giới module.
- Luồng dữ liệu chính theo domain của dự án.
- Architecture Decision Records (ADR) — ít nhất 3 quyết định quan trọng.
- Trade-off và lý do thiết kế.
- Mô hình triển khai: monolith, modular monolith, microservices hoặc serverless.
- Ranh giới bounded context (nếu dùng DDD).
- Chiến lược error handling và resilience.
- Diagrams bắt buộc.

Mermaid diagrams bắt buộc:
- System Context diagram (C4 Level 1).
- Container diagram (C4 Level 2).

Mermaid diagrams khuyến khích:
- Sequence diagram cho luồng request chính.

---

## 4. 03-database-schema.md

🎯 Mục tiêu:

- Mô tả đầy đủ schema dữ liệu nghiệp vụ.
- Loại Diátaxis chính: **Reference**.

Bắt buộc có:

- Danh sách bảng và mô tả vai trò từng bảng.
- Quan hệ giữa các bảng (1:1, 1:N, M:N).
- Danh sách cột cho từng bảng (tên, kiểu, ràng buộc, mô tả).
- Index chiến lược (bảng, cột, loại index, mục đích).
- View, trigger, function, procedure nếu áp dụng.
- Chính sách migration và rollback.
- Chiến lược seed data và dữ liệu mẫu để test.
- Soft delete policy (nếu áp dụng).

Gợi ý theo profile:

- Dự án có SQL DB: mô tả schema chi tiết theo engine thực tế (MySQL, PostgreSQL...).
- Dự án dùng NoSQL: mô tả collections, document shape, indexing, consistency.
- Dự án không có DB riêng: mô tả storage strategy (BaaS/third-party/API cache).

Mermaid diagrams bắt buộc:
- ERD diagram cho toàn bộ schema (hoặc chia nhóm nếu quá lớn).

---

## 5. 04-backend-plan.md

🎯 Mục tiêu:

- Lập kế hoạch backend theo module và luồng triển khai.
- Loại Diátaxis chính: **Explanation** + **Reference** phụ.

Bắt buộc có:

- Danh sách models và domain services.
- Controllers hoặc routes (bảng tổng hợp).
- Middleware hoặc guards (danh sách và mô tả).
- Validation layer (quy tắc validate cho từng resource).
- Caching strategy (cache driver, cache key pattern, TTL, invalidation).
- Error handling (error codes, response format, logging).
- AuthN/AuthZ flow.
- Audit logging (những hành động nào cần log).
- Event/Listener pattern (nếu dùng).
- Queue jobs (danh sách job, retry policy, timeout).

Gợi ý theo profile:

- Có backend riêng: mô tả module, API contract, observability.
- Không có backend riêng: chuyển thành integration plan với third-party services/BFF/serverless functions.

Mermaid diagrams đề xuất:
- Sequence diagram cho luồng request phức tạp nhất.

---

## 6. 05-frontend-plan.md

🎯 Mục tiêu:

- Lập kế hoạch frontend theo pages, layouts, components.
- Loại Diátaxis chính: **Explanation** + **Reference** phụ.

Bắt buộc có:

- Cấu trúc thư mục frontend (tree view).
- Danh sách pages chính — Public và Admin (bảng: path, component, mô tả).
- Layout hierarchy (layout nào wrap page nào).
- Component map và design system (token: color, spacing, typography).
- Chiến lược state hoặc data fetching.
- Accessibility checklist (WCAG level target, keyboard nav, screen reader).
- Responsive breakpoints và mobile strategy.
- Performance budget (LCP, FID, CLS targets).
- Image/asset strategy (lazy load, CDN, formats).

Gợi ý theo profile:

- SSR/SSG apps: mô tả chiến lược render, revalidation, và SEO.
- SPA apps: mô tả routing, caching, hydration, prefetch.
- Thiết kế thuần UI: mô tả token, component states, handoff specs.

Mermaid diagrams đề xuất:
- Flowchart cho navigation/routing structure.

---

## 7. 06-implementation-phases.md

🎯 Mục tiêu:

- Chia lộ trình triển khai theo phase rõ ràng.
- Loại Diátaxis chính: **How-to**.

Bắt buộc có:

- Tổng quan số phase và mục tiêu mỗi phase.
- Cho mỗi phase:
  - Mục tiêu cụ thể.
  - Danh sách task (checkbox list).
  - Tiêu chí hoàn thành (Definition of Done).
  - Lệnh chạy hoặc checklist vận hành.
  - Rủi ro và cách giảm thiểu.
  - Phụ thuộc từ phase trước.
- Ma trận phụ thuộc giữa các phase.
- Chiến lược rollback nếu phase thất bại.

Mermaid diagrams bắt buộc:
- Gantt chart cho timeline tổng thể.

---

## 8. 07-advanced-features.md

🎯 Mục tiêu:

- Đặc tả các tính năng nâng cao sau MVP.
- Loại Diátaxis chính: **Explanation**.

Bắt buộc có:

- Tối thiểu 3 nhóm tính năng nâng cao phù hợp domain.
- Cho mỗi tính năng:
  - Mục tiêu và giá trị người dùng.
  - Phụ thuộc kỹ thuật (phase, component, API).
  - Rủi ro và đánh đổi kỹ thuật.
  - Estimation effort (S/M/L/XL).
- Mức ưu tiên: ngắn hạn, trung hạn, dài hạn.
- Điều kiện mở rộng (khi nào nên bắt đầu).

Gợi ý danh mục tính năng có thể chọn:

- Search và khám phá nội dung.
- Cá nhân hóa và recommendation.
- Tương tác cộng đồng hoặc social layer.
- Analytics nâng cao và A/B testing.
- Tự động hóa bằng AI.
- Monetization hoặc subscription.
- PWA / offline support.
- Internationalization (i18n).
- Real-time features (WebSocket, SSE).

Mermaid diagrams đề xuất:
- Priority matrix (effort vs impact) dạng flowchart.

---

## 9. 08-authorization-plan.md

🎯 Mục tiêu:

- Đặc tả phân quyền đầy đủ theo role.
- Loại Diátaxis chính: **Reference**.

Bắt buộc có:

- Danh sách roles và mô tả chi tiết từng role.
- Ma trận role-action-resource (bảng đầy đủ).
- Policy hoặc gate rules (mapping 1:1 với code).
- Luồng audit và giám sát hành vi nhạy cảm.
- Quy tắc cấp quyền theo môi trường (dev/staging/prod) nếu có.
- Super admin / god mode policy.
- Luồng escalation khi cần quyền cao hơn.
- Default role cho user mới.

Mermaid diagrams đề xuất:
- State diagram cho vòng đời role/permission.

---

## 10. 09-page-data-contract.md

🎯 Mục tiêu:

- Định nghĩa contract dữ liệu theo từng page.
- Loại Diátaxis chính: **Reference**.

Bắt buộc có:

- Shared props (dữ liệu có ở mọi page).
- Props contract cho Public pages (bảng: prop, kiểu, bắt buộc, mô tả).
- Props contract cho Admin pages.
- Dữ liệu bắt buộc, dữ liệu tùy chọn, chuẩn lỗi.
- Trạng thái loading, empty, error và fallback.
- Pagination format (nếu có).
- Flash messages và notification format.

Gợi ý theo profile:

- Có Inertia: mô tả props contract cho từng page và shared props.
- Không dùng Inertia: giữ tên file để tương thích checklist, nội dung chuyển thành page data contract theo framework thực tế (REST API response, GraphQL schema, tRPC types...).

---

## 11. 10-api-reference.md ⭐ MỚI

🎯 Mục tiêu:

- Tài liệu tham chiếu API endpoints đầy đủ.
- Loại Diátaxis chính: **Reference**.

Bắt buộc có:

- Thông tin chung (base URL, versioning strategy, authentication method).
- Danh sách endpoints theo nhóm resource (bảng: method, path, mô tả, auth, rate limit).
- Cho mỗi endpoint hoặc nhóm endpoint quan trọng:
  - Request headers.
  - Request body / query params (bảng: field, kiểu, bắt buộc, validation, mô tả).
  - Response body (JSON mẫu + mô tả từng field).
  - Error responses (bảng: status code, error code, message mẫu).
- Chuẩn response format chung (success, error, pagination).
- Rate limiting policy.
- CORS policy.
- Versioning strategy (URL path, header, query param).
- Webhook specs (nếu có).

Gợi ý theo profile:

- REST API: mô tả theo resource-method-path.
- GraphQL: mô tả schema, queries, mutations, subscriptions.
- gRPC: mô tả proto definitions.
- Không có API public: mô tả internal API contract giữa frontend-backend.

Mermaid diagrams đề xuất:
- Sequence diagram cho luồng authentication.

---

## 12. 11-testing-strategy.md ⭐ MỚI

🎯 Mục tiêu:

- Chiến lược kiểm thử toàn diện cho dự án.
- Loại Diátaxis chính: **How-to** + **Explanation** phụ.

Bắt buộc có:

- Testing pyramid (mô tả tỉ lệ unit : integration : e2e).
- Unit tests:
  - Scope (model, service, helper).
  - Framework / library dùng.
  - Naming convention.
  - Command chạy tests.
- Integration tests:
  - Scope (API routes, middleware, database).
  - Database strategy (in-memory, transaction rollback, dedicated test DB).
- End-to-end tests:
  - Scope (user flows quan trọng nhất).
  - Tool dùng (Cypress, Playwright, Dusk...).
  - Danh sách E2E flows cần cover.
- Coverage targets (tỉ lệ % tối thiểu từng level).
- CI integration (tests chạy khi nào, fail threshold).
- Test data strategy (factory, fixture, seed).
- Mocking strategy (external APIs, email, payment...).
- Performance testing (load test, stress test — nếu áp dụng).
- Security testing (penetration test, OWASP checklist — nếu áp dụng).

Gợi ý theo profile:

- Dự án backend-heavy: ưu tiên mô tả unit + integration tests.
- Dự án frontend-heavy: ưu tiên mô tả component tests + E2E.
- Dự án nhỏ: tập trung vào smoke tests và critical path E2E.

Mermaid diagrams đề xuất:
- Flowchart cho testing pipeline trong CI.

---

## 13. 12-devops-deployment.md ⭐ MỚI

🎯 Mục tiêu:

- Mô tả hạ tầng, CI/CD pipeline và quy trình triển khai.
- Loại Diátaxis chính: **How-to** + **Reference** phụ.

Bắt buộc có:

- Hosting platform (VPS, cloud provider, PaaS).
- Environments (development, staging, production) — bảng so sánh.
- CI/CD pipeline:
  - Tool dùng (GitHub Actions, GitLab CI, Jenkins...).
  - Các stage: lint → test → build → deploy.
  - Quality gates (điều kiện để pass).
  - Trigger rules (khi nào chạy pipeline).
- Docker setup (nếu dùng):
  - Dockerfile mô tả.
  - docker-compose services.
  - Image registry.
- Deployment strategy (rolling, blue-green, canary).
- Rollback procedure (step-by-step).
- Monitoring và alerting:
  - Tool dùng (Sentry, Grafana, CloudWatch...).
  - Metrics theo dõi (CPU, memory, response time, error rate).
  - Alert rules.
- Backup strategy (database, uploaded files, frequency).
- Domain và SSL management.
- Secret management (env vars, vault...).

Gợi ý theo profile:

- VPS / bare metal: mô tả server setup, nginx config, systemd services.
- Cloud (AWS/GCP/Azure): mô tả managed services, IaC.
- PaaS (Vercel, Railway, Forge): mô tả integration config.
- Serverless: mô tả function config, cold start, limits.

Mermaid diagrams bắt buộc:
- Deployment diagram.
- CI/CD Pipeline flowchart.

---

## 14. 13-environment-setup.md ⭐ MỚI

🎯 Mục tiêu:

- Hướng dẫn cài đặt đầy đủ để developer mới chạy project trong 30 phút.
- Loại Diátaxis chính: **Tutorial**.

Bắt buộc có:

- Prerequisites (bảng: tool, version, link download).
- Step-by-step setup:
  1. Clone repository.
  2. Cài đặt dependencies (backend + frontend).
  3. Copy và cấu hình `.env`.
  4. Setup database (create DB, run migration, seed).
  5. Setup services phụ (Redis, Meilisearch, queue...).
  6. Chạy dev server.
  7. Verify — cách kiểm tra mọi thứ hoạt động.
- Danh sách biến môi trường (bảng: key, mô tả, bắt buộc, giá trị mặc định, ví dụ).
- Môi trường Docker (nếu có docker-compose dev):
  - Cách chạy bằng Docker.
  - Khác biệt so với native setup.
- IDE setup recommendations (extensions, config).
- Troubleshooting FAQ:
  - Lỗi thường gặp khi setup.
  - Cách fix từng lỗi.
  - Liên hệ hỗ trợ nếu không tự fix được.
- Accounts / credentials cho development (nếu có seeder tạo sẵn user mẫu).

Mermaid diagrams đề xuất:
- Không bắt buộc — tập trung vào step-by-step text.

---

## 15. 14-glossary-conventions.md ⭐ MỚI

🎯 Mục tiêu:

- Từ điển thuật ngữ dự án và quy ước coding/workflow.
- Loại Diátaxis chính: **Reference**.

Bắt buộc có:

- Glossary thuật ngữ dự án (bảng: thuật ngữ, viết tắt, định nghĩa, ví dụ).
- Coding conventions:
  - Naming convention (file, class, method, variable, database column).
  - Code style (PSR, ESLint config, Prettier config...).
  - Comment convention.
- Git workflow:
  - Branching strategy (gitflow, trunk-based, feature branch).
  - Branch naming convention.
  - Commit message format (conventional commits).
  - PR/MR template và review process.
  - Merge strategy (squash, rebase, merge commit).
- Folder structure overview:
  - Backend folder map (ngắn gọn, link đến 04-backend-plan).
  - Frontend folder map (ngắn gọn, link đến 05-frontend-plan).
- Versioning convention (semver, calver, date-based).
- Documentation update rules (khi nào phải update docs).

Mermaid diagrams đề xuất:
- Flowchart cho git workflow (branch → PR → review → merge → deploy).

---

## 16. 15-changelog.md ⭐ MỚI

🎯 Mục tiêu:

- Theo dõi lịch sử thay đổi theo version.
- Loại Diátaxis chính: **Reference**.

Bắt buộc có:

- Header giải thích format changelog.
- Template entry cho mỗi version:
  - Ngày release.
  - Added (tính năng mới).
  - Changed (thay đổi).
  - Deprecated (sắp bỏ).
  - Removed (đã bỏ).
  - Fixed (sửa lỗi).
  - Security (bản vá bảo mật).
- Ít nhất 1 entry mẫu cho version hiện tại.
- Link đến tag/release trên Git (nếu có).
- Migration notes (nếu version có breaking changes).

Mermaid diagrams đề xuất:
- Không cần.

---

## Tham chiếu chéo giữa các file

```
README.md
  └── Link đến tất cả 15 file

01-project-overview ←→ 02-architecture (scope → kiến trúc)
02-architecture ←→ 03-database-schema (container → data)
02-architecture ←→ 04-backend-plan (container → module)
02-architecture ←→ 05-frontend-plan (container → UI)
02-architecture ←→ 12-devops-deployment (container → infra)

04-backend-plan ←→ 10-api-reference (controller → endpoint)
04-backend-plan ←→ 08-authorization-plan (middleware → policy)
04-backend-plan ←→ 09-page-data-contract (controller → props)
04-backend-plan ←→ 11-testing-strategy (service → test)

05-frontend-plan ←→ 09-page-data-contract (component → props)
05-frontend-plan ←→ 08-authorization-plan (UI → role-based rendering)

06-implementation-phases → tham chiếu ngược tất cả file technical
07-advanced-features → phụ thuộc kỹ thuật link đến 02, 03, 04, 05

13-environment-setup → tham chiếu 03 (DB setup), 12 (Docker)
14-glossary-conventions → được tham chiếu bởi tất cả file khác
15-changelog → tham chiếu 06 (phase nào tương ứng version nào)
```

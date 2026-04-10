---
name: news-docs-bootstrap
description: "Khởi tạo bộ tài liệu dự án web toàn diện gồm README.md và 15 file đánh số từ 01-project-overview.md đến 15-changelog.md. Bao phủ kiến trúc, database, backend, frontend, phân quyền, API, testing, DevOps, environment setup, glossary và changelog. Dùng cho mọi loại dự án web khi cần scaffold docs chuyên nghiệp theo chuẩn Diátaxis + C4 Model."
argument-hint: "Tên dự án; loại sản phẩm web; stack kỹ thuật; thư mục output; mức chi tiết (roadmap | full-spec)"
user-invocable: true
---

# Skill Khởi tạo bộ docs dự án toàn diện

## Mục tiêu

Skill này tạo bộ tài liệu markdown **toàn diện nhất** cho dự án web, bao phủ mọi khía cạnh từ nghiệp vụ, kiến trúc, dữ liệu, backend, frontend, API, testing, DevOps, environment setup, đến quy ước dự án.

Bộ docs tuân theo:
- **Diátaxis Framework** — tổ chức nội dung theo 4 loại: Tutorial, How-to, Explanation, Reference.
- **C4 Model** — mô tả kiến trúc từ System Context → Container → Component.
- **arc42 principles** — cấu trúc tài liệu kiến trúc phần mềm chuẩn công nghiệp.
- **Docs-as-Code** — tài liệu là code, nằm cùng repo, cập nhật cùng workflow.

## Khi nào dùng

- Cần bootstrap tài liệu chuyên nghiệp ngay từ đầu dự án.
- Cần chuẩn hóa cách viết docs cho team.
- Cần tạo nhanh bộ docs toàn diện để onboard developer mới trong 30 phút.
- Cần bộ khung tái sử dụng cho nhiều domain web khác nhau.
- Cần đồng bộ giữa kỹ thuật, sản phẩm, UX/UI, kiến trúc, testing, DevOps và kế hoạch triển khai.
- Cần nâng cấp hoặc chuẩn hóa lại bộ docs hiện có.

## Kết quả đầu ra bắt buộc

Skill phải tạo đủ **16 file** sau trong thư mục docs mục tiêu:

### Core — Tổng quan & Kiến trúc
| # | File | Vai trò | Diátaxis |
|---|------|---------|----------|
| 1 | `README.md` | Mục lục + hướng dẫn đọc docs | Explanation + Reference |
| 2 | `01-project-overview.md` | Bài toán nghiệp vụ, persona, scope, KPI | Explanation |
| 3 | `02-architecture.md` | Kiến trúc hệ thống, C4 diagrams, ADR | Explanation |
| 4 | `03-database-schema.md` | Schema dữ liệu, ERD, migration policy | Reference |

### Technical — Backend & Frontend
| # | File | Vai trò | Diátaxis |
|---|------|---------|----------|
| 5 | `04-backend-plan.md` | Models, controllers, middleware, caching | Explanation + Reference |
| 6 | `05-frontend-plan.md` | Pages, components, design system, perf | Explanation + Reference |
| 7 | `08-authorization-plan.md` | Ma trận role-action-resource, policies | Reference |
| 8 | `09-page-data-contract.md` | Page data contract, shared props | Reference |
| 9 | `10-api-reference.md` | API endpoints, request/response spec | Reference |

### Operations — Triển khai & Kiểm thử
| # | File | Vai trò | Diátaxis |
|---|------|---------|----------|
| 10 | `06-implementation-phases.md` | Lộ trình triển khai, Gantt chart | How-to |
| 11 | `07-advanced-features.md` | Tính năng nâng cao sau MVP | Explanation |
| 12 | `11-testing-strategy.md` | Testing pyramid, coverage, CI tests | How-to + Explanation |
| 13 | `12-devops-deployment.md` | CI/CD pipeline, Docker, monitoring | How-to + Reference |

### Foundation — Onboarding & Conventions
| # | File | Vai trò | Diátaxis |
|---|------|---------|----------|
| 14 | `13-environment-setup.md` | Setup dev environment step-by-step | Tutorial |
| 15 | `14-glossary-conventions.md` | Thuật ngữ, coding standards, git workflow | Reference |
| 16 | `15-changelog.md` | Lịch sử thay đổi theo version | Reference |

Ghi chú:
- Tên file giữ nguyên để tương thích checklist chuẩn.
- Nội dung từng file phải linh hoạt theo stack thực tế của dự án.
- Thứ tự đánh số file **KHÔNG** thay đổi sau khi đã tạo.

---

## Quy trình thực thi

### Bước 1: Auto-detect stack từ codebase

Trước khi hỏi user, tự quét workspace để nhận diện stack:

```
Quét file cấu hình:
├── package.json          → Frontend framework, dependencies, scripts
├── composer.json         → Backend framework (Laravel, Symfony...)
├── Dockerfile           → Container setup
├── docker-compose.yml   → Services (DB, Redis, Meilisearch...)
├── .env.example         → Biến môi trường, services, drivers
├── tsconfig.json        → TypeScript config
├── vite.config.*        → Build tool config
├── next.config.*        → Next.js config
├── nuxt.config.*        → Nuxt config
├── tailwind.config.*    → Tailwind CSS
├── .github/workflows/   → CI/CD pipeline
├── Procfile             → Hosting config
└── vercel.json / fly.toml / railway.json → PaaS config

Quét cấu trúc thư mục:
├── app/Models/           → Laravel models (nhận diện Eloquent)
├── app/Http/Controllers/ → Laravel controllers
├── resources/js/Pages/   → Inertia.js pages
├── src/pages/            → Next.js / Nuxt pages
├── database/migrations/  → Migration files (nhận diện DB engine)
├── tests/                → Test structure
└── routes/               → Route files
```

Kết quả auto-detect lưu thành **Profile dự án** dùng cho toàn bộ quy trình.

### Bước 2: Xác nhận và bổ sung profile dự án

Dựa trên kết quả auto-detect, xác nhận hoặc hỏi bổ sung:

**Profile dự án bắt buộc chốt:**

| Thuộc tính | Mô tả | Ví dụ |
|------------|-------|-------|
| Loại sản phẩm | landing page, CMS, dashboard, SaaS, ecommerce, portal | News/Media CMS |
| Rendering model | SSR, SSG, SPA, MPA, hybrid | SSR (Inertia) |
| Frontend stack | React, Vue, Next.js, Nuxt, Angular, Svelte | Vue 3 + Inertia |
| Backend stack | monolith, BFF, microservices, serverless, headless | Laravel monolith |
| Data layer | SQL engine, NoSQL, third-party API, no DB | MySQL 8 |
| Cache/Queue | Redis, Memcached, SQS, none | Redis |
| Search | Meilisearch, Algolia, Elasticsearch, none | Meilisearch |
| Hosting | VPS, AWS, Vercel, Railway, Docker, bare metal | VPS + Docker |
| CI/CD | GitHub Actions, GitLab CI, Jenkins, none | GitHub Actions |
| Auth method | Session, JWT, OAuth, Sanctum, Passport | Laravel Sanctum |
| Repo structure | monorepo, single-repo, multi-repo | single-repo |
| Has public API? | Yes / No / Internal only | Internal only |
| Realtime? | WebSocket, SSE, Pusher, none | Pusher |
| Mobile support? | Responsive only, PWA, Native app | Responsive |

Nếu auto-detect đã nhận diện đủ → **KHÔNG cần hỏi lại**, chỉ xác nhận nhanh.
Nếu thiếu thông tin quan trọng → Hỏi tối đa 5 câu ngắn gọn.

### Bước 3: Khảo sát tài liệu hiện có

- Tìm tài liệu sẵn có trong workspace (thư mục `docs/`, `README.md`, wiki...).
- Đọc conventions, kiến trúc hiện tại, ràng buộc bảo mật, yêu cầu nghiệp vụ.
- **Nếu đã có docs**: so sánh với blueprint, xác định file nào cần tạo mới, file nào cần cập nhật.
- **Nếu chưa có docs**: tạo mới toàn bộ 16 file.

### Bước 4: Lập bản đồ file và phạm vi

- Dùng blueprint chi tiết tại [doc-blueprint](./references/doc-blueprint.md).
- Dùng hướng dẫn phong cách tại [writing-style-guide](./references/writing-style-guide.md).
- Dùng hướng dẫn Diátaxis tại [diataxis-guide](./references/diataxis-guide.md).
- Không chép lặp toàn bộ nội dung giữa các file.
- Ưu tiên link chéo giữa các file liên quan (xem bản đồ tham chiếu trong blueprint).

### Bước 5: Viết tài liệu theo thứ tự phụ thuộc

Viết theo 4 batch theo thứ tự phụ thuộc:

**Batch 1 — Foundation (viết trước tiên):**
1. `01-project-overview.md` — Định nghĩa mục tiêu và phạm vi
2. `14-glossary-conventions.md` — Chốt thuật ngữ và quy ước

**Batch 2 — Architecture & Data (cần Batch 1):**
3. `02-architecture.md` — Kiến trúc tổng thể + C4 diagrams
4. `03-database-schema.md` — Schema dữ liệu + ERD

**Batch 3 — Implementation (cần Batch 2):**
5. `04-backend-plan.md` — Backend modules
6. `05-frontend-plan.md` — Frontend pages + components
7. `08-authorization-plan.md` — Phân quyền
8. `09-page-data-contract.md` — Page data contract
9. `10-api-reference.md` — API endpoints

**Batch 4 — Operations & Roadmap (cần Batch 3):**
10. `11-testing-strategy.md` — Chiến lược kiểm thử
11. `12-devops-deployment.md` — CI/CD + deployment
12. `13-environment-setup.md` — Setup environment
13. `06-implementation-phases.md` — Lộ trình triển khai
14. `07-advanced-features.md` — Tính năng nâng cao
15. `15-changelog.md` — Changelog

**Cuối cùng:**
16. `README.md` — Mục lục tổng hợp (viết sau cùng vì cần link tất cả file)

### Bước 6: Áp dụng logic phân nhánh theo stack

**Phân nhánh Backend:**
- Nếu dự án không có backend riêng → file 04 chuyển thành Integration Plan cho API/BaaS/headless CMS.
- Nếu dự án serverless → file 04 mô tả functions, triggers, limits thay vì controllers.

**Phân nhánh Database:**
- Nếu dự án không có DB riêng → file 03 mô tả data model, storage strategy và ràng buộc đồng bộ.
- Nếu dự án dùng NoSQL → file 03 mô tả collections, document shape, indexing.

**Phân nhánh Frontend:**
- Nếu không dùng Inertia → file 09 giữ tên nhưng nội dung chuyển thành page data contract cho framework đang dùng.
- Nếu dự án thiên UI → file 05 bổ sung design system chi tiết, component states, accessibility.

**Phân nhánh API:**
- Nếu không có public API → file 10 mô tả internal API contract.
- Nếu dùng GraphQL → file 10 mô tả schema, queries, mutations thay vì REST endpoints.

**Phân nhánh DevOps:**
- Nếu dùng PaaS (Vercel/Railway) → file 12 tập trung vào config thay vì Docker/server.
- Nếu serverless → file 12 mô tả function deployment, cold start, limits.

**Phân nhánh Testing:**
- Nếu dự án nhỏ → file 11 tập trung vào smoke tests và critical path E2E.
- Nếu dự án lớn → file 11 cover đầy đủ unit, integration, E2E, performance, security.

**Phân nhánh Monorepo:**
- Nếu monorepo → file 14 phải bao gồm workspace-specific conventions.
- Nếu monorepo → file 13 phải có hướng dẫn setup cho từng package.

### Bước 7: Thêm Mermaid diagrams

Áp dụng template từ [mermaid-templates](./references/mermaid-templates.md).

**Diagrams bắt buộc (tối thiểu 3):**
- 1 System Context hoặc Container diagram → file 02.
- 1 ERD diagram → file 03.
- 1 Sequence hoặc Flowchart → file 04 hoặc 10.

**Diagrams khuyến khích:**
- User Journey flowchart → file 01 hoặc 05.
- State diagram (authorization) → file 08.
- Gantt chart → file 06.
- Deployment diagram → file 12.
- CI/CD pipeline flowchart → file 12.

### Bước 8: Chuẩn hóa chất lượng nội dung

- Tuân theo [writing-style-guide](./references/writing-style-guide.md) cho heading, bảng, code block, tone.
- Tuân theo [diataxis-guide](./references/diataxis-guide.md) cho phân loại nội dung.
- Bảo đảm tiếng Việt đầy đủ dấu, thuật ngữ kỹ thuật giữ nguyên tiếng Anh.
- Bảo đảm mỗi file có: mục tiêu, nội dung chính, checklist nghiệm thu, tham chiếu.
- Code block luôn chỉ định ngôn ngữ.
- Bảng có header và formatting rõ ràng.

### Bước 9: Rà soát tính đầy đủ

Chạy checklist tại [quality-gates](./references/quality-gates.md):

- Xác nhận đủ 16 file.
- Xác nhận mỗi file có nhiệm vụ riêng, không chồng chéo quá mức.
- Xác nhận không chứa secrets, token, mật khẩu.
- Xác nhận có ít nhất 3 mermaid diagrams.
- Xác nhận tất cả cross-references hợp lệ.
- Xác nhận nội dung phân loại Diátaxis đúng.
- Báo cáo trạng thái PASS/FAIL cho từng gate.

### Bước 10: Báo cáo và gợi ý bước tiếp

- Tóm tắt những gì đã tạo (bảng: file, trạng thái, dòng, diagram count).
- Nêu điểm còn mơ hồ cần xác nhận.
- Nêu điểm yếu cần bổ sung (dựa trên quality gates FAIL).
- Đề xuất prompt ví dụ để mở rộng hoặc cập nhật docs.
- Nêu lịch trình review docs đề xuất (quarterly).

---

## Điểm quyết định và câu hỏi làm rõ

Khi thông tin thiếu hoặc mâu thuẫn SAU KHI auto-detect, cần hỏi tối thiểu:

1. Loại dự án web cụ thể và nhóm người dùng chính?
2. Stack nào đã chốt, stack nào còn mở?
3. Có yêu cầu bắt buộc về hạ tầng (Docker, serverless, cloud vendor)?
4. Có cần giữ nguyên 16 file hay cho phép bỏ bớt/thêm file?
5. Mức chi tiết: roadmap tổng quan hay đặc tả đến level sprint?
6. Có public API không? Nếu có, format nào (REST, GraphQL, gRPC)?
7. Có yêu cầu đặc biệt về testing (compliance, security audit)?

**Quy tắc:** Không hỏi quá 7 câu. Ưu tiên auto-detect trước, chỉ hỏi khi thực sự thiếu.

---

## Tiêu chí hoàn thành

- Đủ 16 file theo danh sách bắt buộc.
- Nội dung nhất quán theo profile kỹ thuật đã xác nhận.
- Có luồng request, thiết kế dữ liệu, phân quyền, API spec, testing strategy, DevOps pipeline.
- Có ít nhất 3 mermaid diagrams (System Context/Container, ERD, Sequence/Flow).
- Có checklist xác nhận chất lượng và khả năng triển khai (13 gates).
- Developer mới có thể hiểu dự án và setup env trong 30 phút từ docs.
- Không ràng buộc cứng vào một tên dự án hoặc framework cụ thể (trừ khi user chỉ định).
- Cross-references giữa các file hoàn chỉnh và hợp lệ.

---

## Chống mẫu xấu

### Về cấu trúc
- ❌ Viết một file quá dài và bỏ trống các file còn lại.
- ❌ Trộn nội dung backend vào frontend plan theo cách khó thực thi.
- ❌ Giữ nguyên tên công nghệ sai với stack thực tế.
- ❌ Copy nguyên block nội dung từ file này sang file kia.

### Về nội dung
- ❌ Nội dung phân quyền chung chung, thiếu ma trận role-action-resource.
- ❌ Áp đặt sẵn tính năng nâng cao không liên quan domain sản phẩm.
- ❌ API reference chỉ liệt kê endpoint mà không có request/response spec.
- ❌ Testing strategy chỉ liệt kê tool mà không có coverage target và CI integration.
- ❌ Environment setup thiếu troubleshooting — developer setup lỗi không biết fix.

### Về visual
- ❌ Bộ docs không có diagram nào — pure text wall.
- ❌ Diagram quá phức tạp, hơn 20 node trong 1 diagram.
- ❌ Diagram không có chú thích, label bằng code thay vì ngôn ngữ tự nhiên.

### Về Diátaxis
- ❌ Trộn lẫn tutorial với reference trong cùng section.
- ❌ File Reference viết lan man giải thích lý do thay vì tra cứu nhanh.
- ❌ File Tutorial giả định reader đã biết hệ thống.

### Về bảo mật
- ❌ Hardcode API key, database password, secret key trong tài liệu.
- ❌ Liệt kê credentials thật thay vì placeholder.

---

## Prompt mẫu để gọi skill

### Tạo mới toàn bộ
- "Tạo bộ docs 16 file cho dự án web quản trị nội bộ theo React + Node.js + PostgreSQL, mức chi tiết đầy đủ."
- "Khởi tạo bộ docs toàn diện cho dự án ecommerce dùng Next.js + headless CMS."
- "Tạo docs dự án news portal dùng Laravel + Vue + Inertia + MySQL + Redis + Meilisearch."

### Cập nhật/nâng cấp
- "Dựa trên tài liệu hiện có trong docs/, cập nhật lại toàn bộ 16 file và bổ sung file còn thiếu."
- "Nâng cấp bộ docs hiện tại từ 10 file lên 16 file, giữ nguyên nội dung cũ."

### Tùy chỉnh
- "Tạo bộ docs nhưng bỏ qua file 10 (API Reference) vì dự án không có API."
- "Tạo bộ docs với mức chi tiết roadmap (không cần full-spec cho từng endpoint)."

### Đặc thù domain
- "Tạo docs cho dự án SaaS multi-tenant dùng Laravel + Vue, hosting trên AWS."
- "Tạo docs cho dự án mobile-first PWA dùng Nuxt 3 + Supabase."
- "Tạo docs cho microservices dùng NestJS + MongoDB + Docker + Kubernetes."

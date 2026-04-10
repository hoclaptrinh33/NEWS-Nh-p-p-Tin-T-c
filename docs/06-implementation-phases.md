# 06 - Các giai đoạn triển khai

## 🎯 Mục tiêu

Tài liệu này chia lộ trình triển khai hệ thống Nhịp Đập Tin Tức thành các phase có mục tiêu, task, Definition of Done, rủi ro và cách rollback rõ ràng.

**Loại Diátaxis chính:** How-to

**Đối tượng đọc:** Tech Lead, Project Manager, Backend Developer, Frontend Developer, QA, DevOps

## Tổng quan lộ trình

| Phase   | Mục tiêu            | Kết quả chính                                        |
| ------- | ------------------- | ---------------------------------------------------- |
| Phase 1 | Nền tảng kỹ thuật   | Môi trường chạy ổn định, auth cơ bản, schema dữ liệu |
| Phase 2 | CMS workflow        | Luồng soạn, duyệt, xuất bản hoàn chỉnh               |
| Phase 3 | Trải nghiệm độc giả | Trang chủ block, đọc bài, tìm kiếm hoạt động         |
| Phase 4 | AI highlight engine | Hybrid scoring và tóm tắt chạy nền                   |
| Phase 5 | Hardening và launch | Hoàn thiện test, CI/CD, monitoring, rollout          |

## Mermaid: Gantt timeline

```mermaid
gantt
    title Lộ trình triển khai Nhịp Đập Tin Tức
    dateFormat  YYYY-MM-DD
    axisFormat  %d/%m

    section Phase 1 - Nền tảng
    Thiết lập môi trường         :done, p1a, 2026-04-08, 4d
    Auth và RBAC cơ bản          :done, p1b, after p1a, 6d
    Database schema và seed      :done, p1c, after p1a, 6d

    section Phase 2 - CMS
    CRUD bài viết và media       :active, p2a, after p1c, 10d
    Workflow draft review publish:p2b, after p2a, 7d

    section Phase 3 - Public
    Foundation route và contract :p3a, after p2b, 3d
    Homepage block và widgets    :p3b, after p3a, 5d
    Article detail và SEO        :p3c, after p3b, 4d
    Search và bộ lọc             :p3d, after p3c, 4d
    Public quality gate          :p3e, after p3d, 3d

    section Phase 4 - AI
    Hybrid scoring worker        :p4a, after p3e, 8d
    Summarization và cache       :p4b, after p4a, 6d

    section Phase 5 - Launch
    Testing và hardening         :p5a, after p4b, 8d
    CI CD và deployment          :p5b, after p5a, 6d
    Release production           :milestone, p5c, after p5b, 0d
```

## Phase 1 - Nền tảng kỹ thuật

### Mục tiêu

Khởi tạo hạ tầng dev, dữ liệu nền, và bảo mật truy cập cơ bản.

### Tasks

- [x] Thiết lập Docker Compose cho PostgreSQL, Redis, Ollama.
- [x] Khởi tạo schema database và seed roles/users.
- [x] Triển khai auth login/logout/refresh với JWT cookie.
- [x] Bổ sung endpoint `GET /v1/auth/csrf` và luồng `forgot-password`/`reset-password`.
- [x] Bật RBAC guard ở các route CMS cơ bản.

### Definition of Done

- API health check xanh.
- CMS đăng nhập được bằng tài khoản seed.
- CSRF token được cấp ổn định cho các endpoint ghi.
- Migration và seed chạy ổn định.

### Commands vận hành

```bash
npm install
docker compose up -d postgres redis ollama
docker compose exec ollama ollama pull gemma4:e4b
npm run db:migrate
npm run db:seed
npm run dev
```

### Rủi ro và giảm thiểu

| Rủi ro                         | Giảm thiểu                                                              |
| ------------------------------ | ----------------------------------------------------------------------- |
| Môi trường dev không đồng nhất | Chuẩn hóa qua file [13-environment-setup.md](./13-environment-setup.md) |
| Sai lệch schema giữa máy dev   | Bắt buộc migrate từ source chung                                        |

### Phụ thuộc

- Không phụ thuộc phase trước.

## Phase 2 - CMS workflow

### Mục tiêu

Hoàn thiện luồng biên tập: tạo bài, chỉnh sửa, submit, duyệt, xuất bản.

### Tasks

- [x] Xây CRUD bài viết, danh mục, tag, media.
- [x] Hoàn tất CRUD danh mục và tag.
- [x] Hoàn tất CRUD media và liên kết media vào bài viết.
- [x] Bổ sung trạng thái workflow và kiểm tra transition hợp lệ.
- [x] Bổ sung nhánh review fail với endpoint trả bài `POST /v1/cms/articles/{id}/reject`.
- [x] Bổ sung endpoint khóa/mở tài khoản `PATCH /v1/cms/users/{id}/status` cho admin.
- [x] Bổ sung module quản lý cấu hình hệ thống qua API `GET/PATCH /v1/cms/system-settings`.
- [x] Bổ sung module điều khiển highlight thủ công `POST /v1/cms/highlights/articles/{articleId}/toggle` và `PATCH /v1/cms/highlights/{id}/override`.
- [x] Ghi audit log cho thao tác nhạy cảm.
- [x] Hoàn thiện policy phân quyền chi tiết.

### Definition of Done

- Writer chỉ thao tác bài của mình.
- Editor duyệt và publish được bài hợp lệ.
- Editor có thể trả bài cần sửa về `DRAFT` từ `PENDING_REVIEW`.
- Admin xem và quản lý role người dùng.
- Admin có thể khóa/mở tài khoản và hệ thống chặn hạ cấp admin active cuối cùng.
- Editor/Admin có thể điều khiển highlight thủ công và override điểm theo quyền.

### Rủi ro và giảm thiểu

| Rủi ro                            | Giảm thiểu                                                                 |
| --------------------------------- | -------------------------------------------------------------------------- |
| Luồng trạng thái bị lỗi nghiệp vụ | Viết integration tests cho workflow                                        |
| Phân quyền thiếu chặt             | Đối chiếu ma trận ở [08-authorization-plan.md](./08-authorization-plan.md) |

### Phụ thuộc

- Cần hoàn thành Phase 1.

## Phase 3 - Trải nghiệm độc giả

### Mục tiêu

Đưa cổng đọc báo vào hoạt động với trang chủ block-based, bài chi tiết và tìm kiếm.

### Tách nhỏ Phase 3 thành mini-phase

| Mini-phase                      | Mục tiêu                                               | Skill chính áp dụng                                                            | Deliverable                                               |
| ------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------ | --------------------------------------------------------- |
| Phase 3.1 - Foundation public   | Chốt kiến trúc route và data contract cho public pages | `nextjs-app-router-patterns`, `documentation-writer`                           | Skeleton route public + contract mapping FE/BE            |
| Phase 3.2 - Homepage và widgets | Hoàn thiện trang chủ SSR và block chuyên mục           | `nextjs-app-router-patterns`, `vercel-react-best-practices`, `frontend-design` | Trang chủ `/` chạy ổn định với block, highlights, widgets |
| Phase 3.3 - Article detail      | Hoàn thiện trang đọc bài theo slug và breadcrumb       | `nextjs-app-router-patterns`, `vercel-react-best-practices`                    | Trang `/tin-tuc/[slug]` chuẩn SEO, có fallback lỗi        |
| Phase 3.4 - Search experience   | Hoàn thiện trang tìm kiếm có filter và phân trang      | `nextjs-app-router-patterns`, `vercel-react-best-practices`                    | Trang `/tim-kiem` có query params đồng bộ URL             |
| Phase 3.5 - Quality gate public | Khóa chất lượng về E2E, hiệu năng, accessibility       | `webapp-testing`, `vercel-react-best-practices`                                | Public flows đạt quality gate trước khi qua Phase 4       |

### Workflow áp dụng skill

1. Dùng `nextjs-app-router-patterns` để chốt cấu trúc `app/`, chiến lược SSR/revalidate, và pattern loading/error boundary.
2. Dùng `vercel-react-best-practices` để loại bỏ waterfall, tối ưu bundle, và kiểm soát re-render ở các page public.
3. Dùng `frontend-design` để chuẩn hóa component hiển thị tin theo hướng đọc báo rõ ràng, giàu phân cấp thị giác.
4. Dùng `webapp-testing` để kiểm thử luồng người dùng thực tế bằng Playwright trước khi chuyển sang Phase 4.
5. Dùng `documentation-writer` để đồng bộ tài liệu contract/acceptance criteria giữa frontend, backend và QA.

### Phase 3.1 - Foundation public

#### Tasks

- [x] Chốt route group public gồm `/`, `/tin-tuc/[slug]`, `/tim-kiem`, `/chuyen-muc/[slug]`, `/tag/[slug]` theo App Router.
- [x] Đồng bộ contract dữ liệu giữa frontend và backend theo [09-page-data-contract.md](./09-page-data-contract.md) và [10-api-reference.md](./10-api-reference.md).
- [x] Chốt render mode từng route: homepage SSR + revalidate, article detail SSR, search SSR + client filter.
- [x] Chốt quy ước cache key có version tường minh cho homepage/category tree (`home_layout_version`, `category_tree_version`).

#### Definition of Done

- [x] Route skeleton public chạy ổn định trên local.
- [x] Có checklist mapping contract FE/BE được sign-off.
- [x] Không còn mismatch field giữa API và page data contract.

### Phase 3.2 - Homepage và widgets

#### Tasks

- [x] Xây trang chủ SSR block-based với `NewsBlock`, `HighlightPanel`, `WidgetRail`.
- [x] Tích hợp dữ liệu từ `GET /v1/public/home` theo nguyên tắc cache-first.
- [x] Bổ sung đầy đủ trạng thái `loading`, `empty`, `error`, `fallback` cho block và widget.
- [x] Tối ưu fetch song song cho nguồn dữ liệu độc lập để tránh waterfall.
- [x] Rà soát nội dung hiển thị tiếng Việt có dấu đầy đủ trên UI public.

#### Definition of Done

- [x] E2E `E2E-PUB-001` pass ổn định.
- [ ] Trang chủ đạt ngưỡng mục tiêu hiệu năng đã định.
- [x] Cache miss vẫn phục vụ được dữ liệu fallback hợp lệ.

### Phase 3.3 - Article detail

#### Tasks

- [x] Hoàn thiện route `/tin-tuc/[slug]` dùng dữ liệu từ `GET /v1/public/articles/{slug}`.
- [x] Render `breadcrumb`, `relatedByTag`, metadata tác giả theo contract.
- [x] Hoàn thiện SEO metadata và structured data cho trang bài.
- [x] Bổ sung xử lý lỗi `404` và `410` đúng đặc tả API.

#### Definition of Done

- [x] E2E `E2E-PUB-003` pass.
- [x] Route slug ổn định với dữ liệu publish thực.
- [x] Metadata SEO và breadcrumb hiển thị đúng ngữ cảnh.

### Phase 3.4 - Search experience

#### Tasks

- [x] Hoàn thiện trang `/tim-kiem` với bộ lọc theo `q`, `category`, `from`, `to`, `page`, `pageSize`.
- [x] Đồng bộ trạng thái filter với URL để hỗ trợ chia sẻ link tìm kiếm.
- [x] Áp dụng debounce và chống gọi lặp request khi người dùng nhập nhanh.
- [x] Hoàn thiện UI kết quả, phân trang, empty state và error state.

#### Definition of Done

- [x] E2E `E2E-PUB-002` pass.
- [x] Kết quả trả đúng theo bộ lọc và phân trang.
- [x] URL tìm kiếm có thể reload/chia sẻ mà không mất ngữ cảnh.

### Phase 3.5 - Quality gate public

#### Tasks

- [x] Chạy bộ E2E public bắt buộc (`E2E-PUB-001`, `E2E-PUB-002`, `E2E-PUB-003`) trên staging.
- [ ] Kiểm tra accessibility cho các luồng chính: keyboard navigation, ARIA, color contrast.
- [ ] Đo và đối chiếu chỉ số hiệu năng trọng yếu (LCP, CLS, INP) theo performance budget.
- [x] Kiểm thử fallback khi cache miss để bảo đảm luồng đọc không gián đoạn.

#### Definition of Done

- [ ] Tất cả E2E public bắt buộc pass liên tiếp trên pipeline.
- [ ] Không còn lỗi critical trong console và không có regression UI nghiêm trọng.
- [ ] Báo cáo chất lượng đủ điều kiện mở khóa sang Phase 4.

### Definition of Done toàn Phase 3

- [x] Trang chủ hoạt động ổn định với block, highlights, widgets.
- [x] Luồng tìm kiếm trả kết quả đúng theo bộ lọc.
- [x] Route bài viết theo slug ổn định và đạt chuẩn SEO cơ bản.
- [ ] Public quality gate đạt yêu cầu trước khi chạy pipeline AI.

### Ma trận phụ thuộc nội bộ Phase 3

| Từ mini-phase | Đến mini-phase | Phụ thuộc                                |
| ------------- | -------------- | ---------------------------------------- |
| Phase 3.1     | Phase 3.2      | Route và contract nền tảng               |
| Phase 3.2     | Phase 3.3      | Component và dữ liệu trang chủ ổn định   |
| Phase 3.3     | Phase 3.4      | Chuẩn hóa dữ liệu đọc bài và taxonomy    |
| Phase 3.4     | Phase 3.5      | Hoàn tất luồng public để khóa chất lượng |

### Rủi ro và giảm thiểu

| Rủi ro                                | Giảm thiểu                                                                        |
| ------------------------------------- | --------------------------------------------------------------------------------- |
| SEO không như kỳ vọng                 | Kiểm tra SSR metadata, canonical, structured data từ sớm ở Phase 3.3              |
| Waterfall fetch làm chậm trang public | Tối ưu fetch song song và boundary theo khuyến nghị `vercel-react-best-practices` |
| Cache miss gây tăng độ trễ            | Tối ưu key TTL, pre-warm cache, và fallback snapshot cho widget/highlights        |
| Sai lệch filter giữa UI và API        | Bám chặt contract query params ở [10-api-reference.md](./10-api-reference.md)     |

### Phụ thuộc

- Cần hoàn thành Phase 2 cho dữ liệu CMS ổn định.
- Nội bộ Phase 3 đi theo thứ tự: 3.1 -> 3.2 -> 3.3 -> 3.4 -> 3.5.

## Phase 4 - AI highlight engine

### Mục tiêu

Kích hoạt pipeline background cho chấm điểm và tóm tắt tin quan trọng.

### Tách nhỏ Phase 4 thành mini-phase

| Mini-phase                                 | Mục tiêu chính                                            | Deliverable kỹ thuật                                                   |
| ------------------------------------------ | --------------------------------------------------------- | ---------------------------------------------------------------------- |
| Phase 4.1 - Data nền và queue hook         | Hoàn thiện schema dữ liệu AI + gắn trigger khi publish    | Prisma models/migration + enqueue job `ai.score.article` sau publish   |
| Phase 4.2 - Telemetry API                  | Ghi nhận impression/click phục vụ KPI CTR                 | Endpoint `POST /v1/telemetry/impression` và `POST /v1/telemetry/click` |
| Phase 4.3 - Worker scoring + summarization | Chạy nền Hybrid Scoring 70/30 và tóm tắt 3-4 câu          | Worker BullMQ xử lý `ai.score.article` và `ai.summarize.article`       |
| Phase 4.4 - Cache highlights + AI fallback | Làm mới cache highlights theo ngày và fallback khi AI lỗi | Redis cache highlights theo version key + fallback score/summary       |

### Tasks

- [x] Triển khai worker Hybrid Scoring 70/30.
- [x] Triển khai worker summarization 3-4 câu.
- [x] Cập nhật cache highlights theo ngày.
- [x] Triển khai endpoint telemetry impression/click và ghi dữ liệu vào `telemetry_events`.
- [x] Thiết lập fallback khi AI service lỗi.

### Definition of Done

- [x] Bài publish mới được chấm điểm trong SLA đã định.
- [x] Tin đạt ngưỡng có summary sẵn trong cache.
- [x] Chỉ số CTR highlight đo được từ dữ liệu telemetry theo ngày.
- [x] Không có request frontend nào chờ AI đồng bộ.

### Rủi ro và giảm thiểu

| Rủi ro                   | Giảm thiểu                                    |
| ------------------------ | --------------------------------------------- |
| AI latency tăng đột biến | Queue retry có giới hạn và degrade gracefully |
| Clickbait vượt ngưỡng    | Điều chỉnh rule keywords và trọng số định kỳ  |
| Telemetry sai lệch       | Bổ sung chống spam theo session và rate limit |

### Phụ thuộc

- Cần hoàn thành Phase 3 để có dữ liệu publish thực tế.

## Phase 5 - Hardening và launch

### Mục tiêu

Ổn định chất lượng trước khi phát hành production.

### Tasks

- [x] Khởi tạo nền tảng quality gate cho Phase 5: workflow CI ban đầu, script quality/security và smoke test cục bộ.
- [x] Hoàn thiện baseline CI/CD và security scan mức `high`.
- [x] Thiết lập coverage gate cho critical path backend (`ai-pipeline`, `health`) và xuất artifact coverage trên CI.
- [ ] Đạt coverage mục tiêu đầy đủ theo [11-testing-strategy.md](./11-testing-strategy.md).
- [x] Cấu hình monitoring, alerting, backup.
- [ ] Chạy rehearsal rollback trên staging.

### Tiến độ khởi động Phase 5 (2026-04-08)

- [x] Tạo workflow [ci-phase5.yml](../.github/workflows/ci-phase5.yml) với ba quality gate: `quality`, `security`, `e2e_public`.
- [x] Bổ sung script workspace để chạy gate thống nhất: `lint`, `typecheck`, `quality:phase5`, `security:audit`, `ci:phase5`.
- [x] Bổ sung smoke script [smoke_test_phase5_quality_gate.ps1](../smoke_test_phase5_quality_gate.ps1) để kiểm tra local trước khi merge.
- [x] Ổn định luồng E2E public smoke trên local (`E2E-PUB-001`, `E2E-PUB-002`, `E2E-PUB-003`, `E2E-PUB-004`) để tránh fail ngẫu nhiên do môi trường dev.
- [x] Bổ sung baseline test cho API: `test:unit` và `test:integration`, đồng thời gắn vào CI và smoke gate Phase 5.
- [x] Bổ sung gate `coverage_critical` trong [ci-phase5.yml](../.github/workflows/ci-phase5.yml) và artifact `phase5-critical-coverage`.
- [x] Khóa security gate mức `high`: nâng cấp `next`, `@playwright/test`, `@nestjs/*` và loại phụ thuộc dễ phát sinh cảnh báo `lodash` từ nhánh API.
- [x] Bổ sung script vận hành Phase 5: backup PostgreSQL và rollback rehearsal tại `infra/docker`.
- [x] Bổ sung workflow deploy [deploy-phase5.yml](../.github/workflows/deploy-phase5.yml) cho staging/production với manual approval qua GitHub Environment.
- [x] Bổ sung monitoring profile trong [docker-compose.yml](../docker-compose.yml) gồm `prometheus`, `alertmanager`, `grafana`, `uptime-kuma` và exporter PostgreSQL/Redis.
- [x] Chạy rollback rehearsal local thành công cả chế độ dry-run và restore drill (`phase5_rollback_rehearsal_report.json`, ngày 2026-04-10).
- [x] Kiểm tra readiness của stack monitoring: Prometheus, Alertmanager, Grafana đều trả `200` sau khi khởi động profile `monitoring`.
- [ ] Tự động hóa rehearsal rollback trên staging trong pipeline deploy.

### Definition of Done

- Tất cả quality gates pass trên pipeline.
- Rollback thử nghiệm thành công.
- On-call checklist và runbook đầy đủ.

### Rủi ro và giảm thiểu

| Rủi ro                               | Giảm thiểu                                |
| ------------------------------------ | ----------------------------------------- |
| Phát sinh lỗi production sau release | Canary và rollback trong 10 phút          |
| Thiếu quan sát hệ thống              | Bắt buộc dashboard và alert trước go-live |

### Phụ thuộc

- Cần hoàn thành Phase 4.

## Ma trận phụ thuộc giữa các phase

| Từ phase | Đến phase | Phụ thuộc                                         |
| -------- | --------- | ------------------------------------------------- |
| Phase 1  | Phase 2   | Dữ liệu và auth nền tảng                          |
| Phase 2  | Phase 3   | Nguồn bài viết và workflow đã ổn định             |
| Phase 3  | Phase 4   | Có dữ liệu publish để AI xử lý                    |
| Phase 4  | Phase 5   | Cần pipeline AI trước khi hardening toàn hệ thống |

## Chiến lược rollback theo phase

- Nếu lỗi ở Phase 2-4: quay về release tag ổn định gần nhất, khóa tác vụ write nếu cần.
- Nếu lỗi schema: dùng migration rollback theo script đã chuẩn hóa.
- Nếu lỗi AI pipeline: tắt worker AI, giữ luồng đọc và CMS hoạt động với degrade mode.
- Sau rollback bắt buộc lập biên bản sự cố và cập nhật [15-changelog.md](./15-changelog.md).

## ✅ Checklist nghiệm thu

- [ ] Có phase rõ mục tiêu, task, DoD, rủi ro và phụ thuộc.
- [ ] Có ma trận phụ thuộc giữa các phase.
- [ ] Có lệnh hoặc checklist vận hành theo từng phase.
- [ ] Có chiến lược rollback thực thi được.
- [ ] Gantt timeline phản ánh thứ tự phụ thuộc thực tế.

## 🔗 Tham chiếu

- [01-project-overview.md](./01-project-overview.md)
- [04-backend-plan.md](./04-backend-plan.md)
- [05-frontend-plan.md](./05-frontend-plan.md)
- [11-testing-strategy.md](./11-testing-strategy.md)
- [12-devops-deployment.md](./12-devops-deployment.md)
- [15-changelog.md](./15-changelog.md)

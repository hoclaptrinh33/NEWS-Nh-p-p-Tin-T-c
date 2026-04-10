# 02 - Kiến trúc hệ thống

## 🎯 Mục tiêu

Tài liệu này mô tả kiến trúc tổng thể của hệ thống Nhịp Đập Tin Tức theo C4 Model, làm rõ ranh giới module, luồng dữ liệu chính, quyết định kiến trúc và trade-off.

**Loại Diátaxis chính:** Explanation

**Đối tượng đọc:** Tech Lead, Backend Developer, Frontend Developer, DevOps, QA

## Mô hình kiến trúc tổng quan

Hệ thống được thiết kế theo hướng modular monolith ở backend (NestJS), kết hợp frontend SSR bằng Next.js, tận dụng Redis cho luồng đọc cache-first và BullMQ cho pipeline AI chạy ngầm.

Các đặc tính kiến trúc cốt lõi:

- Tách rõ luồng độc giả (đọc nhanh, độ trễ thấp) và luồng biên tập (kiểm soát quy trình, phân quyền chặt).
- Cache-first cho dữ liệu đọc nhiều, fallback PostgreSQL khi cache miss.
- AI xử lý bất đồng bộ bằng hàng đợi, không chặn request từ người dùng cuối.
- Mọi credentials quản lý qua biến môi trường, không hardcode trong mã nguồn.

## C4 Level 1 - System Context

```mermaid
graph TB
    Reader["Độc giả"]
    Editor["Biên tập viên và tác giả"]
    Admin["Quản trị viên hệ thống"]

    NewsCMS["Hệ thống Nhịp Đập Tin Tức\nCổng tin tức + CMS + AI pipeline"]

    WeatherAPI["API thời tiết bên thứ ba"]
    FinanceAPI["API tài chính và chứng khoán"]
    CryptoAPI["API tỷ giá crypto"]
    EmailService["Dịch vụ email giao dịch"]

    Reader -->|"Đọc tin, tìm kiếm"| NewsCMS
    Editor -->|"Soạn, duyệt, xuất bản"| NewsCMS
    Admin -->|"Quản trị người dùng và vận hành"| NewsCMS

    NewsCMS -->|"Đồng bộ widget định kỳ"| WeatherAPI
    NewsCMS -->|"Đồng bộ widget định kỳ"| FinanceAPI
    NewsCMS -->|"Đồng bộ widget định kỳ"| CryptoAPI
    NewsCMS -->|"Gửi thông báo hệ thống"| EmailService
```

## C4 Level 2 - Container Diagram

```mermaid
graph TB
    subgraph Client["Client Layer"]
        Browser["Next.js App\nSSR cho độc giả"]
        AdminUI["Admin UI\nMàn hình quản trị"]
    end

    subgraph App["Application Layer"]
        API["NestJS API\nModular monolith"]
        Worker["BullMQ Worker\nScoring và summarization"]
        Scheduler["Cron Scheduler\nLập lịch ingest và AI"]
    end

    subgraph Data["Data Layer"]
        Redis["Redis\nCache + queue backend"]
        Postgres["PostgreSQL\nNguồn dữ liệu chuẩn"]
        Ollama["Ollama GGUF (Gemma 4 E4B)\nLLM cục bộ"]
    end

    subgraph External["External APIs"]
        ThirdParty["Weather Finance Crypto APIs"]
    end

    Browser -->|"HTTPS"| API
    AdminUI -->|"HTTPS"| API
    API -->|"Cache-first đọc dữ liệu"| Redis
    API -->|"Query fallback và ghi chuẩn"| Postgres
    API -->|"Đẩy job"| Redis
    Scheduler -->|"Đẩy job"| Redis
    Worker -->|"Nhận job"| Redis
    Worker -->|"Đọc bài và ghi kết quả"| Postgres
    Worker -->|"Lưu tóm tắt nóng"| Redis
    Worker -->|"Sinh điểm và tóm tắt"| Ollama
    API -->|"Đồng bộ dữ liệu widget"| ThirdParty
```

## Ranh giới module và bounded contexts

| Bounded context    | Module chính                            | Trách nhiệm                             |
| ------------------ | --------------------------------------- | --------------------------------------- |
| Content Delivery   | Homepage, Article, Search, Widgets      | Trả dữ liệu cho độc giả với SLA thấp    |
| Editorial Workflow | Draft, Review, Publish, Media           | Điều phối vòng đời bài viết trong CMS   |
| Authorization      | Auth, Roles, Policies, Sessions         | Xác thực và phân quyền theo RBAC        |
| AI Insights        | Scoring, Summarization, Highlight cache | Chọn và tóm tắt tin quan trọng chạy nền |
| Platform Ops       | Audit logs, Health check, Metrics       | Quan sát hệ thống, rollback, cảnh báo   |

## Dataflow tổng thể

### Mục tiêu dataflow

- Bảo đảm luồng đọc tin của độc giả luôn ưu tiên tốc độ thông qua cache-first.
- Tách biệt luồng ghi biên tập khỏi luồng đọc public để giảm ảnh hưởng chéo.
- Bảo đảm pipeline AI chạy ngầm, không chặn request frontend.

### Mermaid: Dataflow end-to-end

```mermaid
flowchart LR
    Reader["Độc giả"] --> Web["Next.js SSR"]
    Editor["Tác giả và biên tập viên"] --> CMS["CMS UI"]

    Web --> API["NestJS API"]
    CMS --> API

    API --> Cache{"Redis cache hit?"}
    Cache -->|"Có"| Web
    Cache -->|"Không"| DB["PostgreSQL"]
    DB --> API
    API --> Redis["Redis"]
    Redis --> Web

    API --> Queue["BullMQ"]
    Queue --> Worker["AI Worker"]
    Worker --> Ollama["Ollama GGUF (Gemma 4 E4B)"]
    Worker --> DB
    Worker --> Redis

    API --> ThirdParty["API thời tiết tài chính crypto"]
    ThirdParty --> API
    API --> Redis
```

### Mô tả dataflow theo tác vụ

| Luồng                | Nguồn phát                  | Đích chính                   | Kiểu xử lý            | SLA mục tiêu          |
| -------------------- | --------------------------- | ---------------------------- | --------------------- | --------------------- |
| Đọc trang chủ        | Độc giả                     | Redis -> PostgreSQL fallback | Đồng bộ               | p95 <= 400ms          |
| Đọc bài chi tiết     | Độc giả                     | Redis -> PostgreSQL fallback | Đồng bộ               | p95 <= 450ms          |
| Biên tập và xuất bản | CMS user                    | PostgreSQL + sự kiện domain  | Đồng bộ + sự kiện     | Xử lý tức thời UI     |
| Chấm điểm highlight  | Sự kiện `article.published` | BullMQ + Worker              | Bất đồng bộ           | Hoàn tất <= 2 phút    |
| Tóm tắt AI           | Job điểm đủ ngưỡng          | Ollama + Redis + PostgreSQL  | Bất đồng bộ           | Hoàn tất <= 5 phút    |
| Đồng bộ widget       | Scheduler                   | API bên thứ ba + Redis       | Bất đồng bộ theo lịch | Cập nhật mỗi 1-5 phút |

### Đối tượng dữ liệu đi qua các chặng

| Chặng dataflow                        | Payload chính                                                       | Nguồn dữ liệu chuẩn | TTL hoặc vòng đời |
| ------------------------------------- | ------------------------------------------------------------------- | ------------------- | ----------------- |
| Web -> API (`/public/home`)           | `locale`, `limitPerBlock`, `requestId`                              | Request runtime     | 1 request         |
| API -> Redis (home blocks)            | `blocks[]`, `highlights[]`, `widgets{}`                             | Redis cache         | 120 giây          |
| API -> PostgreSQL (cache miss)        | `articles`, `categories`, `summaries`, `widget_snapshots`           | PostgreSQL          | N/A               |
| API -> Queue (publish event)          | `articleId`, `publishedAt`, `editorId`, `traceId`                   | Queue message       | Job timeout       |
| Worker -> Ollama                      | `title`, `excerpt`, `metadata`, `promptVersion`, `model=gemma4:e4b` | Job payload         | 60-180 giây/job   |
| Worker -> Redis (highlight hot cache) | `topHighlights[]`, `scoreBreakdown`                                 | Redis cache         | 180 giây          |

### Quy ước dataflow bắt buộc

- Mọi request đồng bộ phải có `requestId` để truy vết xuyên suốt API, queue và worker log.
- Mọi job bất đồng bộ phải có `idempotencyKey` để tránh xử lý trùng khi retry.
- Dữ liệu trả về cho frontend chỉ lấy từ API nội bộ; frontend không gọi trực tiếp API bên thứ ba.
- PostgreSQL là nguồn dữ liệu chuẩn (source of truth), Redis chỉ là lớp tăng tốc.

## Luồng dữ liệu chính (chi tiết vận hành)

### Luồng A - Đọc trang chủ cache-first

1. Độc giả truy cập trang chủ, Next.js SSR gọi `GET /v1/public/home`.
2. API kiểm tra tham số đầu vào, gắn `trace_id` và chuẩn hóa locale.
3. API tra key `home:blocks:{locale}:v{home_layout_version}` trên Redis.
4. Nếu cache hit, API trả payload ngay cho SSR.
5. Nếu cache miss, API đọc PostgreSQL theo danh mục ưu tiên và thời điểm publish.
6. API gom dữ liệu highlights và widget snapshots mới nhất.
7. API chuẩn hóa response envelope và ghi lại Redis với TTL.
8. SSR render HTML phía server, gửi về trình duyệt.
9. Client hydrate và dùng SWR để revalidate nền nếu cần.
10. Hệ thống ghi metric `cache_hit_ratio`, `home_ttfb_ms`, `db_fallback_count`.

### Mermaid: Sequence luồng A (đọc trang chủ)

```mermaid
sequenceDiagram
    actor Reader as Độc giả
    participant Web as Next.js SSR
    participant API as NestJS API
    participant Redis as Redis
    participant DB as PostgreSQL

    Reader->>Web: GET /
    Web->>API: GET /v1/public/home
    API->>Redis: GET home:blocks:vi-VN:v{home_layout_version}

    alt Cache hit
        Redis-->>API: blocks + highlights + widgets
        API-->>Web: 200 response
    else Cache miss
        Redis-->>API: null
        API->>DB: SELECT dữ liệu trang chủ
        DB-->>API: articles + categories + summaries
        API->>Redis: SETEX home:blocks:vi-VN:v{home_layout_version}
        API-->>Web: 200 response
    end

    Web-->>Reader: HTML SSR + hydrate script
```

### Luồng B - Publish và pipeline AI highlight

1. Biên tập viên publish bài qua `POST /v1/cms/articles/{id}/publish`.
2. API xác nhận quyền `articles.publish` và trạng thái workflow hợp lệ.
3. API cập nhật bài viết thành `PUBLISHED` trong PostgreSQL.
4. API phát sự kiện `article.published` kèm metadata cần thiết.
5. Queue nhận job `ai.score.article` với `idempotencyKey`.
6. Worker đọc metadata bài và tính `rule_score`.
7. Worker gọi Ollama để lấy `ai_score` theo prompt version hiện hành.
8. Worker tính `final_score = 0.7 * rule_score + 0.3 * ai_score`.
9. Nếu không đạt ngưỡng, lưu kết quả và kết thúc luồng.
10. Nếu đạt ngưỡng, worker đẩy job `ai.summarize.article`.
11. Worker tóm tắt 3-4 câu, lưu PostgreSQL và cập nhật key `home:highlights:{date}`.
12. API public đọc highlights mới ở lần request tiếp theo mà không chờ AI đồng bộ.

### Mermaid: Sequence luồng B (publish -> scoring -> summary)

```mermaid
sequenceDiagram
    actor Editor as Biên tập viên
    participant API as NestJS API
    participant DB as PostgreSQL
    participant Queue as BullMQ
    participant Worker as AI Worker
    participant LLM as Ollama
    participant Redis as Redis

    Editor->>API: POST /v1/cms/articles/{id}/publish
    API->>DB: UPDATE article status = PUBLISHED
    API->>Queue: enqueue ai.score.article
    Queue->>Worker: deliver scoring job
    Worker->>DB: load article metadata
    Worker->>LLM: infer ai_score
    Worker->>DB: save rule_score, ai_score, final_score

    alt final_score >= threshold
        Worker->>Queue: enqueue ai.summarize.article
        Queue->>Worker: deliver summary job
        Worker->>LLM: generate 3-4 câu tóm tắt
        Worker->>DB: save highlight_summary
        Worker->>Redis: upsert home:highlights:{date}
    else final_score < threshold
        Worker->>DB: mark as non-highlight
    end
```

### Luồng C - Đồng bộ widget bên thứ ba

1. Scheduler kích hoạt theo chu kỳ 1-5 phút.
2. Service gọi API thời tiết, tài chính, chứng khoán, crypto với timeout ngắn.
3. Kết quả hợp lệ được chuẩn hóa schema chung và lưu `widget_snapshots`.
4. Redis cập nhật key `widget:{type}:latest` để frontend lấy nhanh.
5. Nếu API bên thứ ba lỗi, hệ thống giữ snapshot gần nhất còn hạn và gắn cờ stale.

## Sự kiện, queue payload và idempotency

| Event hoặc job          | Payload tối thiểu                                 | Idempotency key                      | Retry policy                              |
| ----------------------- | ------------------------------------------------- | ------------------------------------ | ----------------------------------------- |
| `article.published`     | `articleId`, `publishedAt`, `editorId`, `traceId` | `article:{id}:published:{timestamp}` | Không retry ở event bus, retry ở consumer |
| `ai.score.article`      | `articleId`, `traceId`, `promptVersion`           | `score:{articleId}:{publishedAt}`    | 5 lần, exponential backoff                |
| `ai.summarize.article`  | `articleId`, `scoreId`, `modelName`               | `summary:{scoreId}:{modelName}`      | 3 lần                                     |
| `widgets.sync.snapshot` | `widgetType`, `provider`, `traceId`               | `widget:{type}:{minuteBucket}`       | 3 lần                                     |

## Nhất quán dữ liệu và invalidation theo miền dữ liệu

| Miền dữ liệu    | Source of truth                | Cache key                                     | Trigger invalidation                                                                 | Staleness cho phép |
| --------------- | ------------------------------ | --------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------ |
| Homepage blocks | PostgreSQL                     | `home:blocks:{locale}:v{home_layout_version}` | Cơ chế invalidation: tự sinh version mới và thả trôi version cũ thay vì xóa thủ công | <= 120 giây        |
| Article detail  | PostgreSQL                     | `article:detail:{slug}`                       | Update, unpublish, delete                                                            | <= 300 giây        |
| Highlights      | PostgreSQL + AI output         | `home:highlights:{date}`                      | Summary job hoàn tất                                                                 | <= 180 giây        |
| Category tree   | PostgreSQL                     | `category:tree:v{category_tree_version}`      | Thay đổi danh mục                                                                    | <= 900 giây        |
| Widgets         | Third-party snapshot chuẩn hóa | `widget:{type}:latest`                        | Scheduler sync mỗi chu kỳ                                                            | <= 300 giây        |

## Fallback và degrade mode theo sự cố

| Tình huống sự cố     | Hành vi hệ thống                                                | Tác động người dùng                         |
| -------------------- | --------------------------------------------------------------- | ------------------------------------------- |
| Redis không sẵn sàng | Đọc trực tiếp PostgreSQL cho route public cốt lõi               | Trang vẫn hoạt động, độ trễ tăng            |
| PostgreSQL quá tải   | Giới hạn truy vấn nặng, giảm dữ liệu block phụ                  | Vẫn đọc được tin chính                      |
| Queue backlog cao    | Ưu tiên job scoring trước summary                               | Highlights cập nhật chậm hơn                |
| Ollama timeout       | Dùng rule_score làm quyết định tạm thời, đánh dấu cần reprocess | Không chặn publish, có thể thiếu tóm tắt AI |
| API bên thứ ba lỗi   | Trả snapshot widget gần nhất còn hạn                            | Widget có thể cũ vài phút                   |

## Quan sát và cảnh báo dataflow

| Metric                             | Ngưỡng cảnh báo      | Mục đích giám sát                           |
| ---------------------------------- | -------------------- | ------------------------------------------- |
| `cache_hit_ratio_home`             | < 0.80 trong 10 phút | Phát hiện cache hoạt động kém               |
| `home_ttfb_p95_ms`                 | > 400ms              | Theo dõi trải nghiệm đọc trang chủ          |
| `ai_score_job_lag_sec`             | > 120 giây           | Phát hiện nghẽn queue scoring               |
| `ai_summary_success_rate`          | < 95%                | Phát hiện lỗi mô hình hoặc prompt           |
| `widget_sync_failure_rate`         | > 5% trong 15 phút   | Theo dõi chất lượng nguồn dữ liệu ngoài     |
| `publish_to_highlight_latency_sec` | > 300 giây           | Theo dõi thời gian từ publish đến highlight |

## Architecture Decision Records

### ADR-001: Chọn NestJS modular monolith thay vì microservices giai đoạn đầu

**Bối cảnh:** Cần giao hàng nhanh nhưng vẫn giữ ranh giới module rõ.

**Lựa chọn đã xét:**

1. Microservices đầy đủ.
2. Modular monolith.

**Quyết định:** Chọn modular monolith trên NestJS.

**Hệ quả:** Giảm độ phức tạp vận hành ban đầu, vẫn sẵn đường tách service khi tải tăng.

### ADR-002: Áp dụng cache-first với Redis cho luồng đọc độc giả

**Bối cảnh:** Trang báo có lưu lượng đọc cao và nhạy cảm độ trễ.

**Lựa chọn đã xét:**

1. Query trực tiếp PostgreSQL cho mọi request.
2. Cache-first với Redis, fallback PostgreSQL.

**Quyết định:** Chọn cache-first.

**Hệ quả:** Tăng hiệu năng đọc đáng kể; cần cơ chế invalidation nhất quán.

### ADR-003: AI chỉ chạy bất đồng bộ qua BullMQ

**Bối cảnh:** Tóm tắt bằng LLM có thể tốn tài nguyên và tăng latency nếu chạy đồng bộ.

**Lựa chọn đã xét:**

1. Gọi AI trực tiếp trong request.
2. Chạy nền qua queue worker.

**Quyết định:** Chọn queue worker.

**Hệ quả:** Trải nghiệm độc giả không bị chậm; cần theo dõi queue lag và retry.

### ADR-004: Dùng Hybrid Scoring làm cơ chế bắt buộc

**Bối cảnh:** AI đơn lẻ dễ nhiễu bởi clickbait, rule đơn lẻ thiếu ngữ cảnh.

**Lựa chọn đã xét:**

1. 100% rule-based.
2. 100% AI-based.
3. Kết hợp có trọng số.

**Quyết định:** Chọn Rule-based 70% + AI-based 30%.

**Hệ quả:** Cân bằng tính ổn định và linh hoạt ngữ cảnh; cần hiệu chỉnh trọng số định kỳ.

## Trade-off chính

| Quyết định                         | Lợi ích                                    | Đánh đổi                                |
| ---------------------------------- | ------------------------------------------ | --------------------------------------- |
| SSR cho trang độc giả              | SEO tốt, tải lần đầu nhanh                 | Tăng yêu cầu caching và tối ưu render   |
| Redis làm cache và queue backend   | Tối giản stack trung gian                  | Redis trở thành điểm trọng yếu cần HA   |
| Ollama chạy cục bộ với Gemma 4 E4B | Chủ động dữ liệu, giảm phụ thuộc cloud LLM | Cần kiểm soát tài nguyên CPU RAM GPU    |
| Monorepo                           | Chia sẻ type và quy ước dễ                 | CI cần tối ưu cache để tránh build chậm |

## Error handling và resilience

- API chuẩn hóa lỗi theo mã `error_code` và `trace_id` để truy vết.
- Widget bên thứ ba có timeout, retry có giới hạn, fallback dữ liệu cache gần nhất.
- Job AI có retry policy và dead-letter queue cho lỗi không thể khôi phục.
- Redis outage: API chuyển sang degraded mode, đọc trực tiếp PostgreSQL cho tuyến đường quan trọng.
- PostgreSQL overload: áp dụng limit, pagination, index tuning và read pattern tối ưu.

## Mô hình triển khai

- Runtime chính đóng gói bằng Docker Compose gồm `web`, `api`, `worker`, `postgres`, `redis`, `ollama`.
- Môi trường production ưu tiên nguyên tắc least-privilege, không dùng container `--privileged`.
- Cổng mở ra ngoài giới hạn theo nhu cầu vận hành thực tế.

## ✅ Checklist nghiệm thu

- [ ] Có đủ C4 Level 1 và C4 Level 2.
- [ ] Có mô tả dataflow tổng thể kèm sơ đồ và SLA theo luồng chính.
- [ ] Nêu rõ ranh giới module và bounded context.
- [ ] Có tối thiểu 3 ADR với bối cảnh và hệ quả.
- [ ] Hybrid Scoring 70/30 được thể hiện nhất quán.
- [ ] Luồng cache-first và AI background được mô tả rõ.

## 🔗 Tham chiếu

- [01-project-overview.md](./01-project-overview.md)
- [03-database-schema.md](./03-database-schema.md)
- [04-backend-plan.md](./04-backend-plan.md)
- [05-frontend-plan.md](./05-frontend-plan.md)
- [12-devops-deployment.md](./12-devops-deployment.md)

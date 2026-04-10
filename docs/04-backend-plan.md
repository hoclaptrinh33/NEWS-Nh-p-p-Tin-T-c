# 04 - Kế hoạch backend

## 🎯 Mục tiêu

Tài liệu này mô tả kế hoạch triển khai backend NestJS cho hệ thống Nhịp Đập Tin Tức, bao gồm module nghiệp vụ, luồng xác thực, chiến lược cache-first, xử lý lỗi và pipeline jobs.

**Loại Diátaxis chính:** Explanation

**Loại Diátaxis phụ:** Reference

**Đối tượng đọc:** Backend Developer, QA, Tech Lead, DevOps

## Kiến trúc module backend

| Module        | Trách nhiệm                                | Thành phần chính                              |
| ------------- | ------------------------------------------ | --------------------------------------------- |
| `auth`        | Đăng nhập, refresh token, guard            | `AuthController`, `JwtStrategy`, `RolesGuard` |
| `users`       | Hồ sơ người dùng nội bộ                    | `UsersController`, `UsersService`             |
| `roles`       | RBAC roles và permissions                  | `RolesController`, `PoliciesService`          |
| `articles`    | CRUD bài viết và workflow                  | `ArticlesController`, `ArticlesService`       |
| `editorial`   | Chuyển trạng thái duyệt và xuất bản        | `EditorialController`, `WorkflowService`      |
| `media`       | Upload và quản lý media assets             | `MediaController`, `MediaService`             |
| `public-feed` | API cho trang độc giả SSR                  | `PublicFeedController`, `HomepageService`     |
| `widgets`     | Đồng bộ dữ liệu thời tiết/tài chính/crypto | `WidgetsScheduler`, `WidgetsService`          |
| `ai-pipeline` | Chấm điểm và tóm tắt tin quan trọng        | `ScoringProcessor`, `SummaryProcessor`        |
| `telemetry`   | Thu thập impression/click để đo CTR        | `TelemetryController`, `TelemetryService`     |
| `audit`       | Ghi nhận thao tác nhạy cảm                 | `AuditService`, `AuditInterceptor`            |

## Danh sách domain models

| Model              | Mô tả                                    |
| ------------------ | ---------------------------------------- |
| `User`             | Tài khoản hệ thống, trạng thái và quyền  |
| `Role`             | Vai trò nghiệp vụ: writer, editor, admin |
| `Permission`       | Hành động trên tài nguyên cụ thể         |
| `Article`          | Thực thể bài viết chính                  |
| `ArticleRevision`  | Phiên bản chỉnh sửa bài viết             |
| `Category`         | Danh mục cây đa cấp                      |
| `Tag`              | Thẻ định vị liên chuyên mục              |
| `MediaAsset`       | Tệp media phục vụ bài viết               |
| `HighlightScore`   | Điểm Rule/AI và điểm tổng                |
| `HighlightSummary` | Bản tóm tắt ngắn 3-4 câu                 |
| `TelemetryEvent`   | Sự kiện impression/click phục vụ CTR     |
| `WidgetSnapshot`   | Dữ liệu API bên thứ ba đã chuẩn hóa      |
| `AuditLog`         | Nhật ký hoạt động quan trọng             |

## Routes và controllers trọng yếu

| Nhóm         | Method  | Path                            | Auth    |
| ------------ | ------- | ------------------------------- | ------- |
| Public Feed  | `GET`   | `/v1/public/home`               | No      |
| Public Feed  | `GET`   | `/v1/public/articles`           | No      |
| Public Feed  | `GET`   | `/v1/public/articles/{slug}`    | No      |
| Public Feed  | `GET`   | `/v1/public/highlights`         | No      |
| Public Feed  | `GET`   | `/v1/public/widgets`            | No      |
| Auth         | `GET`   | `/v1/auth/csrf`                 | No      |
| Auth         | `POST`  | `/v1/auth/login`                | No      |
| Auth         | `POST`  | `/v1/auth/refresh`              | No      |
| Auth         | `POST`  | `/v1/auth/logout`               | Yes     |
| Auth         | `POST`  | `/v1/auth/forgot-password`      | No      |
| Auth         | `POST`  | `/v1/auth/reset-password`       | No      |
| Telemetry    | `POST`  | `/v1/telemetry/impression`      | No      |
| Telemetry    | `POST`  | `/v1/telemetry/click`           | No      |
| CMS Articles | `GET`   | `/v1/cms/articles`              | Writer+ |
| CMS Articles | `GET`   | `/v1/cms/articles/{id}`         | Writer+ |
| CMS Articles | `POST`  | `/v1/cms/articles`              | Writer+ |
| CMS Articles | `PATCH` | `/v1/cms/articles/{id}`         | Writer+ |
| CMS Articles | `DELETE` | `/v1/cms/articles/{id}`        | Admin+  |
| CMS Workflow | `POST`  | `/v1/cms/articles/{id}/submit`  | Writer  |
| CMS Workflow | `POST`  | `/v1/cms/articles/{id}/approve` | Editor+ |
| CMS Workflow | `POST`  | `/v1/cms/articles/{id}/publish` | Editor+ |
| CMS Workflow | `POST`  | `/v1/cms/articles/{id}/unpublish` | Editor+ |
| CMS Categories | `GET`   | `/v1/cms/categories`           | Writer+ |
| CMS Categories | `POST`  | `/v1/cms/categories`           | Editor+ |
| CMS Categories | `PATCH` | `/v1/cms/categories/{id}`      | Editor+ |
| CMS Categories | `DELETE` | `/v1/cms/categories/{id}`     | Editor+ |
| CMS Tags     | `GET`   | `/v1/cms/tags`                  | Writer+ |
| CMS Tags     | `POST`  | `/v1/cms/tags`                  | Writer+ |
| CMS Tags     | `PATCH` | `/v1/cms/tags/{id}`             | Writer+ |
| CMS Tags     | `DELETE` | `/v1/cms/tags/{id}`            | Writer+ |
| CMS Media    | `GET`   | `/v1/cms/media`                 | Writer+ |
| CMS Media    | `POST`  | `/v1/cms/media`                 | Writer+ |
| CMS Media    | `DELETE` | `/v1/cms/media/{id}`           | Editor+ |
| CMS Users    | `GET`   | `/v1/cms/users`                 | Admin+  |
| CMS Users    | `PATCH` | `/v1/cms/users/{id}/roles`      | Admin+  |

Chi tiết payload xem tại [10-api-reference.md](./10-api-reference.md).

## Middleware, guards và interceptors

| Thành phần                | Loại        | Mục đích                               |
| ------------------------- | ----------- | -------------------------------------- |
| `RequestIdMiddleware`     | Middleware  | Gắn `trace_id` cho mọi request         |
| `AuthGuard`               | Guard       | Xác thực JWT qua HttpOnly cookie       |
| `RolesGuard`              | Guard       | Kiểm tra role theo policy              |
| `CsrfGuard`               | Guard       | Bảo vệ endpoint nhạy cảm trong CMS     |
| `ValidationPipe`          | Pipe        | Validate DTO theo class-validator      |
| `AuditInterceptor`        | Interceptor | Ghi audit log cho thao tác quan trọng  |
| `CacheControlInterceptor` | Interceptor | Điều phối cache headers cho API public |

## Validation layer

| Resource              | Trường quan trọng | Rule validate                                   |
| --------------------- | ----------------- | ----------------------------------------------- |
| `CreateArticleDto`    | `title`           | Bắt buộc, 15-300 ký tự                          |
| `CreateArticleDto`    | `body`            | Bắt buộc, tối thiểu 200 ký tự sau sanitize      |
| `CreateArticleDto`    | `categoryIds`     | Mảng không rỗng, tối đa 5 danh mục              |
| `PublishArticleDto`   | `publishAt`       | Không nhỏ hơn thời điểm hiện tại nếu hẹn giờ    |
| `WidgetSyncConfigDto` | `source`          | Bắt buộc, nằm trong danh sách provider cho phép |
| `LoginDto`            | `email`           | Đúng định dạng email                            |

## Caching strategy (cache-first)

### Cache driver

- Redis cluster mode đơn giản cho MVP, có thể nâng cấp Sentinel/Cluster ở production.

### Cache key pattern

| Dữ liệu         | Key pattern                                   | TTL      |
| --------------- | --------------------------------------------- | -------- |
| Block trang chủ | `home:blocks:{locale}:v{home_layout_version}` | 120 giây |
| Bài chi tiết    | `article:detail:{slug}`                       | 300 giây |
| Highlights      | `home:highlights:{date}`                      | 180 giây |
| Widgets         | `widget:{type}:latest`                        | 60 giây  |
| Category tree   | `category:tree:v{category_tree_version}`      | 900 giây |

### Quy ước version key

- `home_layout_version`: tăng khi thay đổi layout block, thuật toán gom block hoặc contract homepage.
- `category_tree_version`: tăng khi thêm, sửa, xóa hoặc đổi thứ tự cây danh mục.
- Không xóa thủ công toàn bộ key cũ; tăng version để rollout an toàn và giảm race condition.

### Invalidation rules

- Khi bài viết publish hoặc update: xóa key bài chi tiết, cập nhật `home:highlights:{date}`, tăng `home_layout_version` nếu block thay đổi.
- Khi thay đổi danh mục: tăng `category_tree_version`, cho key version cũ tự hết hạn theo TTL.
- Khi job AI cập nhật highlight: ghi đè key `home:highlights:{date}` theo chiến lược upsert.

## Error handling và response format

Chuẩn lỗi thống nhất toàn API:

```json
{
  "success": false,
  "error": {
    "code": "ARTICLE_NOT_FOUND",
    "message": "Không tìm thấy bài viết",
    "details": null
  },
  "trace_id": "d8f4f0d2-6c89-45f3-b0d6-87b1f45c2f7a"
}
```

Nguyên tắc:

- Không trả stack trace ra client.
- Mapping exception sang mã lỗi nghiệp vụ nhất quán.
- Mọi lỗi mức `warn` trở lên phải có `trace_id` và log context.

## AuthN và AuthZ flow

1. Người dùng CMS gọi `GET /v1/auth/csrf` để lấy CSRF token.
2. Người dùng đăng nhập bằng email/password qua `POST /v1/auth/login`.
3. Hệ thống phát access token ngắn hạn và refresh token dài hơn trong HttpOnly cookie.
4. `AuthGuard` xác thực danh tính, `RolesGuard` đối chiếu action-resource với policy RBAC.
5. Với luồng quên mật khẩu, hệ thống xử lý qua `POST /v1/auth/forgot-password` và `POST /v1/auth/reset-password`.
6. Mọi hành động nhạy cảm ghi vào `audit_logs`.

Chi tiết ma trận phân quyền xem tại [08-authorization-plan.md](./08-authorization-plan.md).

## Event và listener pattern

| Event                | Nguồn phát       | Listener chính             | Kết quả                                         |
| -------------------- | ---------------- | -------------------------- | ----------------------------------------------- |
| `article.published`  | Editorial module | Highlight scoring listener | Tạo job chấm điểm                               |
| `highlight.scored`   | AI pipeline      | Summarization listener     | Tạo job tóm tắt nếu đạt ngưỡng                  |
| `summary.generated`  | AI pipeline      | Homepage cache listener    | Cập nhật cache highlights                       |
| `telemetry.received` | Telemetry module | Metrics aggregation worker | Tổng hợp impression/click theo cửa sổ thời gian |
| `media.uploaded`     | Media module     | Audit listener             | Ghi nhật ký upload                              |

## Queue jobs

| Job name                 | Mô tả                                         | Retry                      | Timeout  |
| ------------------------ | --------------------------------------------- | -------------------------- | -------- |
| `widgets.sync.snapshot`  | Đồng bộ dữ liệu widget từ API thứ ba          | 3 lần, exponential backoff | 30 giây  |
| `ai.score.article`       | Tính điểm hybrid cho bài mới publish          | 5 lần                      | 60 giây  |
| `ai.summarize.article`   | Tạo tóm tắt 3-4 câu bằng Ollama (Gemma 4 E4B) | 3 lần                      | 180 giây |
| `cache.refresh.homepage` | Cập nhật key trang chủ sau publish            | 5 lần                      | 15 giây  |
| `audit.compact.logs`     | Nén và lưu trữ log cũ định kỳ                 | 2 lần                      | 300 giây |

## Mermaid: Sequence luồng publish và highlight

```mermaid
sequenceDiagram
    actor Editor as Biên tập viên
    participant CMS as CMS UI
    participant API as NestJS API
    participant DB as PostgreSQL
    participant Queue as BullMQ
    participant Worker as AI Worker
    participant Cache as Redis
    participant LLM as Ollama (Gemma 4 E4B)

    Editor->>CMS: Nhấn Publish
    CMS->>API: POST /v1/cms/articles/{id}/publish
    API->>DB: Cập nhật trạng thái PUBLISHED
    API->>Queue: Enqueue ai.score.article
    API-->>CMS: 202 Accepted

    Queue->>Worker: Nhận job scoring
    Worker->>DB: Đọc metadata bài viết
    Worker->>LLM: Tính điểm ngữ cảnh AI
    Worker->>DB: Lưu rule_score, ai_score, final_score

    alt final_score >= threshold
        Worker->>Queue: Enqueue ai.summarize.article
        Queue->>Worker: Nhận job summarize
        Worker->>LLM: Sinh tóm tắt 3-4 câu
        Worker->>DB: Lưu highlight_summary
        Worker->>Cache: Cập nhật home:highlights:{date}
    else final_score < threshold
        Worker->>DB: Đánh dấu không vào highlight
    end
```

## ✅ Checklist nghiệm thu

- [ ] Module backend có ranh giới trách nhiệm rõ ràng.
- [ ] Route bảng tổng hợp khớp với API reference.
- [ ] Có cache key pattern, TTL và invalidation rules.
- [ ] Có quy tắc lỗi chuẩn hóa và trace_id.
- [ ] Có danh sách job với retry/timeout cụ thể.

## 🔗 Tham chiếu

- [02-architecture.md](./02-architecture.md)
- [03-database-schema.md](./03-database-schema.md)
- [08-authorization-plan.md](./08-authorization-plan.md)
- [09-page-data-contract.md](./09-page-data-contract.md)
- [10-api-reference.md](./10-api-reference.md)
- [11-testing-strategy.md](./11-testing-strategy.md)

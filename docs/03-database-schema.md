# 03 - Database schema

## 🎯 Mục tiêu

Tài liệu này mô tả schema dữ liệu chuẩn cho hệ thống Nhịp Đập Tin Tức, bao gồm quan hệ dữ liệu, chiến lược index, migration policy và nguyên tắc seed dữ liệu.

**Loại Diátaxis chính:** Reference

**Đối tượng đọc:** Backend Developer, DBA, QA, DevOps

## Tổng quan data model

Hệ thống dùng PostgreSQL làm nguồn dữ liệu chuẩn. Redis chỉ đóng vai trò cache và hàng đợi backend. Các nhóm bảng chính:

- Nhóm nội dung: bài viết, danh mục, thẻ, media.
- Nhóm biên tập: phiên bản nội dung, quy trình trạng thái.
- Nhóm phân quyền: users, roles, permissions.
- Nhóm AI: điểm hybrid scoring, bản tóm tắt highlight.
- Nhóm telemetry: ghi nhận impression/click để đo KPI CTR.
- Nhóm vận hành: audit logs, widget snapshots.

## Danh sách bảng và vai trò

| Bảng                  | Vai trò                                         |
| --------------------- | ----------------------------------------------- |
| `users`               | Tài khoản nội bộ và tài khoản vận hành          |
| `roles`               | Danh mục vai trò RBAC                           |
| `permissions`         | Danh mục hành động theo tài nguyên              |
| `user_roles`          | Bảng nối user-role                              |
| `role_permissions`    | Bảng nối role-permission                        |
| `articles`            | Bản ghi bài viết hiện hành                      |
| `article_revisions`   | Lịch sử chỉnh sửa theo phiên bản                |
| `categories`          | Cây danh mục đa cấp                             |
| `article_categories`  | Bảng nối bài viết-danh mục (M:N)                |
| `tags`                | Thẻ định vị nội dung                            |
| `article_tags`        | Bảng nối bài viết-thẻ (M:N)                     |
| `media_assets`        | Quản lý ảnh/video/tài nguyên đa phương tiện     |
| `article_media`       | Bảng nối bài viết-media                         |
| `highlight_scores`    | Điểm rule, điểm AI và điểm tổng hợp             |
| `highlight_summaries` | Bản tóm tắt 3-4 câu cho tin quan trọng          |
| `telemetry_events`    | Sự kiện impression/click phục vụ tính CTR       |
| `widget_snapshots`    | Dữ liệu thời tiết, tài chính, crypto đã đồng bộ |
| `audit_logs`          | Nhật ký thao tác nhạy cảm phục vụ truy vết      |

## Quan hệ dữ liệu chính

- `users` 1:N `articles` theo cột `author_id`.
- `articles` 1:N `article_revisions`.
- `categories` tự tham chiếu theo `parent_id` để tạo cây cha-con (cân nhắc dùng Nested Sets hoặc Materialized Path thay cho Adjacency List nếu cây quá sâu).
- `articles` M:N `categories` qua `article_categories`.
- `articles` M:N `tags` qua `article_tags`.
- `articles` M:N `media_assets` qua `article_media`.
- `articles` 1:N `highlight_scores`.
- `highlight_scores` 1:N `highlight_summaries` để giữ phiên bản tóm tắt.
- `articles` 1:N `telemetry_events` để đo CTR theo vị trí hiển thị.
- `users` M:N `roles` qua `user_roles`.
- `roles` M:N `permissions` qua `role_permissions`.

## Mermaid ERD

```mermaid
erDiagram
    USERS {
        bigint id PK
        varchar email UK
        varchar full_name
        varchar password_hash
        varchar status
        timestamp created_at
    }

    ROLES {
        bigint id PK
        varchar code UK
        varchar name
    }

    PERMISSIONS {
        bigint id PK
        varchar resource
        varchar action
    }

    USER_ROLES {
        bigint user_id FK
        bigint role_id FK
    }

    ROLE_PERMISSIONS {
        bigint role_id FK
        bigint permission_id FK
    }

    ARTICLES {
        bigint id PK
        bigint author_id FK
        varchar slug UK
        varchar title
        text body
        varchar workflow_status
        timestamp published_at
        timestamp deleted_at
        varchar meta_title
        varchar meta_description
        varchar focus_keyword
        varchar canonical_url
        varchar og_image
    }

    ARTICLE_REVISIONS {
        bigint id PK
        bigint article_id FK
        int revision_number
        text body_snapshot
        bigint edited_by FK
    }

    CATEGORIES {
        bigint id PK
        bigint parent_id FK
        varchar name
        varchar slug UK
        varchar meta_title
        varchar meta_description
        varchar focus_keyword
        varchar canonical_url
        varchar og_image
        timestamp deleted_at
    }

    ARTICLE_CATEGORIES {
        bigint article_id FK
        bigint category_id FK
        timestamp created_at
    }

    TAGS {
        bigint id PK
        varchar name
        varchar slug UK
        timestamp deleted_at
    }

    ARTICLE_TAGS {
        bigint article_id FK
        bigint tag_id FK
    }

    MEDIA_ASSETS {
        bigint id PK
        varchar file_url
        varchar media_type
        bigint uploaded_by FK
        timestamp deleted_at
    }

    ARTICLE_MEDIA {
        bigint article_id FK
        bigint media_asset_id FK
    }

    HIGHLIGHT_SCORES {
        bigint id PK
        bigint article_id FK
        numeric rule_score
        numeric ai_score
        numeric final_score
        boolean passed_threshold
    }

    HIGHLIGHT_SUMMARIES {
        bigint id PK
        bigint highlight_score_id FK
        text summary_text
        varchar model_name
        int version_no
        timestamp created_at
    }

    TELEMETRY_EVENTS {
        bigint id PK
        bigint article_id FK
        varchar event_type
        varchar surface
        varchar slot
        varchar session_id
        varchar locale
        varchar ip_hash
        timestamp occurred_at
    }

    WIDGET_SNAPSHOTS {
        bigint id PK
        varchar widget_type
        jsonb payload
        timestamp fetched_at
    }

    AUDIT_LOGS {
        bigint id PK
        bigint actor_user_id FK
        varchar action
        varchar resource_type
        bigint resource_id
        timestamp created_at
    }

    USERS ||--o{ ARTICLES : "viet"
    USERS ||--o{ AUDIT_LOGS : "thuc_hien"
    USERS ||--o{ USER_ROLES : "gan"
    ROLES ||--o{ USER_ROLES : "duoc_gan"
    ROLES ||--o{ ROLE_PERMISSIONS : "cap"
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "duoc_cap"

    ARTICLES ||--o{ ARTICLE_REVISIONS : "co"
    CATEGORIES ||--o{ CATEGORIES : "cha_con"
    ARTICLES ||--o{ ARTICLE_CATEGORIES : "phan_loai"
    CATEGORIES ||--o{ ARTICLE_CATEGORIES : "chua"
    ARTICLES ||--o{ ARTICLE_TAGS : "gan_tag"
    TAGS ||--o{ ARTICLE_TAGS : "duoc_gan"
    ARTICLES ||--o{ ARTICLE_MEDIA : "dinh_kem"
    MEDIA_ASSETS ||--o{ ARTICLE_MEDIA : "tham_gia"
    ARTICLES ||--o{ HIGHLIGHT_SCORES : "duoc_cham"
    HIGHLIGHT_SCORES ||--o{ HIGHLIGHT_SUMMARIES : "tao"
    ARTICLES ||--o{ TELEMETRY_EVENTS : "duoc_theo_doi"
```

## Cột dữ liệu quan trọng

### Bảng `articles`

| Cột                | Kiểu           | Ràng buộc        | Mô tả                                                          |
| ------------------ | -------------- | ---------------- | -------------------------------------------------------------- |
| `id`               | `bigserial`    | PK               | Khóa chính                                                     |
| `author_id`        | `bigint`       | FK -> `users.id` | Tác giả tạo bài                                                |
| `slug`             | `varchar(255)` | UNIQUE, NOT NULL | Định danh URL                                                  |
| `title`            | `varchar(300)` | NOT NULL         | Tiêu đề bài viết                                               |
| `excerpt`          | `text`         | NULL             | Mô tả ngắn                                                     |
| `body`             | `text`         | NOT NULL         | Nội dung rich text đã sanitize                                 |
| `workflow_status`  | `varchar(30)`  | NOT NULL         | `DRAFT`, `PENDING_REVIEW`, `APPROVED`, `PUBLISHED`, `ARCHIVED` |
| `published_at`     | `timestamptz`  | NULL             | Thời điểm xuất bản                                             |
| `created_at`       | `timestamptz`  | NOT NULL         | Thời điểm tạo                                                  |
| `updated_at`       | `timestamptz`  | NOT NULL         | Thời điểm cập nhật                                             |
| `deleted_at`       | `timestamptz`  | NULL             | Soft delete                                                    |
| `meta_title`       | `varchar(255)` | NULL             | SEO Title                                                      |
| `meta_description` | `varchar(500)` | NULL             | SEO Description                                                |
| `focus_keyword`    | `varchar(255)` | NULL             | SEO Focus Keyword                                              |
| `canonical_url`    | `varchar(255)` | NULL             | SEO Canonical URL                                              |
| `og_image`         | `varchar(255)` | NULL             | SEO OpenGraph Image                                            |

### Bảng `categories`, `tags`, `media_assets`

| Bảng           | Cột liên quan                                                   | Ý nghĩa chính                                            |
| -------------- | --------------------------------------------------------------- | -------------------------------------------------------- |
| `categories`   | `name`, `slug`, `created_at`, `updated_at`                     | Danh mục chuẩn hóa để gắn vào bài viết                   |
| `tags`         | `name`, `slug`, `created_at`, `updated_at`                     | Từ khóa định vị nội dung                                 |
| `media_assets` | `uploaded_by`, `file_url`, `storage_key`, `media_type`, `mime_type`, `size_bytes` | Quản trị upload media và truy vết theo người tải |

### Bảng `highlight_scores`

| Cột                | Kiểu           | Ràng buộc                     | Mô tả                               |
| ------------------ | -------------- | ----------------------------- | ----------------------------------- |
| `id`               | `bigserial`    | PK                            | Khóa chính                          |
| `article_id`       | `bigint`       | FK -> `articles.id`, NOT NULL | Bài viết được chấm                  |
| `rule_score`       | `numeric(5,2)` | NOT NULL                      | Điểm rule-based quy đổi 0-10        |
| `ai_score`         | `numeric(5,2)` | NOT NULL                      | Điểm AI-based quy đổi 0-10          |
| `final_score`      | `numeric(5,2)` | NOT NULL                      | `0.7 * rule_score + 0.3 * ai_score` |
| `passed_threshold` | `boolean`      | NOT NULL                      | Đạt ngưỡng highlight hay không      |
| `scored_at`        | `timestamptz`  | NOT NULL                      | Thời điểm chấm                      |

### Bảng `telemetry_events`

| Cột           | Kiểu           | Ràng buộc                     | Mô tả                                                    |
| ------------- | -------------- | ----------------------------- | -------------------------------------------------------- |
| `id`          | `bigserial`    | PK                            | Khóa chính                                               |
| `article_id`  | `bigint`       | FK -> `articles.id`, NOT NULL | Bài viết liên quan                                       |
| `event_type`  | `varchar(20)`  | NOT NULL                      | `IMPRESSION` hoặc `CLICK`                                |
| `surface`     | `varchar(50)`  | NOT NULL                      | Nguồn hiển thị: `home_highlight`, `home_block`, `search` |
| `slot`        | `varchar(30)`  | NULL                          | Vị trí hiển thị (ví dụ `highlight_1`)                    |
| `session_id`  | `varchar(120)` | NOT NULL                      | Định danh phiên ẩn danh                                  |
| `locale`      | `varchar(12)`  | NOT NULL                      | Locale tại thời điểm ghi nhận                            |
| `ip_hash`     | `varchar(64)`  | NULL                          | Dữ liệu chống gian lận (đã băm/ẩn danh)                  |
| `occurred_at` | `timestamptz`  | NOT NULL                      | Thời điểm phát sinh sự kiện                              |

### Bảng `widget_snapshots`

| Cột               | Kiểu           | Ràng buộc | Mô tả                                    |
| ----------------- | -------------- | --------- | ---------------------------------------- |
| `id`              | `bigserial`    | PK        | Khóa chính                               |
| `widget_type`     | `varchar(50)`  | NOT NULL  | `weather`, `finance`, `stocks`, `crypto` |
| `payload`         | `jsonb`        | NOT NULL  | Dữ liệu chuẩn hóa từ API bên thứ ba      |
| `source_provider` | `varchar(100)` | NOT NULL  | Nguồn dữ liệu                            |
| `fetched_at`      | `timestamptz`  | NOT NULL  | Thời điểm lấy dữ liệu                    |
| `expires_at`      | `timestamptz`  | NOT NULL  | Hạn sử dụng cho fallback                 |

## Chiến lược index

| Bảng                 | Cột                                       | Loại index        | Mục đích                             |
| -------------------- | ----------------------------------------- | ----------------- | ------------------------------------ |
| `articles`           | `slug`                                    | UNIQUE BTREE      | Truy cập bài theo URL                |
| `articles`           | `(workflow_status, published_at DESC)`    | BTREE composite   | Lấy danh sách bài đã xuất bản        |
| `articles`           | `title`, `body`                           | GIN (to_tsvector) | Full-text search                     |
| `article_categories` | `(category_id, article_id)`               | BTREE composite   | Lọc bài theo danh mục                |
| `article_tags`       | `(tag_id, article_id)`                    | BTREE composite   | Lọc bài theo tag                     |
| `article_media`      | `(media_asset_id, article_id)`            | BTREE composite   | Lọc bài theo media đính kèm          |
| `media_assets`       | `(uploaded_by, created_at DESC)`          | BTREE composite   | Truy vết upload theo người dùng      |
| `media_assets`       | `(media_type, created_at DESC)`           | BTREE composite   | Lọc media theo loại ảnh/video        |
| `highlight_scores`   | `(passed_threshold, final_score DESC)`    | BTREE composite   | Chọn top highlight                   |
| `telemetry_events`   | `(event_type, occurred_at DESC)`          | BTREE composite   | Thống kê nhanh theo cửa sổ thời gian |
| `telemetry_events`   | `(article_id, surface, occurred_at DESC)` | BTREE composite   | Tính CTR theo bài và vị trí hiển thị |
| `widget_snapshots`   | `(widget_type, fetched_at DESC)`          | BTREE composite   | Lấy snapshot mới nhất                |
| `audit_logs`         | `(actor_user_id, created_at DESC)`        | BTREE composite   | Điều tra thao tác người dùng         |

## View và function đề xuất

| Tên                                            | Loại         | Mục đích                                       |
| ---------------------------------------------- | ------------ | ---------------------------------------------- |
| `vw_latest_highlights`                         | View         | Gom bài có `passed_threshold = true` theo ngày |
| `vw_highlight_ctr_daily`                       | View         | Tính CTR theo ngày từ `telemetry_events`       |
| `fn_article_search(query, from_date, to_date)` | SQL function | Tìm bài theo từ khóa và khoảng thời gian       |
| `fn_refresh_widget_snapshot(widget_type)`      | SQL function | Chuẩn hóa bản ghi snapshot mới                 |

## Migration policy và rollback

- Mỗi migration chỉ chứa một thay đổi logic rõ ràng và có file rollback tương ứng.
- Không sửa migration đã chạy ở production; dùng migration mới để thay đổi schema.
- Với thay đổi phá vỡ tương thích, áp dụng chiến lược expand-and-contract:
  1. Thêm cột/bảng mới.
  2. Backfill dữ liệu bằng job nền.
  3. Chuyển đọc/ghi sang cấu trúc mới.
  4. Gỡ cấu trúc cũ ở release sau.
- Migration chạy trong transaction khi thao tác cho phép transactional DDL.

## Seed data strategy

- Seed tối thiểu cho môi trường dev: roles, permissions, 1 admin, 2 editor, 3 writer.
- Seed danh mục theo cây chuyên mục tin tức chuẩn.
- Seed 20-50 bài mẫu để test trang chủ block-based và tìm kiếm.
- Seed widget snapshot giả lập để frontend phát triển độc lập API bên thứ ba.

## Soft delete policy

- Hiện tại `categories`, `tags`, `media_assets` đang dùng hard delete có kiểm soát ràng buộc FK để bảo toàn toàn vẹn dữ liệu.
- Các bản ghi media đang được gắn với bài viết sẽ bị chặn xóa ở tầng nghiệp vụ.
- Soft delete (`deleted_at`) cho taxonomy/media sẽ được mở ở phase hardening khi hoàn tất chiến lược archive.

## ✅ Checklist nghiệm thu

- [ ] Có ERD bao phủ nhóm bảng chính của hệ thống.
- [ ] Quan hệ M:N cho category/tag được thể hiện rõ qua bảng nối.
- [ ] Có chiến lược index cho đọc nhanh và tìm kiếm.
- [ ] Có policy migration, rollback và seed dữ liệu.
- [ ] Không chứa giá trị nhạy cảm hoặc credentials thật.

## 🔗 Tham chiếu

- [02-architecture.md](./02-architecture.md)
- [04-backend-plan.md](./04-backend-plan.md)
- [08-authorization-plan.md](./08-authorization-plan.md)
- [10-api-reference.md](./10-api-reference.md)
- [13-environment-setup.md](./13-environment-setup.md)

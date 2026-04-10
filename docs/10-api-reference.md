# 10 - API reference

## 🎯 Mục tiêu

Tài liệu này là bản tham chiếu API nội bộ giữa frontend Next.js và backend NestJS của hệ thống Nhịp Đập Tin Tức.

**Loại Diátaxis chính:** Reference

**Đối tượng đọc:** Backend Developer, Frontend Developer, QA, Integrator

## Thông tin chung

| Thuộc tính              | Giá trị                                                                    |
| ----------------------- | -------------------------------------------------------------------------- |
| API type                | REST (Internal only)                                                       |
| Base URL (dev)          | `http://localhost:38789/v1`                                                |
| Base URL (staging/prod) | Theo biến môi trường `API_BASE_URL`                                        |
| Versioning strategy     | Prefix theo path: `/v1/...`                                                |
| Auth method             | JWT trong HttpOnly cookie                                                  |
| Content type            | Mặc định `application/json`, riêng upload media dùng `multipart/form-data` |

## Chuẩn response format

### Success

```json
{
  "success": true,
  "data": {},
  "meta": {
    "requestId": "7f571ca1-0a99-4ad4-aaf5-d9f3b1ec6f3a",
    "serverTime": "2026-04-06T11:20:00Z"
  },
  "error": null
}
```

### Error

```json
{
  "success": false,
  "data": null,
  "meta": {
    "requestId": "7f571ca1-0a99-4ad4-aaf5-d9f3b1ec6f3a",
    "serverTime": "2026-04-06T11:20:03Z"
  },
  "error": {
    "code": "FORBIDDEN",
    "message": "Bạn không có quyền thực hiện hành động này",
    "details": null
  }
}
```

### Pagination

```json
{
  "page": 1,
  "pageSize": 20,
  "totalItems": 201,
  "totalPages": 11,
  "hasNext": true,
  "hasPrev": false
}
```

## Rate limit policy

| Nhóm endpoint   | Giới hạn              |
| --------------- | --------------------- |
| Public feed     | 120 request/phút/IP   |
| Auth            | 20 request/phút/IP    |
| CMS read        | 120 request/phút/user |
| CMS write       | 60 request/phút/user  |
| Admin sensitive | 20 request/phút/user  |

## CORS policy

- Chỉ cho phép origin trong danh sách `ALLOWED_ORIGINS` theo môi trường.
- Cho phép credentials cho các route CMS dùng HttpOnly cookie.
- Chặn wildcard origin ở production.

## Danh sách endpoints theo resource

| Nhóm           | Method   | Path                                          | Auth    | Rate limit |
| -------------- | -------- | --------------------------------------------- | ------- | ---------- |
| Public         | `GET`    | `/public/home`                                | No      | 120/min    |
| Public         | `GET`    | `/public/articles`                            | No      | 120/min    |
| Public         | `GET`    | `/public/articles/{slug}`                     | No      | 120/min    |
| Public         | `GET`    | `/public/highlights`                          | No      | 120/min    |
| Public         | `GET`    | `/public/widgets`                             | No      | 120/min    |
| Auth           | `GET`    | `/auth/csrf`                                  | No      | 60/min     |
| Auth           | `POST`   | `/auth/login`                                 | No      | 20/min     |
| Auth           | `POST`   | `/auth/refresh`                               | No      | 20/min     |
| Auth           | `POST`   | `/auth/logout`                                | Yes     | 20/min     |
| Auth           | `POST`   | `/auth/forgot-password`                       | No      | 10/min     |
| Auth           | `POST`   | `/auth/reset-password`                        | No      | 10/min     |
| Telemetry      | `POST`   | `/telemetry/impression`                       | No      | 240/min    |
| Telemetry      | `POST`   | `/telemetry/click`                            | No      | 240/min    |
| CMS Articles   | `GET`    | `/cms/articles`                               | Writer+ | 120/min    |
| CMS Articles   | `GET`    | `/cms/articles/{id}`                          | Writer+ | 120/min    |
| CMS Articles   | `POST`   | `/cms/articles`                               | Writer+ | 60/min     |
| CMS Articles   | `PATCH`  | `/cms/articles/{id}`                          | Writer+ | 60/min     |
| CMS Articles   | `DELETE` | `/cms/articles/{id}`                          | Admin+  | 60/min     |
| CMS Workflow   | `POST`   | `/cms/articles/{id}/submit`                   | Writer  | 60/min     |
| CMS Workflow   | `POST`   | `/cms/articles/{id}/approve`                  | Editor+ | 60/min     |
| CMS Workflow   | `POST`   | `/cms/articles/{id}/reject`                   | Editor+ | 60/min     |
| CMS Workflow   | `POST`   | `/cms/articles/{id}/publish`                  | Editor+ | 60/min     |
| CMS Workflow   | `POST`   | `/cms/articles/{id}/unpublish`                | Editor+ | 60/min     |
| CMS Categories | `GET`    | `/cms/categories`                             | Writer+ | 120/min    |
| CMS Categories | `POST`   | `/cms/categories`                             | Editor+ | 60/min     |
| CMS Categories | `PATCH`  | `/cms/categories/{id}`                        | Editor+ | 60/min     |
| CMS Categories | `DELETE` | `/cms/categories/{id}`                        | Editor+ | 60/min     |
| CMS Tags       | `GET`    | `/cms/tags`                                   | Writer+ | 120/min    |
| CMS Tags       | `POST`   | `/cms/tags`                                   | Writer+ | 60/min     |
| CMS Tags       | `PATCH`  | `/cms/tags/{id}`                              | Writer+ | 60/min     |
| CMS Tags       | `DELETE` | `/cms/tags/{id}`                              | Writer+ | 60/min     |
| CMS Media      | `GET`    | `/cms/media`                                  | Writer+ | 120/min    |
| CMS Media      | `POST`   | `/cms/media`                                  | Writer+ | 60/min     |
| CMS Media      | `DELETE` | `/cms/media/{id}`                             | Editor+ | 60/min     |
| CMS Users      | `GET`    | `/cms/users`                                  | Admin+  | 120/min    |
| CMS Users      | `PATCH`  | `/cms/users/{id}/roles`                       | Admin+  | 20/min     |
| CMS Users      | `PATCH`  | `/cms/users/{id}/status`                      | Admin+  | 20/min     |
| CMS Highlights | `GET`    | `/cms/highlights`                             | Editor+ | 120/min    |
| CMS Highlights | `POST`   | `/cms/highlights/articles/{articleId}/toggle` | Editor+ | 60/min     |
| CMS Highlights | `PATCH`  | `/cms/highlights/{id}/override`               | Editor+ | 60/min     |
| CMS Settings   | `GET`    | `/cms/system-settings`                        | Admin+  | 60/min     |
| CMS Settings   | `PATCH`  | `/cms/system-settings`                        | Admin+  | 20/min     |

## Chi tiết endpoint quan trọng

### `GET /v1/public/home`

Mục đích: Lấy payload trang chủ gồm block tin, highlights và widgets.

#### Request headers

| Header            | Bắt buộc | Mô tả                    |
| ----------------- | -------- | ------------------------ |
| `Accept-Language` | Không    | Mặc định `vi-VN`         |
| `X-Request-Id`    | Không    | Nếu thiếu server tự sinh |

#### Query params

| Param           | Kiểu   | Bắt buộc | Mặc định | Mô tả             |
| --------------- | ------ | -------- | -------- | ----------------- |
| `locale`        | string | Không    | `vi-VN`  | Ngôn ngữ nội dung |
| `limitPerBlock` | number | Không    | `8`      | Số bài mỗi block  |

#### Response mẫu

```json
{
  "success": true,
  "data": {
    "blocks": [],
    "highlights": [],
    "widgets": {
      "weather": {},
      "finance": {},
      "stocks": {},
      "crypto": {}
    }
  },
  "meta": {
    "requestId": "fcde7f66-a6ed-4e04-9732-6f91508eeec9",
    "serverTime": "2026-04-06T11:30:00Z"
  },
  "error": null
}
```

### `GET /v1/public/articles`

Mục đích: Tìm kiếm và lọc danh sách bài viết công khai.

#### Query params

| Param      | Kiểu   | Bắt buộc | Validation    | Mô tả               |
| ---------- | ------ | -------- | ------------- | ------------------- |
| `q`        | string | Không    | max 120 ký tự | Từ khóa             |
| `category` | string | Không    | slug hợp lệ   | Lọc theo chuyên mục |
| `from`     | string | Không    | ISO date      | Ngày bắt đầu        |
| `to`       | string | Không    | ISO date      | Ngày kết thúc       |
| `page`     | number | Không    | `>= 1`        | Trang               |
| `pageSize` | number | Không    | `1..50`       | Kích thước trang    |

#### Response body

| Field             | Kiểu             | Mô tả               |
| ----------------- | ---------------- | ------------------- |
| `data.items`      | `ArticleCard[]`  | Danh sách bài       |
| `data.pagination` | `PaginationMeta` | Metadata phân trang |

### `GET /v1/public/articles/{slug}`

Mục đích: Lấy chi tiết một bài viết đã xuất bản.

#### Path params

| Param  | Kiểu   | Bắt buộc | Mô tả         |
| ------ | ------ | -------- | ------------- |
| `slug` | string | Có       | Slug bài viết |

#### Error responses

| HTTP status | Error code            | Message mẫu             |
| ----------- | --------------------- | ----------------------- |
| `404`       | `ARTICLE_NOT_FOUND`   | Không tìm thấy bài viết |
| `410`       | `ARTICLE_UNAVAILABLE` | Bài viết đã bị gỡ       |

### `GET /v1/auth/csrf`

Mục đích: Cấp CSRF token cho các request ghi của CMS.

#### Response body

| Field            | Kiểu     | Mô tả                                |
| ---------------- | -------- | ------------------------------------ |
| `data.csrfToken` | `string` | Token dùng cho header `X-CSRF-Token` |
| `data.expiredAt` | `string` | Thời điểm hết hạn token (ISO-8601)   |

#### Ghi chú tích hợp

- Frontend gọi endpoint này ngay sau login hoặc khi nhận lỗi `CSRF_TOKEN_EXPIRED`.
- CSRF token được gửi qua header `X-CSRF-Token` cho mọi endpoint ghi (`POST`, `PATCH`, `DELETE`).

### `POST /v1/auth/login`

Mục đích: Đăng nhập CMS và cấp access token, refresh token.

#### Request body

| Field      | Kiểu   | Bắt buộc | Validation        | Mô tả                   |
| ---------- | ------ | -------- | ----------------- | ----------------------- |
| `email`    | string | Có       | email hợp lệ      | Địa chỉ email đăng nhập |
| `password` | string | Có       | tối thiểu 8 ký tự | Mật khẩu                |

#### Response body

| Field              | Kiểu       | Mô tả                |
| ------------------ | ---------- | -------------------- |
| `data.user`        | `AuthUser` | Thông tin người dùng |
| `data.permissions` | `string[]` | Danh sách quyền      |

### `POST /v1/auth/forgot-password`

Mục đích: Tạo yêu cầu đặt lại mật khẩu và gửi email chứa token một lần.

#### Request body

| Field   | Kiểu   | Bắt buộc | Validation   | Mô tả                         |
| ------- | ------ | -------- | ------------ | ----------------------------- |
| `email` | string | Có       | email hợp lệ | Email tài khoản cần khôi phục |

#### Side effects

- Tạo `reset_token` hết hạn trong 15 phút.
- Gửi email khôi phục qua dịch vụ email giao dịch.

### `POST /v1/auth/reset-password`

Mục đích: Cập nhật mật khẩu mới bằng token khôi phục hợp lệ.

#### Request body

| Field             | Kiểu   | Bắt buộc | Validation               | Mô tả                |
| ----------------- | ------ | -------- | ------------------------ | -------------------- |
| `token`           | string | Có       | không rỗng               | Token reset mật khẩu |
| `newPassword`     | string | Có       | tối thiểu 12 ký tự       | Mật khẩu mới         |
| `confirmPassword` | string | Có       | phải trùng `newPassword` | Xác nhận mật khẩu    |

### `POST /v1/cms/articles`

Mục đích: Tạo bài viết mới trong trạng thái `DRAFT`.

#### Request headers

| Header         | Bắt buộc | Mô tả                    |
| -------------- | -------- | ------------------------ |
| `Cookie`       | Có       | Chứa access token hợp lệ |
| `X-CSRF-Token` | Có       | Bảo vệ request ghi       |

#### Request body

| Field         | Kiểu     | Bắt buộc | Validation     | Mô tả            |
| ------------- | -------- | -------- | -------------- | ---------------- |
| `title`       | string   | Có       | 15-300 ký tự   | Tiêu đề          |
| `excerpt`     | string   | Không    | max 400 ký tự  | Mô tả ngắn       |
| `body`        | string   | Có       | min 200 ký tự  | Nội dung bài     |
| `categoryIds` | number[] | Có       | 1-5 phần tử    | Danh mục         |
| `tagIds`      | number[] | Không    | max 15 phần tử | Thẻ định vị      |
| `mediaIds`    | number[] | Không    | max 20 phần tử | Tài nguyên media |

### `PATCH /v1/cms/articles/{id}`

Mục đích: Cập nhật nội dung bài viết và gán lại danh mục/thẻ.

#### Request body

| Field         | Kiểu     | Bắt buộc | Validation     | Mô tả                                   |
| ------------- | -------- | -------- | -------------- | --------------------------------------- |
| `title`       | string   | Không    | 15-300 ký tự   | Tiêu đề mới                             |
| `excerpt`     | string   | Không    | max 400 ký tự  | Mô tả ngắn                              |
| `body`        | string   | Không    | min 200 ký tự  | Nội dung mới                            |
| `categoryIds` | number[] | Không    | 1-5 phần tử    | Nếu gửi, thay toàn bộ danh mục hiện tại |
| `tagIds`      | number[] | Không    | max 15 phần tử | Nếu gửi, thay toàn bộ thẻ hiện tại      |
| `mediaIds`    | number[] | Không    | max 20 phần tử | Nếu gửi, thay toàn bộ media hiện tại    |

### `GET /v1/cms/articles`

Mục đích: Lấy danh sách bài viết CMS theo bộ lọc và phân trang.

#### Query params

| Param            | Kiểu   | Bắt buộc | Validation                                         | Mô tả                                         |
| ---------------- | ------ | -------- | -------------------------------------------------- | --------------------------------------------- |
| `page`           | number | Không    | `>= 1`                                             | Trang hiện tại, mặc định `1`                  |
| `pageSize`       | number | Không    | `1..50`                                            | Số dòng mỗi trang, mặc định `20`              |
| `search`         | string | Không    | max 120 ký tự                                      | Tìm theo tiêu đề hoặc slug                    |
| `workflowStatus` | string | Không    | `DRAFT/PENDING_REVIEW/APPROVED/PUBLISHED/ARCHIVED` | Lọc theo trạng thái workflow                  |
| `authorId`       | number | Không    | `>= 1`                                             | Lọc theo tác giả (chỉ editor/admin dùng được) |

#### Rule phân quyền

- Writer chỉ xem bài của chính mình.
- Nếu writer truyền `authorId` khác chính mình, API trả `403`.

#### Response body

| Field             | Kiểu             | Mô tả                     |
| ----------------- | ---------------- | ------------------------- |
| `data.items`      | `ArticleRow[]`   | Danh sách bài theo bộ lọc |
| `data.pagination` | `PaginationMeta` | Metadata phân trang       |

### `GET /v1/cms/articles/{id}`

Mục đích: Lấy chi tiết một bài viết trong CMS.

#### Rule phân quyền

- Writer chỉ đọc được bài của chính mình.
- Editor và admin đọc được mọi bài.

#### Response body

| Field                 | Kiểu       | Mô tả               |
| --------------------- | ---------- | ------------------- |
| `data.id`             | `string`   | ID bài viết         |
| `data.title`          | `string`   | Tiêu đề             |
| `data.excerpt`        | `string?`  | Mô tả ngắn          |
| `data.body`           | `string`   | Nội dung            |
| `data.workflowStatus` | `string`   | Trạng thái workflow |
| `data.categoryIds`    | `number[]` | Danh sách danh mục  |
| `data.tagIds`         | `number[]` | Danh sách thẻ       |
| `data.mediaIds`       | `number[]` | Danh sách media     |

### `DELETE /v1/cms/articles/{id}`

Mục đích: Xóa bài viết ở CMS (quyền admin).

#### Side effects

- Xóa bài viết và các liên kết taxonomy/media liên quan.
- Ghi audit log với action `articles.delete`.

#### Error responses

| HTTP status | Error code           | Message mẫu                                |
| ----------- | -------------------- | ------------------------------------------ |
| `403`       | `FORBIDDEN`          | Bạn không có quyền thực hiện hành động này |
| `404`       | `RESOURCE_NOT_FOUND` | Không tìm thấy bài viết                    |

### `GET /v1/cms/categories`

Mục đích: Lấy danh sách danh mục để phục vụ form biên tập.

### `POST /v1/cms/categories`

Mục đích: Tạo danh mục mới.

#### Request body

| Field  | Kiểu   | Bắt buộc | Validation  | Mô tả        |
| ------ | ------ | -------- | ----------- | ------------ |
| `name` | string | Có       | 2-180 ký tự | Tên danh mục |

### `PATCH /v1/cms/categories/{id}`

Mục đích: Cập nhật thông tin danh mục.

#### Request body

| Field  | Kiểu   | Bắt buộc | Validation  | Mô tả            |
| ------ | ------ | -------- | ----------- | ---------------- |
| `name` | string | Không    | 2-180 ký tự | Tên danh mục mới |

### `DELETE /v1/cms/categories/{id}`

Mục đích: Xóa danh mục khi chưa gắn với bài viết nào.

### `GET /v1/cms/tags`

Mục đích: Lấy danh sách thẻ để phục vụ gắn nhãn nội dung.

### `POST /v1/cms/tags`

Mục đích: Tạo thẻ mới.

#### Request body

| Field  | Kiểu   | Bắt buộc | Validation  | Mô tả   |
| ------ | ------ | -------- | ----------- | ------- |
| `name` | string | Có       | 2-120 ký tự | Tên thẻ |

### `PATCH /v1/cms/tags/{id}`

Mục đích: Cập nhật thông tin thẻ.

#### Request body

| Field  | Kiểu   | Bắt buộc | Validation  | Mô tả       |
| ------ | ------ | -------- | ----------- | ----------- |
| `name` | string | Không    | 2-120 ký tự | Tên thẻ mới |

### `DELETE /v1/cms/tags/{id}`

Mục đích: Xóa thẻ khi chưa gắn với bài viết nào.

### `POST /v1/cms/media`

Mục đích: Upload tài nguyên đa phương tiện (ảnh/video) cho CMS.

#### Request headers

| Header         | Bắt buộc | Mô tả                            |
| -------------- | -------- | -------------------------------- |
| `Cookie`       | Có       | Chứa access token hợp lệ         |
| `X-CSRF-Token` | Có       | Token lấy từ `GET /v1/auth/csrf` |
| `Content-Type` | Có       | `multipart/form-data`            |

#### Form fields

| Field     | Kiểu     | Bắt buộc | Validation                                            | Mô tả                                          |
| --------- | -------- | -------- | ----------------------------------------------------- | ---------------------------------------------- |
| `file`    | `binary` | Có       | Ảnh: `jpg/png/webp` <= 5MB; video: `mp4/webm` <= 50MB | Tệp cần upload                                 |
| `folder`  | `string` | Không    | max 80 ký tự, không chứa `..`                         | Thư mục nghiệp vụ (`articles`, `authors`, ...) |
| `altText` | `string` | Không    | max 160 ký tự                                         | Văn bản thay thế phục vụ SEO/a11y              |
| `caption` | `string` | Không    | max 300 ký tự                                         | Chú thích media                                |

#### Response body

| Field            | Kiểu     | Mô tả                 |
| ---------------- | -------- | --------------------- |
| `data.id`        | `number` | ID của media asset    |
| `data.fileUrl`   | `string` | URL truy cập media    |
| `data.storage`   | `string` | `local` hoặc `s3`     |
| `data.mimeType`  | `string` | MIME type đã xác thực |
| `data.sizeBytes` | `number` | Kích thước file       |

### `GET /v1/cms/media`

Mục đích: Lấy danh sách media mới nhất để gắn vào bài viết.

#### Response body

| Field              | Kiểu     | Mô tả                 |
| ------------------ | -------- | --------------------- |
| `data[]`           | `object` | Danh sách media asset |
| `data[].id`        | `number` | ID media              |
| `data[].fileUrl`   | `string` | URL truy cập media    |
| `data[].mediaType` | `string` | `image` hoặc `video`  |
| `data[].mimeType`  | `string` | MIME type             |
| `data[].sizeBytes` | `number` | Kích thước tệp        |

### `DELETE /v1/cms/media/{id}`

Mục đích: Xóa media chưa được gắn với bài viết nào.

#### Error responses

| HTTP status | Error code           | Message mẫu                                    |
| ----------- | -------------------- | ---------------------------------------------- |
| `404`       | `RESOURCE_NOT_FOUND` | Không tìm thấy media                           |
| `409`       | `CONFLICT_STATE`     | Không thể xóa media đang được gắn với bài viết |

#### Storage policy

- Môi trường `development`: cho phép `local` để đơn giản hóa setup.
- Môi trường `staging` và `production`: bắt buộc object storage (`S3` hoặc `R2`) và trả URL qua CDN.
- Nginx chỉ phục vụ static path đã whitelist, không expose thư mục hệ thống.

### `POST /v1/telemetry/impression`

Mục đích: Ghi nhận lượt hiển thị (impression) cho block hoặc highlight.

#### Request body

| Field        | Kiểu   | Bắt buộc | Mô tả                                    |
| ------------ | ------ | -------- | ---------------------------------------- |
| `articleId`  | number | Có       | ID bài viết được hiển thị                |
| `surface`    | string | Có       | `home_highlight`, `home_block`, `search` |
| `slot`       | string | Không    | Vị trí hiển thị, ví dụ `highlight_1`     |
| `sessionId`  | string | Có       | Session ẩn danh của người dùng           |
| `occurredAt` | string | Có       | Timestamp ISO-8601                       |
| `locale`     | string | Không    | Locale của client, mặc định `vi-VN`      |

#### Response body

| Field              | Kiểu   | Mô tả                     |
| ------------------ | ------ | ------------------------- |
| `data.telemetryId` | string | ID sự kiện telemetry      |
| `data.articleId`   | string | ID bài viết được ghi nhận |
| `data.eventType`   | string | `IMPRESSION`              |
| `data.surface`     | string | Bề mặt hiển thị           |
| `data.slot`        | string | Vị trí hiển thị (nếu có)  |
| `data.occurredAt`  | string | Timestamp ISO-8601 đã lưu |

### `POST /v1/telemetry/click`

Mục đích: Ghi nhận lượt click vào bài ở bề mặt hiển thị để tính CTR.

#### Request body

| Field        | Kiểu   | Bắt buộc | Mô tả                                    |
| ------------ | ------ | -------- | ---------------------------------------- |
| `articleId`  | number | Có       | ID bài viết được click                   |
| `surface`    | string | Có       | `home_highlight`, `home_block`, `search` |
| `slot`       | string | Không    | Vị trí hiển thị, ví dụ `highlight_1`     |
| `sessionId`  | string | Có       | Session ẩn danh của người dùng           |
| `occurredAt` | string | Có       | Timestamp ISO-8601                       |
| `locale`     | string | Không    | Locale của client, mặc định `vi-VN`      |

#### Response body

| Field              | Kiểu   | Mô tả                     |
| ------------------ | ------ | ------------------------- |
| `data.telemetryId` | string | ID sự kiện telemetry      |
| `data.articleId`   | string | ID bài viết được ghi nhận |
| `data.eventType`   | string | `CLICK`                   |
| `data.surface`     | string | Bề mặt hiển thị           |
| `data.slot`        | string | Vị trí hiển thị (nếu có)  |
| `data.occurredAt`  | string | Timestamp ISO-8601 đã lưu |

### `POST /v1/cms/articles/{id}/submit`

Mục đích: Chuyển bài viết từ trạng thái nháp sang chờ duyệt.

#### Request body

| Field  | Kiểu   | Bắt buộc | Validation    | Mô tả                 |
| ------ | ------ | -------- | ------------- | --------------------- |
| `note` | string | Không    | max 500 ký tự | Ghi chú khi gửi duyệt |

#### Side effects

- Cập nhật trạng thái bài thành `PENDING_REVIEW`.
- Ghi nhật ký audit với action `articles.submit_review`.

### `POST /v1/cms/articles/{id}/approve`

Mục đích: Biên tập viên duyệt bài viết trước khi xuất bản.

#### Request body

| Field  | Kiểu   | Bắt buộc | Validation    | Mô tả             |
| ------ | ------ | -------- | ------------- | ----------------- |
| `note` | string | Không    | max 500 ký tự | Ghi chú khi duyệt |

#### Side effects

- Cập nhật trạng thái bài thành `APPROVED`.
- Ghi nhật ký audit với action `articles.approve`.

### `POST /v1/cms/articles/{id}/reject`

Mục đích: Trả bài về cho tác giả chỉnh sửa khi chưa đạt yêu cầu biên tập.

#### Request body

| Field  | Kiểu   | Bắt buộc | Validation    | Mô tả               |
| ------ | ------ | -------- | ------------- | ------------------- |
| `note` | string | Không    | max 500 ký tự | Ghi chú khi trả bài |

#### Side effects

- Chỉ cho phép khi bài đang ở trạng thái `PENDING_REVIEW`.
- Cập nhật trạng thái về `DRAFT` và xóa `publishedAt` nếu có.
- Ghi nhật ký audit với action `articles.reject`.

### `POST /v1/cms/articles/{id}/publish`

Mục đích: Xuất bản bài viết và kích hoạt pipeline AI.

#### Request body

| Field       | Kiểu   | Bắt buộc | Validation    | Mô tả                     |
| ----------- | ------ | -------- | ------------- | ------------------------- |
| `publishAt` | string | Không    | ISO datetime  | Hẹn giờ hoặc publish ngay |
| `note`      | string | Không    | max 500 ký tự | Ghi chú biên tập          |

#### Side effects

- Cập nhật trạng thái bài thành `PUBLISHED`.
- Ghi nhật ký audit với action `articles.publish`.
- Enqueue job `ai.score.article` vào queue `ai-pipeline` để xử lý scoring/summarization bất đồng bộ.
- Cache highlights được làm mới khi job summary hoàn tất trong worker.

### `POST /v1/cms/articles/{id}/unpublish`

Mục đích: Gỡ bài đã xuất bản về trạng thái `APPROVED` để chỉnh sửa hoặc kiểm duyệt lại.

#### Request body

| Field  | Kiểu   | Bắt buộc | Validation    | Mô tả              |
| ------ | ------ | -------- | ------------- | ------------------ |
| `note` | string | Không    | max 500 ký tự | Ghi chú khi gỡ bài |

#### Side effects

- Chỉ cho phép khi bài đang ở trạng thái `PUBLISHED`.
- Cập nhật trạng thái về `APPROVED` và xóa `publishedAt`.
- Ghi nhật ký audit với action `articles.unpublish`.

### `GET /v1/cms/users`

Mục đích: Lấy danh sách người dùng CMS cùng các vai trò đang được gán.

#### Rule phân quyền

- Chỉ admin truy cập được endpoint này.

#### Response body

| Field              | Kiểu       | Mô tả                           |
| ------------------ | ---------- | ------------------------------- |
| `data[]`           | `object`   | Danh sách người dùng            |
| `data[].id`        | `string`   | ID người dùng                   |
| `data[].email`     | `string`   | Email đăng nhập                 |
| `data[].fullName`  | `string`   | Họ tên hiển thị                 |
| `data[].status`    | `string`   | Trạng thái tài khoản            |
| `data[].roleCodes` | `string[]` | Danh sách mã role               |
| `data[].roles`     | `object[]` | Danh sách role kèm tên hiển thị |

### `PATCH /v1/cms/users/{id}/roles`

Mục đích: Cập nhật danh sách role cho một người dùng CMS.

#### Request body

| Field       | Kiểu       | Bắt buộc | Validation  | Mô tả                  |
| ----------- | ---------- | -------- | ----------- | ---------------------- |
| `roleCodes` | `string[]` | Có       | 1-5 phần tử | Danh sách role cần gán |

#### Rule nghiệp vụ

- Chỉ admin được cập nhật role của người dùng khác.
- Không cho phép admin tự cập nhật role của chính mình qua endpoint này.
- Không cho phép hạ cấp admin cuối cùng của hệ thống.
- Ghi nhật ký audit với action `users.manage_roles`.

### `PATCH /v1/cms/users/{id}/status`

Mục đích: Cập nhật trạng thái tài khoản (`ACTIVE`, `SUSPENDED`, `INACTIVE`).

#### Request body

| Field    | Kiểu   | Bắt buộc | Validation                  | Mô tả                   |
| -------- | ------ | -------- | --------------------------- | ----------------------- |
| `status` | string | Có       | `ACTIVE/SUSPENDED/INACTIVE` | Trạng thái mới của user |
| `note`   | string | Không    | max 500 ký tự               | Ghi chú vận hành        |

#### Rule nghiệp vụ

- Chỉ admin được thao tác endpoint này.
- Không cho phép tự khóa chính tài khoản đang đăng nhập.
- Không cho phép khóa hoặc vô hiệu hóa admin active cuối cùng.
- Ghi nhật ký audit với action `users.update_status`.

### `GET /v1/cms/highlights`

Mục đích: Lấy danh sách highlight scores phục vụ quản trị nội dung nổi bật.

#### Query params

| Param             | Kiểu    | Bắt buộc | Validation   | Mô tả                             |
| ----------------- | ------- | -------- | ------------ | --------------------------------- |
| `page`            | number  | Không    | `>= 1`       | Trang hiện tại, mặc định `1`      |
| `pageSize`        | number  | Không    | `1..100`     | Số dòng mỗi trang, mặc định `20`  |
| `passedThreshold` | boolean | Không    | `true/false` | Lọc bài đang qua/ngưỡng highlight |

### `POST /v1/cms/highlights/articles/{articleId}/toggle`

Mục đích: Bật/tắt trạng thái ghim highlight thủ công theo bài viết.

#### Rule nghiệp vụ

- Yêu cầu quyền `highlights.manual_override`.
- Chỉ cho phép thao tác với bài ở trạng thái `PUBLISHED`.
- Nếu chưa có bản ghi highlight score, hệ thống sẽ tạo mới với điểm cao và sinh summary tạm để UI public hiển thị ngay.
- Ghi nhật ký audit với action `highlights.toggle`.

### `PATCH /v1/cms/highlights/{id}/override`

Mục đích: Ghi đè thủ công các thành phần điểm highlight.

#### Request body

| Field             | Kiểu    | Bắt buộc | Validation    | Mô tả                             |
| ----------------- | ------- | -------- | ------------- | --------------------------------- |
| `ruleScore`       | number  | Không    | `0..10`       | Điểm rule-based sau khi chỉnh tay |
| `aiScore`         | number  | Không    | `0..10`       | Điểm AI sau khi chỉnh tay         |
| `finalScore`      | number  | Không    | `0..10`       | Điểm tổng sau khi chỉnh tay       |
| `passedThreshold` | boolean | Không    | `true/false`  | Ghim hoặc bỏ ghim highlight       |
| `note`            | string  | Không    | max 500 ký tự | Ghi chú lý do override            |

#### Rule nghiệp vụ

- Yêu cầu quyền `highlights.manual_override`.
- Ít nhất một trường điểm hoặc cờ phải được gửi lên.
- Tự động gắn cờ `isManualOverride = true` và ghi audit `highlights.manual_override`.

### `GET /v1/cms/system-settings`

Mục đích: Đọc danh sách cấu hình môi trường nằm trong whitelist cho vận hành.

### `PATCH /v1/cms/system-settings`

Mục đích: Cập nhật cấu hình hệ thống theo whitelist được cho phép.

#### Rule nghiệp vụ

- Yêu cầu quyền `system.manage_env_settings`.
- Chỉ các key nằm trong danh sách cho phép mới được cập nhật.
- Có thể bật chế độ persist để ghi vào file env và luôn ghi audit `system_settings.update_env`.

## Danh sách mã lỗi chuẩn

| HTTP status | Error code                | Khi nào xảy ra                          |
| ----------- | ------------------------- | --------------------------------------- |
| `400`       | `VALIDATION_ERROR`        | Payload sai định dạng hoặc thiếu trường |
| `401`       | `UNAUTHORIZED`            | Chưa đăng nhập hoặc token hết hạn       |
| `403`       | `FORBIDDEN`               | Không đủ quyền                          |
| `403`       | `CSRF_INVALID`            | CSRF token thiếu, sai hoặc hết hạn      |
| `404`       | `RESOURCE_NOT_FOUND`      | Không tìm thấy tài nguyên               |
| `409`       | `CONFLICT_STATE`          | Trạng thái workflow không hợp lệ        |
| `422`       | `BUSINESS_RULE_VIOLATION` | Vi phạm quy tắc nghiệp vụ               |
| `413`       | `PAYLOAD_TOO_LARGE`       | File upload vượt giới hạn dung lượng    |
| `429`       | `RATE_LIMITED`            | Vượt quá ngưỡng truy cập                |
| `500`       | `INTERNAL_ERROR`          | Lỗi hệ thống                            |

## Webhook specs

Hiện tại chưa mở webhook ra bên ngoài. Nếu cần tích hợp hệ thống thứ ba trong tương lai, bổ sung mục này theo version API mới.

## Mermaid: Sequence đăng nhập và phân quyền

```mermaid
sequenceDiagram
  actor User as Người dùng CMS
    participant FE as Frontend
    participant API as NestJS API
    participant Auth as Auth Service
    participant RBAC as Roles Guard

  User->>FE: Nhập email và mật khẩu
    FE->>API: POST /v1/auth/login
  API->>Auth: Xác thực tài khoản
    Auth-->>API: Access token và permissions
    API-->>FE: Set HttpOnly cookie + user profile

    FE->>API: POST /v1/cms/articles/{id}/publish
  API->>RBAC: Kiểm tra quyền articles.publish
  RBAC-->>API: Cho phép với role editor+
    API-->>FE: 202 Accepted
```

## ✅ Checklist nghiệm thu

- [ ] Có đầy đủ thông tin base URL, auth, versioning và CORS.
- [ ] Bảng endpoint khớp với backend plan.
- [ ] Endpoint quan trọng có request/response và error spec.
- [ ] Có chuẩn envelope thống nhất cho success và error.
- [ ] Có bảng rate limit và mã lỗi chuẩn.

## 🔗 Tham chiếu

- [04-backend-plan.md](./04-backend-plan.md)
- [05-frontend-plan.md](./05-frontend-plan.md)
- [08-authorization-plan.md](./08-authorization-plan.md)
- [09-page-data-contract.md](./09-page-data-contract.md)
- [12-devops-deployment.md](./12-devops-deployment.md)

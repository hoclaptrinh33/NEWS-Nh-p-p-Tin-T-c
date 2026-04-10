# 09 - Page Data Contract

## 🎯 Mục tiêu

Tài liệu này định nghĩa page data contract cho kiến trúc Next.js + REST API của dự án Nhịp Đập Tin Tức.

**Loại Diátaxis chính:** Reference

**Đối tượng đọc:** Frontend Developer, Backend Developer, QA

## Phạm vi và nguyên tắc

- Dự án không dùng Inertia.js.
- Tên file cũ `inertia-props-spec` được coi là legacy alias và không còn dùng trong tài liệu mới.
- "Props" trong tài liệu này được hiểu là payload dữ liệu trả từ API hoặc dữ liệu SSR truyền vào page/component.
- Mọi response phải tuân thủ envelope chung để frontend render nhất quán.

## Shared props tương đương

| Tên trường     | Kiểu                      | Bắt buộc | Mô tả                               |
| -------------- | ------------------------- | -------- | ----------------------------------- |
| `requestId`    | `string`                  | Có       | Mã truy vết request                 |
| `serverTime`   | `string`                  | Có       | Thời gian server ISO-8601           |
| `locale`       | `string`                  | Có       | Ngôn ngữ hiện tại, mặc định `vi-VN` |
| `featureFlags` | `Record<string, boolean>` | Có       | Cờ bật tắt tính năng                |
| `authContext`  | `AuthContext \| null`     | Có       | Thông tin người dùng đăng nhập CMS  |
| `seoDefaults`  | `SeoDefaults`             | Có       | Metadata mặc định cho SEO           |

## Chuẩn response envelope

```json
{
  "success": true,
  "data": {},
  "meta": {
    "requestId": "5eb2befe-1474-4ad4-9356-f4567100e8d0",
    "serverTime": "2026-04-06T10:30:00Z"
  },
  "error": null
}
```

## Contract cho Public pages

### Trang chủ `/`

| Trường         | Kiểu              | Bắt buộc | Mô tả                            |
| -------------- | ----------------- | -------- | -------------------------------- |
| `blocks`       | `HomepageBlock[]` | Có       | Danh sách block chuyên mục       |
| `highlights`   | `HighlightItem[]` | Có       | 5-7 tin quan trọng               |
| `widgets`      | `WidgetMap`       | Có       | Weather, finance, stocks, crypto |
| `trendingTags` | `TagItem[]`       | Không    | Tag nổi bật trong ngày           |

### Trang bài chi tiết `/tin-tuc/[slug]`

| Trường          | Kiểu               | Bắt buộc | Mô tả                  |
| --------------- | ------------------ | -------- | ---------------------- |
| `article`       | `ArticleDetail`    | Có       | Nội dung bài hiện tại  |
| `relatedByTag`  | `ArticleCard[]`    | Có       | Bài liên quan theo tag |
| `breadcrumb`    | `BreadcrumbItem[]` | Có       | Chuỗi điều hướng       |
| `authorProfile` | `AuthorSummary`    | Không    | Thông tin tác giả      |

### Trang tìm kiếm `/tim-kiem`

| Trường       | Kiểu                | Bắt buộc | Mô tả               |
| ------------ | ------------------- | -------- | ------------------- |
| `query`      | `string`            | Có       | Từ khóa tìm kiếm    |
| `filters`    | `SearchFilterState` | Có       | Bộ lọc hiện hành    |
| `results`    | `ArticleCard[]`     | Có       | Danh sách kết quả   |
| `pagination` | `PaginationMeta`    | Có       | Metadata phân trang |

## Contract cho Admin pages

### Dashboard `/cms/dashboard`

| Trường         | Kiểu              | Bắt buộc | Mô tả                            |
| -------------- | ----------------- | -------- | -------------------------------- |
| `summaryCards` | `DashboardCard[]` | Có       | Tổng số bài, chờ duyệt, xuất bản |
| `reviewQueue`  | `ReviewItem[]`    | Có       | Danh sách bài cần duyệt          |
| `alerts`       | `SystemAlert[]`   | Không    | Cảnh báo vận hành                |

### Danh sách bài `/cms/articles`

| Trường       | Kiểu                | Bắt buộc | Mô tả                          |
| ------------ | ------------------- | -------- | ------------------------------ |
| `rows`       | `ArticleRow[]`      | Có       | Danh sách bài theo filter      |
| `filters`    | `CmsArticleFilters` | Có       | Trạng thái, tác giả, thời gian |
| `pagination` | `PaginationMeta`    | Có       | Metadata phân trang            |

### Chỉnh sửa bài `/cms/articles/[id]/edit`

| Trường                | Kiểu                  | Bắt buộc | Mô tả                        |
| --------------------- | --------------------- | -------- | ---------------------------- |
| `articleDraft`        | `ArticleDraft`        | Có       | Dữ liệu nháp hiện tại        |
| `categoryTree`        | `CategoryNode[]`      | Có       | Cây danh mục để gắn bài      |
| `tagSuggestions`      | `TagItem[]`           | Không    | Gợi ý tag theo ngữ cảnh      |
| `mediaLibrary`        | `MediaAsset[]`        | Không    | Danh sách media gần đây      |
| `workflowPermissions` | `WorkflowPermissions` | Có       | Quyền submit/approve/publish |

## Trạng thái loading, empty, error, fallback

| Trạng thái | Quy tắc hiển thị                                       |
| ---------- | ------------------------------------------------------ |
| `loading`  | Dùng skeleton tương ứng từng block hoặc bảng dữ liệu   |
| `empty`    | Hiển thị empty state có CTA cụ thể                     |
| `error`    | Hiển thị thông báo có `requestId` để hỗ trợ truy vết   |
| `fallback` | Với widget và highlights, dùng snapshot cache gần nhất |

## Pagination format

```json
{
  "page": 1,
  "pageSize": 20,
  "totalItems": 325,
  "totalPages": 17,
  "hasNext": true,
  "hasPrev": false
}
```

## Flash messages và notification format

```json
{
  "type": "success",
  "code": "ARTICLE_PUBLISHED",
  "message": "Bài viết đã được xuất bản thành công",
  "durationMs": 3500
}
```

## Mẫu TypeScript interfaces

```ts
export type ApiEnvelope<T> = {
  success: boolean;
  data: T | null;
  meta: {
    requestId: string;
    serverTime: string;
  };
  error: {
    code: string;
    message: string;
    details?: unknown;
  } | null;
};

export type PaginationMeta = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
};
```

## ✅ Checklist nghiệm thu

- [ ] Đã làm rõ ngữ nghĩa page data contract cho dự án Next.js không dùng Inertia.
- [ ] Có shared contract và envelope chuẩn dùng chung.
- [ ] Có contract cho public pages và admin pages.
- [ ] Có format thống nhất cho pagination và notification.
- [ ] Đã liên kết với backend plan và API reference.

## 🔗 Tham chiếu

- [04-backend-plan.md](./04-backend-plan.md)
- [05-frontend-plan.md](./05-frontend-plan.md)
- [10-api-reference.md](./10-api-reference.md)
- [11-testing-strategy.md](./11-testing-strategy.md)
- [14-glossary-conventions.md](./14-glossary-conventions.md)

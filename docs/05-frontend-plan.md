# 05 - Kế hoạch frontend

## 🎯 Mục tiêu

Tài liệu này mô tả kiến trúc frontend cho cổng độc giả và màn hình quản trị của Nhịp Đập Tin Tức, bao gồm cấu trúc trang, component map, chiến lược render, dữ liệu và hiệu năng.

**Loại Diátaxis chính:** Explanation

**Loại Diátaxis phụ:** Reference

**Đối tượng đọc:** Frontend Developer, UX Designer, QA, Tech Lead

## Kiến trúc frontend tổng quan

- Framework: Next.js (App Router) + React.
- Styling: Tailwind CSS với design tokens nhất quán.
- Data fetching: SSR cho trang độc giả chính, SWR cho dữ liệu cập nhật định kỳ.
- Mục tiêu trải nghiệm: tải nhanh, dễ quét thông tin, ưu tiên nội dung quan trọng.

## Cấu trúc thư mục đề xuất

```text
apps/web/
  src/
    app/
      (public)/
        page.tsx
        tin-tuc/[slug]/page.tsx
        tim-kiem/page.tsx
      (cms)/
        cms/dashboard/page.tsx
        cms/articles/page.tsx
        cms/articles/[id]/edit/page.tsx
      api/
    components/
      layout/
      news/
      widgets/
      highlights/
      cms/
      common/
    features/
      homepage/
      article/
      search/
      editorial/
      auth/
    lib/
      api-client.ts
      swr-config.ts
      seo.ts
    styles/
      globals.css
      tokens.css
```

## Danh sách pages chính

### Public pages

| Path                 | Component chính     | Render mode         | Mô tả                                        |
| -------------------- | ------------------- | ------------------- | -------------------------------------------- |
| `/`                  | `HomepagePage`      | SSR + revalidate    | Trang chủ block-based + highlights + widgets |
| `/tin-tuc/[slug]`    | `ArticleDetailPage` | SSR                 | Trang đọc chi tiết bài viết                  |
| `/tim-kiem`          | `SearchPage`        | SSR + client filter | Tìm kiếm theo từ khóa, thời gian, danh mục   |
| `/chuyen-muc/[slug]` | `CategoryPage`      | SSR                 | Danh sách bài theo chuyên mục                |
| `/tag/[slug]`        | `TagPage`           | SSR                 | Danh sách bài theo tag định vị               |

### Admin pages

| Path                      | Component chính      | Auth    | Mô tả                               |
| ------------------------- | -------------------- | ------- | ----------------------------------- |
| `/cms/dashboard`          | `CmsDashboardPage`   | Writer+ | Tổng quan hoạt động biên tập        |
| `/cms/articles`           | `ArticleListPage`    | Writer+ | Danh sách bài viết theo trạng thái  |
| `/cms/articles/new`       | `ArticleCreatePage`  | Writer+ | Tạo bài viết mới                    |
| `/cms/articles/[id]/edit` | `ArticleEditPage`    | Writer+ | Chỉnh sửa và gắn category/tag/media |
| `/cms/review`             | `ReviewQueuePage`    | Editor+ | Hàng đợi bài chờ duyệt              |
| `/cms/media`              | `MediaLibraryPage`   | Writer+ | Quản lý thư viện media              |
| `/cms/users`              | `UserManagementPage` | Admin   | Quản lý người dùng và role          |

## Layout hierarchy

| Layout                | Áp dụng cho             | Trách nhiệm                                  |
| --------------------- | ----------------------- | -------------------------------------------- |
| `PublicRootLayout`    | Toàn bộ route public    | Header, Mega Menu, footer, SEO base          |
| `PublicArticleLayout` | Trang bài chi tiết      | Vùng nội dung đọc, bài liên quan, sticky TOC |
| `CmsRootLayout`       | Toàn bộ route `/cms/*`  | Sidebar quản trị, topbar, quyền truy cập     |
| `CmsEditorLayout`     | Trang soạn bài và duyệt | Toolbar biên tập, autosave trạng thái        |

## Component map và design system

### Component map

| Nhóm       | Component                                          | Vai trò                                      |
| ---------- | -------------------------------------------------- | -------------------------------------------- |
| Navigation | `MegaMenu`, `CategoryTabs`, `Breadcrumbs`          | Điều hướng chuyên mục đa tầng                |
| Homepage   | `NewsBlock`, `HighlightPanel`, `WidgetRail`        | Render block nội dung và điểm tin quan trọng |
| Article    | `ArticleBody`, `ArticleMeta`, `RelatedArticles`    | Trình bày bài chi tiết                       |
| Search     | `SearchBar`, `FilterPanel`, `ResultList`           | Tìm và lọc bài                               |
| CMS        | `RichTextEditor`, `WorkflowStepper`, `MediaPicker` | Hỗ trợ luồng biên tập nội dung               |
| Shared     | `EmptyState`, `ErrorState`, `LoadingSkeleton`      | Trạng thái hệ thống thống nhất               |

### Chính sách theme và design tokens

#### Yêu cầu UI bắt buộc: 2 giao diện sáng và tối

- Bắt buộc có 2 theme rõ ràng: `light` và `dark`, người dùng chuyển đổi trực tiếp bằng nút toggle.
- Lần truy cập đầu: tự nhận theo `prefers-color-scheme`, các lần sau lưu lựa chọn vào local storage hoặc cookie.
- Tránh dùng nền trắng tuyệt đối (`#FFFFFF`) cho toàn trang trong theme sáng và nền đen tuyệt đối (`#000000`) trong theme tối để giảm mỏi mắt khi đọc lâu.
- Mọi thành phần đọc dài (trang bài chi tiết, block highlights, widget) phải dùng cặp màu nền/chữ có độ tương phản tốt nhưng độ chói vừa phải.

#### Design tokens theo 2 giao diện

| Token                    | Light theme                    | Dark theme                     | Mục đích                       |
| ------------------------ | ------------------------------ | ------------------------------ | ------------------------------ |
| `--color-bg`             | `#F6F8FB`                      | `#0F141B`                      | Nền tổng thể trang             |
| `--color-surface`        | `#FFFFFF`                      | `#171E27`                      | Nền card và block nội dung     |
| `--color-surface-soft`   | `#EEF2F7`                      | `#1E2833`                      | Nền phụ cho widget và filter   |
| `--color-text-primary`   | `#1F2937`                      | `#E6EDF3`                      | Màu chữ chính                  |
| `--color-text-secondary` | `#4B5563`                      | `#B3C0CE`                      | Màu chữ phụ                    |
| `--color-primary`        | `#0D3B66`                      | `#78A6D8`                      | Điều hướng và CTA              |
| `--color-link`           | `#0A58CA`                      | `#8CBFFF`                      | Liên kết trong bài viết        |
| `--color-accent`         | `#F2C14E`                      | `#D9A441`                      | Điểm nhấn highlights           |
| `--color-danger`         | `#C1121F`                      | `#FF6B6B`                      | Cảnh báo và thao tác nguy hiểm |
| `--space-unit`           | `8px`                          | `8px`                          | Lưới spacing cơ sở             |
| `--radius-card`          | `14px`                         | `14px`                         | Bo góc card nội dung           |
| `--font-heading`         | `"Merriweather", serif`        | `"Merriweather", serif`        | Tiêu đề tin tức                |
| `--font-body`            | `"Be Vietnam Pro", sans-serif` | `"Be Vietnam Pro", sans-serif` | Nội dung và UI                 |

#### Quy tắc chống mỏi mắt khi đọc lâu

- Cường độ tương phản văn bản chính duy trì trong vùng đọc thoải mái, tránh tổ hợp màu gắt ở vùng nội dung dài.
- Khoảng cách dòng tối thiểu `1.6` cho nội dung bài viết, chiều rộng cột đọc tối ưu 65-80 ký tự mỗi dòng.
- Giảm ánh sáng xanh ở theme tối bằng cách ưu tiên tông xanh xám trầm, không dùng neon.
- Animation chuyển theme ngắn, mượt (`120ms-180ms`) và không gây nhấp nháy toàn trang.
- Ảnh và infographic cần áp dụng lớp phủ nhẹ theo theme để hạn chế chói ở nền sáng/tối cực đoan.

### Frontend Localization Guardrails

- Toàn bộ nội dung hiển thị cho người dùng (copy, label, placeholder, validation message) phải sử dụng tiếng Việt có dấu đầy đủ (ví dụ: "Đăng nhập", không phải "Dang nhap"). 
- Nghiêm cấm việc ship các chuỗi tiếng Việt dạng ASCII-only lên giao diện nhằm đảm bảo tính chuyên nghiệp.

## Chiến lược state và data fetching

- SSR fetch cho các route cần SEO: trang chủ, bài chi tiết, chuyên mục.
- SWR polling nhẹ cho widget thời gian thực và khối highlights.
- Prefetch route cho nhóm link thường xuyên truy cập.
- API client chuẩn hóa envelope dữ liệu để đồng bộ với [09-page-data-contract.md](./09-page-data-contract.md).

## Accessibility checklist

| Hạng mục            | Mục tiêu                                              |
| ------------------- | ----------------------------------------------------- |
| WCAG                | Đạt tối thiểu WCAG 2.1 AA cho trang public            |
| Keyboard navigation | Điều hướng đầy đủ bằng bàn phím cho menu, form, modal |
| ARIA labels         | Gắn nhãn ARIA cho controls và landmark chính          |
| Color contrast      | Tỷ lệ tương phản tối thiểu 4.5:1 cho nội dung văn bản |
| Screen reader       | Kiểm thử bằng NVDA hoặc VoiceOver cho luồng đọc bài   |
| Theme consistency   | Mọi component có biến thể light/dark nhất quán        |

## Responsive strategy

| Breakpoint   | Mục tiêu giao diện                                |
| ------------ | ------------------------------------------------- |
| `<640px`     | Ưu tiên mobile, block xếp dọc, menu thu gọn       |
| `640-1023px` | Tablet, 2 cột cho block chính                     |
| `>=1024px`   | Desktop, nhiều block song song, mega menu đầy đủ  |
| `>=1536px`   | Large desktop, tăng mật độ thông tin có kiểm soát |

## Performance budget

| Metric                 | Ngưỡng mục tiêu                   |
| ---------------------- | --------------------------------- |
| LCP                    | <= 2.5 giây                       |
| CLS                    | <= 0.1                            |
| INP                    | <= 200ms                          |
| JavaScript tải ban đầu | <= 250KB gzip cho route trang chủ |
| Ảnh hero               | <= 180KB định dạng WebP/AVIF      |

## Image và asset strategy

- Dùng `next/image` với kích thước responsive theo breakpoint.
- Ảnh bài viết lưu nhiều biến thể để tối ưu tải theo thiết bị.
- Tài nguyên tĩnh fingerprint theo hash để tận dụng CDN cache dài hạn.
- Lazy load cho ảnh ngoài viewport và widget phụ.

## Mermaid: Navigation flow

```mermaid
flowchart TD
    Home["Trang chủ"] --> Category["Chọn chuyên mục"]
    Home --> Highlight["Mở Điểm tin Quan trọng"]
    Home --> Search["Nhập từ khóa tìm kiếm"]
    Category --> Article["Đọc bài chi tiết"]
    Highlight --> Article
    Search --> Result["Danh sách kết quả"]
    Result --> Article
    Article --> Related["Bài liên quan theo tag"]
```

## ✅ Checklist nghiệm thu

- [ ] Có danh sách đầy đủ page public và admin.
- [ ] Có layout hierarchy rõ ràng cho từng nhóm route.
- [ ] Design system có token nền tảng và component map.
- [ ] Có 2 giao diện sáng/tối rõ ràng, có toggle và lưu trạng thái người dùng.
- [ ] Bảng màu và kiểu chữ đáp ứng mục tiêu đọc lâu không mỏi mắt.
- [ ] Có chiến lược render, data fetching và performance budget.
- [ ] Có checklist accessibility và responsive breakpoints.

## 🔗 Tham chiếu

- [01-project-overview.md](./01-project-overview.md)
- [02-architecture.md](./02-architecture.md)
- [04-backend-plan.md](./04-backend-plan.md)
- [08-authorization-plan.md](./08-authorization-plan.md)
- [09-page-data-contract.md](./09-page-data-contract.md)
- [10-api-reference.md](./10-api-reference.md)

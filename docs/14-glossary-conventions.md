# 14 - Glossary và quy ước dự án

## 🎯 Mục tiêu

Tài liệu này là điểm tra cứu chuẩn cho thuật ngữ, quy ước coding và workflow cộng tác của dự án Nhịp Đập Tin Tức.

**Loại Diátaxis chính:** Reference

**Đối tượng đọc:** Toàn bộ thành viên kỹ thuật

## Glossary thuật ngữ

| Thuật ngữ                 | Viết tắt | Định nghĩa                                                    | Ví dụ sử dụng                            |
| ------------------------- | -------- | ------------------------------------------------------------- | ---------------------------------------- |
| Content Management System | CMS      | Hệ thống quản lý nội dung biên tập                            | "Editor thao tác trong CMS"              |
| Hybrid Scoring            | HS       | Chấm điểm mức độ quan trọng theo Rule 70% + AI 30%            | "Bài có HS >= 8 vào danh sách highlight" |
| Highlight News            | HN       | Nhóm tin quan trọng hiển thị trung tâm trang chủ              | "Render 5-7 HN mỗi ngày"                 |
| Role-based Access Control | RBAC     | Phân quyền theo vai trò người dùng                            | "Writer không có quyền publish"          |
| Draft                     | DRAFT    | Trạng thái bài viết đang soạn                                 | "Bài mới tạo ở DRAFT"                    |
| Pending Review            | PENDING  | Trạng thái chờ biên tập viên duyệt                            | "Editor nhận bài ở PENDING"              |
| Published                 | PUB      | Trạng thái đã xuất bản                                        | "Frontend chỉ hiển thị PUB"              |
| Cache-first               | CF       | Luồng đọc ưu tiên cache, fallback database khi cache miss     | "API đọc block dùng CF"                  |
| Home Layout Version       | HLV      | Version key cho payload trang chủ `home:blocks:{locale}:v{n}` | "Tăng HLV khi đổi logic gom block"       |
| Category Tree Version     | CTV      | Version key cho cache cây danh mục `category:tree:v{n}`       | "Tăng CTV khi chỉnh cây chuyên mục"      |
| Click-through Rate        | CTR      | Tỷ lệ click trên tổng impression của cùng bề mặt hiển thị     | "CTR highlights >= 18%"                  |
| Time To First Byte        | TTFB     | Thời gian nhận byte đầu tiên từ server                        | "Theo dõi TTFB trang chủ"                |
| Service Level Objective   | SLO      | Mục tiêu chất lượng dịch vụ                                   | "SLO uptime 99.9%"                       |

## Coding conventions

### Quy tắc đặt tên

| Thành phần      | Quy ước             | Ví dụ                          |
| --------------- | ------------------- | ------------------------------ |
| File TypeScript | kebab-case          | `highlight-scoring.service.ts` |
| Class           | PascalCase          | `HighlightScoringService`      |
| Hàm/biến        | camelCase           | `calculateHybridScore`         |
| Hằng số         | UPPER_SNAKE_CASE    | `HIGHLIGHT_SCORE_THRESHOLD`    |
| Bảng PostgreSQL | snake_case số nhiều | `news_articles`                |
| Cột khóa ngoại  | snake_case `_id`    | `author_id`                    |
| Redis key       | namespace:entity:id | `news:highlight:2026-04-06`    |

### Quy tắc style

- Frontend dùng ESLint + Prettier cho TypeScript/React.
- Backend dùng ESLint + Prettier cho NestJS.
- Tránh viết hàm dài vượt 80 dòng nếu không có lý do rõ ràng.
- Ưu tiên tên hàm, biến bám sát ngữ nghĩa nghiệp vụ báo điện tử.
- Comment chỉ dùng để giải thích quyết định hoặc logic không hiển nhiên.

### Quy tắc comment và Frontend Localization

- Mô tả lý do, không mô tả điều hiển nhiên.
- Comment tiếng Việt đầy đủ dấu cho phần nghiệp vụ; thuật ngữ kỹ thuật giữ tiếng Anh.
- Không để TODO mơ hồ; TODO phải có bối cảnh và điều kiện hoàn tất.
- **Frontend Localization Guardrails**: Toàn bộ chữ hiển thị cho người dùng trên frontend và nội dung văn bản nói chung phải là tiếng Việt có dấu đầy đủ. Cấm sử dụng tiếng Việt không dấu (ASCII-only) trên UI.

## Git workflow

### Branching strategy

- Mô hình: Trunk-based với nhánh ngắn hạn theo tính năng.
- Nhánh mặc định: `main`.
- Nhánh triển khai kiểm thử tích hợp: `staging`.

### Quy tắc đặt tên branch

| Loại nhánh | Format                          | Ví dụ                        |
| ---------- | ------------------------------- | ---------------------------- |
| Feature    | `feature/<module>-<short-name>` | `feature/editorial-workflow` |
| Bugfix     | `fix/<module>-<short-name>`     | `fix/cache-miss-fallback`    |
| Hotfix     | `hotfix/<scope>-<short-name>`   | `hotfix/auth-cookie-expiry`  |
| Chore      | `chore/<scope>-<short-name>`    | `chore/update-ci-cache`      |

### Commit message format

- Tuân thủ Conventional Commits.
- Mẫu: `<type>(<scope>): <mô tả ngắn>`.

```text
feat(ai): thêm worker tóm tắt highlight theo batch
fix(api): xử lý fallback PostgreSQL khi Redis miss
docs(architecture): cập nhật C4 container diagram
```

### Quy trình PR

1. Rebase nhánh làm việc với `main` mới nhất.
2. Mở Pull Request kèm mô tả bối cảnh, thay đổi và rủi ro.
3. Bắt buộc pass lint, test, build và security scan.
4. Cần tối thiểu 1 approval từ reviewer phù hợp domain.
5. Merge bằng squash để giữ lịch sử gọn.

## Mermaid: Git workflow

```mermaid
flowchart LR
    Start["Bắt đầu từ main"] --> Branch["Tạo nhánh feature/fix"]
    Branch --> Commit["Commit theo Conventional Commits"]
    Commit --> PR["Mở Pull Request"]
    PR --> CI["CI: lint, test, build, scan"]
    CI --> Review["Code review"]
    Review --> Merge["Squash merge vào main"]
    Merge --> Deploy["Deploy staging hoặc production"]
```

## Folder structure overview

```text
News/
  apps/
    web/                 # Next.js frontend cho độc giả và một phần admin UI
    cms-api/             # NestJS backend API và auth
    workers/             # BullMQ workers + cron jobs AI
  packages/
    shared-types/        # Kiểu dữ liệu dùng chung FE/BE
    ui/                  # Shared UI components
  infra/
    docker/              # Dockerfile, compose, scripts hạ tầng
  docs/                  # Bộ tài liệu dự án
```

Chi tiết module backend và frontend xem tại [04-backend-plan.md](./04-backend-plan.md) và [05-frontend-plan.md](./05-frontend-plan.md).

## Versioning convention

- Áp dụng Semantic Versioning: `MAJOR.MINOR.PATCH`.
- Quy ước bản phát hành đầu tiên: `0.1.0` cho MVP nội bộ.
- Tăng MAJOR khi có breaking change ở API contract hoặc schema lớn.

## Quy tắc cập nhật tài liệu

- Bắt buộc cập nhật docs trong cùng Pull Request khi có thay đổi kiến trúc, schema, API, auth, pipeline.
- Nếu thay đổi impact nhiều file, cập nhật [15-changelog.md](./15-changelog.md) trước khi merge.
- Mọi file docs phải giữ tiếng Việt đầy đủ dấu và liên kết chéo hợp lệ.

## ✅ Checklist nghiệm thu

- [ ] Glossary bao phủ đủ thuật ngữ xuất hiện trong bộ docs.
- [ ] Quy tắc đặt tên phản ánh ngữ nghĩa nghiệp vụ báo điện tử.
- [ ] Git workflow rõ ràng từ branch đến merge.
- [ ] Có ví dụ commit message đúng chuẩn.
- [ ] Đã liên kết sang backend/frontend plan và changelog.

## 🔗 Tham chiếu

- [01-project-overview.md](./01-project-overview.md)
- [04-backend-plan.md](./04-backend-plan.md)
- [05-frontend-plan.md](./05-frontend-plan.md)
- [12-devops-deployment.md](./12-devops-deployment.md)
- [15-changelog.md](./15-changelog.md)

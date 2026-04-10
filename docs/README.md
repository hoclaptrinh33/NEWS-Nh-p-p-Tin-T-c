# README - Bộ tài liệu dự án Nhịp Đập Tin Tức

## 🎯 Mục tiêu

README này là cổng vào của bộ docs, giúp mọi vai trò trong dự án biết đọc tài liệu theo đúng thứ tự, đúng mục tiêu và đúng ngữ cảnh công việc.

**Loại Diátaxis chính:** Explanation

**Loại Diátaxis phụ:** Reference

**Trạng thái:** Active

**Phiên bản docs:** `0.1.0`

**Ngày cập nhật:** `2026-04-06`

## Tóm tắt dự án

Nhịp Đập Tin Tức là hệ thống News CMS gồm cổng độc giả tốc độ cao và khu vực quản trị biên tập nội bộ. Kiến trúc được thiết kế theo nguyên tắc cache-first cho luồng đọc, fallback PostgreSQL khi cache miss, đồng thời tách pipeline AI ra tác vụ nền để không làm chậm trải nghiệm người dùng.

Bộ tài liệu này chuẩn hóa toàn bộ phạm vi từ nghiệp vụ, kiến trúc, dữ liệu, backend, frontend, phân quyền, API, testing, DevOps, setup môi trường đến changelog, nhằm bảo đảm developer mới có thể onboard trong khoảng 30 phút.

## Stack kỹ thuật chính

| Layer               | Stack                                            |
| ------------------- | ------------------------------------------------ |
| Frontend            | Next.js, React, Tailwind CSS, SWR                |
| Backend             | NestJS, BullMQ                                   |
| Database            | PostgreSQL                                       |
| Cache/Queue backend | Redis                                            |
| AI Engine           | Ollama với model GGUF `gemma4:e4b` (Gemma 4 E4B) |
| Triển khai          | Docker Compose trên VPS                          |
| CI/CD               | GitHub Actions                                   |

## Bản đồ tài liệu (đủ 17 file)

| File                                                         | Vai trò                                   | Diátaxis                |
| ------------------------------------------------------------ | ----------------------------------------- | ----------------------- |
| [01-project-overview.md](./01-project-overview.md)           | Bối cảnh nghiệp vụ, persona, scope, KPI   | Explanation             |
| [02-architecture.md](./02-architecture.md)                   | Kiến trúc tổng thể, C4, ADR               | Explanation             |
| [03-database-schema.md](./03-database-schema.md)             | Schema, ERD, index, migration             | Reference               |
| [04-backend-plan.md](./04-backend-plan.md)                   | Module backend, guards, cache, jobs       | Explanation + Reference |
| [05-frontend-plan.md](./05-frontend-plan.md)                 | Pages, layout, design system, performance | Explanation + Reference |
| [06-implementation-phases.md](./06-implementation-phases.md) | Lộ trình triển khai theo phase            | How-to                  |
| [07-advanced-features.md](./07-advanced-features.md)         | Tính năng mở rộng sau MVP                 | Explanation             |
| [08-authorization-plan.md](./08-authorization-plan.md)       | Ma trận role-action-resource, policy      | Reference               |
| [09-page-data-contract.md](./09-page-data-contract.md)       | Page data contract cho Next.js API        | Reference               |
| [10-api-reference.md](./10-api-reference.md)                 | API nội bộ, request/response spec         | Reference               |
| [11-testing-strategy.md](./11-testing-strategy.md)           | Testing pyramid, coverage, CI tests       | How-to + Explanation    |
| [12-devops-deployment.md](./12-devops-deployment.md)         | Hạ tầng, CI/CD, deploy, rollback          | How-to + Reference      |
| [13-environment-setup.md](./13-environment-setup.md)         | Hướng dẫn setup môi trường step-by-step   | Tutorial                |
| [14-glossary-conventions.md](./14-glossary-conventions.md)   | Thuật ngữ, coding standards, git workflow | Reference               |
| [15-changelog.md](./15-changelog.md)                         | Lịch sử thay đổi theo version             | Reference               |
| [16-business-workflows.md](./16-business-workflows.md)       | Sơ đồ UML (Use Case, Activity, State...)  | Reference               |

## Thứ tự đọc theo vai trò

### Developer mới

1. [13-environment-setup.md](./13-environment-setup.md)
2. [README.md](./README.md)
3. [01-project-overview.md](./01-project-overview.md)
4. [02-architecture.md](./02-architecture.md)
5. [04-backend-plan.md](./04-backend-plan.md) hoặc [05-frontend-plan.md](./05-frontend-plan.md) theo vai trò

### Tech Lead hoặc Architect

1. [01-project-overview.md](./01-project-overview.md)
2. [02-architecture.md](./02-architecture.md)
3. [03-database-schema.md](./03-database-schema.md)
4. [06-implementation-phases.md](./06-implementation-phases.md)
5. [12-devops-deployment.md](./12-devops-deployment.md)

### DevOps hoặc SRE

1. [13-environment-setup.md](./13-environment-setup.md)
2. [12-devops-deployment.md](./12-devops-deployment.md)
3. [11-testing-strategy.md](./11-testing-strategy.md)
4. [15-changelog.md](./15-changelog.md)

## Giả định chính đang áp dụng

- Workspace hiện tại chưa chứa source code ứng dụng, nên profile kỹ thuật được khóa theo yêu cầu đã xác nhận trong đề bài.
- API ở pha hiện tại là internal API, chưa public cho bên thứ ba.
- Dự án áp dụng bắt buộc Hybrid Scoring với tỷ lệ Rule-based 70% và AI-based 30%.
- AI summarization chỉ chạy qua background jobs, không xử lý đồng bộ theo request độc giả.

## Nội dung chính trong bộ docs

- Mô hình kiến trúc C4 đầy đủ theo System Context và Container.
- ERD cùng chiến lược migration/index cho PostgreSQL.
- Kế hoạch backend/frontend đồng bộ API contract và phân quyền.
- Pipeline kiểm thử, triển khai, rollback và giám sát vận hành.
- Hướng dẫn setup môi trường giúp onboarding nhanh.

## Quy tắc bảo trì tài liệu

- Khi thay đổi kiến trúc, API, schema, RBAC hoặc pipeline, cập nhật docs trong cùng Pull Request.
- Nếu thay đổi ảnh hưởng hành vi hệ thống, cập nhật [15-changelog.md](./15-changelog.md).
- Mọi thay đổi thuật ngữ hoặc chuẩn coding cập nhật tại [14-glossary-conventions.md](./14-glossary-conventions.md).

## ✅ Checklist nghiệm thu

- [ ] README có liên kết đến đầy đủ 16 file còn lại.
- [ ] Có hướng dẫn đọc theo vai trò.
- [ ] Có tóm tắt stack và giả định chính.
- [ ] Có quy tắc cập nhật docs-as-code.
- [ ] Nội dung nhất quán với toàn bộ tài liệu liên quan.

## 🔗 Tham chiếu

- [01-project-overview.md](./01-project-overview.md)
- [02-architecture.md](./02-architecture.md)
- [03-database-schema.md](./03-database-schema.md)
- [04-backend-plan.md](./04-backend-plan.md)
- [05-frontend-plan.md](./05-frontend-plan.md)
- [06-implementation-phases.md](./06-implementation-phases.md)
- [07-advanced-features.md](./07-advanced-features.md)
- [08-authorization-plan.md](./08-authorization-plan.md)
- [09-page-data-contract.md](./09-page-data-contract.md)
- [10-api-reference.md](./10-api-reference.md)
- [11-testing-strategy.md](./11-testing-strategy.md)
- [12-devops-deployment.md](./12-devops-deployment.md)
- [13-environment-setup.md](./13-environment-setup.md)
- [14-glossary-conventions.md](./14-glossary-conventions.md)
- [15-changelog.md](./15-changelog.md)
- [16-business-workflows.md](./16-business-workflows.md)

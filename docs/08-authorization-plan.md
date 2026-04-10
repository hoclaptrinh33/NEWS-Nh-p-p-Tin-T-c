# 08 - Kế hoạch phân quyền

## 🎯 Mục tiêu

Tài liệu này đặc tả đầy đủ mô hình phân quyền Role-based Access Control cho hệ thống Nhịp Đập Tin Tức, bao gồm ma trận role-action-resource, policy mapping, audit và quy trình nâng quyền.

**Loại Diátaxis chính:** Reference

**Đối tượng đọc:** Backend Developer, QA, Security Reviewer, Tech Lead

## Danh sách roles

| Role          | Mô tả                         | Phạm vi chính                                   |
| ------------- | ----------------------------- | ----------------------------------------------- |
| `guest`       | Người dùng chưa đăng nhập     | Chỉ đọc nội dung public                         |
| `writer`      | Tác giả nội bộ                | Tạo và chỉnh sửa bài của mình                   |
| `editor`      | Biên tập viên                 | Duyệt, sửa và xuất bản nội dung                 |
| `admin`       | Quản trị viên                 | Quản lý toàn bộ người dùng, quyền và hệ thống   |

## Default role

- Tài khoản mới trong CMS mặc định là `writer`.
- Không cấp trực tiếp `admin` khi tạo tài khoản.

## Ma trận role-action-resource

| Resource     | Action                | guest | writer | editor | admin |
| ------------ | --------------------- | ----: | -----: | -----: | ----: |
| `articles`   | `read_public`         |    ✅ |     ✅ |     ✅ |    ✅ |
| `articles`   | `create`              |    ❌ |     ✅ |     ✅ |    ✅ |
| `articles`   | `update_own`          |    ❌ |     ✅ |     ✅ |    ✅ |
| `articles`   | `update_any`          |    ❌ |     ❌ |     ✅ |    ✅ |
| `articles`   | `submit_review`       |    ❌ |     ✅ |     ✅ |    ✅ |
| `articles`   | `approve`             |    ❌ |     ❌ |     ✅ |    ✅ |
| `articles`   | `publish`             |    ❌ |     ❌ |     ✅ |    ✅ |
| `articles`   | `unpublish`           |    ❌ |     ❌ |     ✅ |    ✅ |
| `articles`   | `delete`              |    ❌ |     ❌ |     ❌ |    ✅ |
| `categories` | `read`                |    ✅ |     ✅ |     ✅ |    ✅ |
| `categories` | `manage`              |    ❌ |     ❌ |     ✅ |    ✅ |
| `tags`       | `read`                |    ✅ |     ✅ |     ✅ |    ✅ |
| `tags`       | `manage`              |    ❌ |     ✅ |     ✅ |    ✅ |
| `media`      | `upload`              |    ❌ |     ✅ |     ✅ |    ✅ |
| `media`      | `delete`              |    ❌ |     ❌ |     ✅ |    ✅ |
| `users`      | `read`                |    ❌ |     ❌ |     ❌ |    ✅ |
| `users`      | `manage_roles`        |    ❌ |     ❌ |     ❌ |    ✅ |
| `system`     | `view_audit_logs`     |    ❌ |     ❌ |     ❌ |    ✅ |
| `system`     | `manage_env_settings` |    ❌ |     ❌ |     ❌ |    ✅ |
| `highlights` | `manual_override`     |    ❌ |     ❌ |     ✅ |    ✅ |

## Policy mapping 1:1 với code

| Policy key                   | Guard/Decorator                                    | Rule                         |
| ---------------------------- | -------------------------------------------------- | ---------------------------- |
| `articles.create`            | `@RequirePermission('articles.create')`            | Writer trở lên               |
| `articles.update_own`        | `@RequirePermission('articles.update_own')` + service ownership check | Writer chỉ đọc/sửa bài của mình  |
| `articles.unpublish`         | `@RequirePermission('articles.unpublish')`         | Editor trở lên, chỉ khi bài đang `PUBLISHED` |
| `articles.publish`           | `@RequirePermission('articles.publish')`           | Editor trở lên               |
| `articles.delete`            | `@RequirePermission('articles.delete')`            | Admin xóa bài và ghi audit log |
| `categories.manage`          | `@RequirePermission('categories.manage')`          | Editor/Admin quản lý danh mục |
| `tags.manage`                | `@RequirePermission('tags.manage')`                | Writer trở lên quản lý thẻ    |
| `media.upload`               | `@RequirePermission('media.upload')`               | Writer trở lên upload/list media |
| `media.delete`               | `@RequirePermission('media.delete')`               | Editor trở lên xóa media      |
| `users.read`                 | `@RequirePermission('users.read')`                 | Admin xem danh sách người dùng |
| `users.manage_roles`         | `@RequirePermission('users.manage_roles')`         | Admin trở lên                |
| `system.manage_env_settings` | `@RequirePermission('system.manage_env_settings')` | Admin trở lên                |
| `highlights.manual_override` | `@RequirePermission('highlights.manual_override')` | Editor trở lên, log bắt buộc |

## Quy tắc cấp quyền theo môi trường

| Môi trường    | Quy tắc đặc thù                                              |
| ------------- | ------------------------------------------------------------ |
| `development` | Cho phép tài khoản giả lập role để test, nhưng vẫn log audit |
| `staging`     | Phân quyền giống production, cấm bypass guard                |
| `production`  | Bật đầy đủ kiểm soát, yêu cầu MFA cho admin                  |

## Admin policy

- Thực hiện giới hạn số lượng tài khoản `admin` để chống rủi ro rò rỉ.
- Các thao tác cấu hình hệ thống của `admin` (như sửa biến môi trường) bắt buộc ghi audit kèm lý do.
- Hạn chế dùng tài khoản `admin` cho các công việc biên tập thường ngày nếu không cần thiết.
- Tài khoản `admin` bắt buộc đăng nhập MFA và áp dụng IP allowlist đối với ban lãnh đạo hoặc các thao tác nhạy cảm.

## Luồng escalation khi cần quyền cao hơn

1. Người dùng tạo yêu cầu nâng quyền có hạn mức thời gian.
2. `admin` xem xét và phê duyệt mức quyền tạm thời.
3. Hệ thống ghi audit gồm người yêu cầu, người phê duyệt, thời gian hết hạn.
4. Quyền tạm tự động thu hồi khi hết hạn.

## Audit và giám sát hành vi nhạy cảm

| Hành động nhạy cảm                | Bắt buộc audit | Cảnh báo                                |
| --------------------------------- | -------------- | --------------------------------------- |
| Publish hoặc unpublish bài        | Có             | Cảnh báo nếu ngoài khung giờ định nghĩa |
| Override highlight score thủ công | Có             | Cảnh báo tức thời đến admin             |
| Cấp/thu hồi role admin            | Có             | Cảnh báo mức cao                        |
| Xóa media asset đang được dùng    | Có             | Cảnh báo kiểm tra liên kết bài viết     |
| Đổi cấu hình môi trường           | Có             | Cảnh báo mức cao                        |

## Mermaid: State diagram quyền truy cập

```mermaid
stateDiagram-v2
    [*] --> Guest
    Guest --> Writer: Tạo tài khoản nội bộ
    Writer --> Editor: Được cấp quyền duyệt
    Editor --> Admin: Được cấp quyền quản trị
    Writer --> Suspended: Vi phạm quy định
    Editor --> Suspended: Vi phạm quy định
    Admin --> Suspended: Vi phạm quy định
    Suspended --> Writer: Mở khóa theo quy trình
    Suspended --> [*]: Xóa tài khoản
```

## ✅ Checklist nghiệm thu

- [ ] Có danh sách role đầy đủ và mô tả rõ phạm vi.
- [ ] Ma trận role-action-resource có thể kiểm thử bằng test case.
- [ ] Policy mapping có thể ánh xạ trực tiếp vào code guard/decorator.
- [ ] Có cơ chế escalation và thu hồi quyền tạm thời.
- [ ] Có danh sách hành vi nhạy cảm bắt buộc audit.

## 🔗 Tham chiếu

- [04-backend-plan.md](./04-backend-plan.md)
- [05-frontend-plan.md](./05-frontend-plan.md)
- [10-api-reference.md](./10-api-reference.md)
- [11-testing-strategy.md](./11-testing-strategy.md)
- [14-glossary-conventions.md](./14-glossary-conventions.md)

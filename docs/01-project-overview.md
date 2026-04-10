# 01 - Tổng quan dự án Nhịp Đập Tin Tức

## 🎯 Mục tiêu

Tài liệu này mô tả bối cảnh nghiệp vụ, nhóm người dùng, phạm vi triển khai và tiêu chí thành công của hệ thống News CMS "Nhịp Đập Tin Tức".

**Loại Diátaxis chính:** Explanation

**Đối tượng đọc:** Product Owner, Tech Lead, Backend Developer, Frontend Developer, QA, DevOps

## Hồ sơ dự án đã chốt

| Thuộc tính      | Giá trị đã chốt                                                 |
| --------------- | --------------------------------------------------------------- |
| Loại sản phẩm   | News/Media CMS                                                  |
| Rendering model | Hybrid SSR (độc giả) + CSR cho một số màn hình quản trị         |
| Frontend stack  | Next.js + React + Tailwind CSS + SWR                            |
| Backend stack   | NestJS (modular monolith) + BullMQ                              |
| Data layer      | PostgreSQL                                                      |
| Cache/Queue     | Redis + BullMQ                                                  |
| AI engine       | Ollama chạy model GGUF `gemma4:e4b` (Gemma 4 E4B)               |
| Hosting         | VPS + Docker Compose                                            |
| CI/CD           | GitHub Actions                                                  |
| Auth method     | JWT qua HttpOnly cookie + RBAC                                  |
| Repo structure  | Monorepo                                                        |
| Public API      | Internal only                                                   |
| Realtime        | Polling theo chu kỳ; mở rộng SSE/WebSocket ở giai đoạn nâng cao |
| Mobile support  | Responsive first                                                |

## Bối cảnh dự án

Hệ thống hướng tới bài toán xuất bản và phân phối tin tức tốc độ cao, có phân tầng nội dung rõ ràng, đồng thời tăng khả năng tiếp cận thông tin quan trọng bằng tóm tắt AI.

Khác với mô hình trang chủ "dòng tin vô hạn", sản phẩm tổ chức nội dung theo block chuyên mục, giúp độc giả tiếp cận nhanh theo ngữ cảnh quan tâm. Dữ liệu phụ trợ như thời tiết, tài chính, chứng khoán và crypto được backend đồng bộ định kỳ từ API bên thứ ba, lưu cache, sau đó cấp lại cho frontend để tối ưu độ trễ và độ ổn định.

## Persona và nhóm người dùng

| Persona            | Nhu cầu chính                     | Điểm đau hiện tại                              | Giá trị nhận được                                              |
| ------------------ | --------------------------------- | ---------------------------------------------- | -------------------------------------------------------------- |
| Độc giả bận rộn    | Nắm tin quan trọng trong 1-3 phút | Quá tải thông tin, khó lọc tin nhiễu           | Mục "Điểm tin Quan trọng" 3-4 câu/tin                          |
| Độc giả chuyên sâu | Đọc bài đầy đủ theo chuyên mục    | Điều hướng rối, tìm kiếm chậm                  | Mega Menu, lọc theo thời gian/chuyên mục, trang bài tối ưu SEO |
| Tác giả            | Viết nhanh, lưu nháp an toàn      | Dễ mất nội dung, quy trình duyệt thiếu rõ ràng | Luồng Bản nháp -> Chờ duyệt -> Đã xuất bản                     |
| Biên tập viên      | Duyệt, chỉnh sửa, xuất bản chuẩn  | Thiếu kiểm soát phân quyền và nhật ký thao tác | RBAC chi tiết + audit log                                      |
| Quản trị viên      | Vận hành hệ thống ổn định         | Khó theo dõi lỗi và rollback                   | CI/CD có quality gate, monitoring, rollback rõ ràng            |

## Scope và Out-of-scope

### In-scope

- Trang chủ block-based cho độc giả, hỗ trợ điều hướng danh mục đa tầng.
- Đọc bài chi tiết, tìm kiếm theo từ khóa, thời gian, chuyên mục.
- Widget dữ liệu thời gian thực thông qua backend cache-first.
- Mục "Điểm tin Quan trọng" với pipeline Hybrid Scoring và tóm tắt AI chạy nền.
- CMS quản trị bài viết, media, phân quyền role-based.
- Triển khai bằng Docker Compose với PostgreSQL, Redis, Ollama.

### Out-of-scope (giai đoạn hiện tại)

- Mạng xã hội nội bộ (comment thread nâng cao, theo dõi tác giả, reaction thời gian thực).
- Monetization sâu (paywall, subscription billing, ad-server nội bộ).
- Mobile native app riêng cho iOS/Android.

## Non-functional requirements

| Nhóm yêu cầu  | Mục tiêu                                                                       |
| ------------- | ------------------------------------------------------------------------------ |
| Performance   | TTFB trang chủ SSR <= 400ms (p95) khi cache hit                                |
| Availability  | Uptime mục tiêu >= 99.9% theo tháng                                            |
| Scalability   | Scale ngang API/worker theo container                                          |
| Security      | Không hardcode credentials, dùng biến môi trường và nguyên tắc least-privilege |
| Reliability   | Job queue có retry policy, idempotency key cho tác vụ quan trọng               |
| Observability | Log tập trung, metric theo service, cảnh báo lỗi theo ngưỡng                   |

## Mục tiêu UI/UX

- Cấu trúc nội dung rõ ràng theo block, tránh "tường chữ" kéo dài.
- Trải nghiệm đọc sạch, chữ dễ đọc, ưu tiên nội dung trước quảng bá.
- Điều hướng nhanh qua Mega Menu và khối nội dung theo tab.
- Responsive-first, ưu tiên tốc độ trên thiết bị tầm trung.

## KPI đo thành công

| KPI                           | Công thức đo                                             | Mục tiêu giai đoạn MVP |
| ----------------------------- | -------------------------------------------------------- | ---------------------- |
| Time to First Meaningful News | Thời gian từ lúc mở trang đến khi thấy block tin chính   | <= 2.5 giây            |
| Highlight CTR                 | Click vào mục "Điểm tin Quan trọng" / tổng lượt hiển thị | >= 18%                 |
| Editorial Throughput          | Số bài duyệt và xuất bản mỗi ngày                        | >= 120 bài/ngày        |
| Cache Hit Ratio               | Số request đọc từ Redis / tổng request đọc               | >= 85%                 |
| AI Summary Freshness          | Tỷ lệ bản tóm tắt được tạo trong 15 phút sau publish     | >= 90%                 |

## Ràng buộc và phụ thuộc bên ngoài

- Bắt buộc áp dụng Hybrid Scoring: Rule-based 70% + AI-based 30%.
- AI Summarization chỉ chạy qua background jobs, không chạy đồng bộ theo request độc giả.
- Ứng dụng chỉ đọc/ghi trong workspace dự án, không truy cập thư mục hệ thống ngoài phạm vi cho phép.
- Dữ liệu widget phụ thuộc API bên thứ ba; cần cơ chế timeout, retry và fallback cache.
- Triển khai Docker phải tránh chế độ `--privileged` và chỉ mở cổng cần thiết.

## Mermaid: User Journey chính

```mermaid
flowchart TD
    Start["Độc giả vào trang chủ"] --> Blocks["Xem block chuyên mục"]
    Blocks --> Highlight["Mở mục Điểm tin Quan trọng"]
    Blocks --> Search["Tìm kiếm theo từ khóa"]
    Search --> Filter["Lọc theo thời gian và chuyên mục"]
    Highlight --> Article["Đọc bài chi tiết"]
    Filter --> Article
    Article --> Related["Xem bài liên quan theo tag"]
    Related --> Return["Quay lại trang chủ"]
```

## ✅ Checklist nghiệm thu

- [ ] Persona và bài toán nghiệp vụ đã rõ cho cả độc giả và ban biên tập.
- [ ] Scope và out-of-scope không chồng chéo.
- [ ] KPI đo được bằng dữ liệu thực tế từ hệ thống.
- [ ] Ràng buộc bảo mật và vận hành đã được nêu rõ.
- [ ] Có liên kết chéo đến tài liệu kiến trúc và kế hoạch triển khai.

## 🔗 Tham chiếu

- [02-architecture.md](./02-architecture.md)
- [05-frontend-plan.md](./05-frontend-plan.md)
- [04-backend-plan.md](./04-backend-plan.md)
- [06-implementation-phases.md](./06-implementation-phases.md)
- [14-glossary-conventions.md](./14-glossary-conventions.md)


# Account
- Admin (Quản trị hệ thống)-admin@nhipdaptintuc.local-ChangeMe123!
- Editor (Biên tập viên - Duyệt bài)-editor@nhipdaptintuc.local-ChangeMe123!
- Writer (Phóng viên - Viết bài)-writer@nhipdaptintuc.local-ChangeMe123!    

# Địa chỉ các trang
- Trang Dashboard chính:    
- Trang viết bài mới: http://localhost:3010/cms/articles/new
- Danh sách bài viết: http://localhost:3010/cms/articles
- Trang duyệt bài (cho Editor): http://localhost:3010/cms/review
- Quản lý thư viện ảnh/video: http://localhost:3010/cms/media
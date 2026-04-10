# 07 - Tính năng nâng cao sau MVP

## 🎯 Mục tiêu

Tài liệu này đề xuất các nhóm tính năng nâng cao sau MVP cho hệ thống Nhịp Đập Tin Tức, kèm giá trị người dùng, phụ thuộc kỹ thuật, rủi ro và mức ưu tiên triển khai.

**Loại Diátaxis chính:** Explanation

**Đối tượng đọc:** Product Owner, Tech Lead, Engineering Manager

## Khung ưu tiên

Ưu tiên được đánh giá theo tác động người dùng, chi phí triển khai, độ sẵn sàng hạ tầng và mức phụ thuộc vào dữ liệu.

## Nhóm tính năng 1 - Cá nhân hóa nội dung

### 1.1 Gợi ý bài viết theo hành vi đọc

- Mục tiêu: Tăng thời gian đọc và tỷ lệ quay lại.
- Giá trị người dùng: Đề xuất bài liên quan sát sở thích, giảm thao tác tìm kiếm.
- Phụ thuộc kỹ thuật: lịch sử đọc, service recommendation, cache layer.
- Rủi ro: cold start với người dùng mới, thiên lệch nội dung.
- Effort: `L`.
- Mức ưu tiên: Trung hạn.

### 1.2 Trang chủ cá nhân hóa block thứ tự động

- Mục tiêu: Sắp xếp block theo mức quan tâm cá nhân.
- Giá trị người dùng: Truy cập nhóm tin quan trọng nhanh hơn.
- Phụ thuộc kỹ thuật: profile sở thích, A/B testing framework.
- Rủi ro: giảm tính khách quan của trang chủ tin tức.
- Effort: `XL`.
- Mức ưu tiên: Dài hạn.

## Nhóm tính năng 2 - Search và khám phá nâng cao

### 2.1 Semantic search cho truy vấn tự nhiên

- Mục tiêu: Tăng chất lượng tìm kiếm với từ khóa dài và ngữ cảnh.
- Giá trị người dùng: Tìm thấy tin liên quan dù không khớp từ khóa tuyệt đối.
- Phụ thuộc kỹ thuật: vector index, embedding pipeline, re-ranking.
- Rủi ro: tăng chi phí hạ tầng và độ phức tạp vận hành.
- Effort: `XL`.
- Mức ưu tiên: Dài hạn.

### 2.2 Topic page tự động theo sự kiện nóng

- Mục tiêu: Gom nhóm bài liên quan một sự kiện lớn.
- Giá trị người dùng: Theo dõi toàn cảnh diễn biến theo dòng thời gian.
- Phụ thuộc kỹ thuật: entity extraction, clustering, metadata enrichment.
- Rủi ro: phân nhóm sai bối cảnh nếu dữ liệu nhiễu.
- Effort: `L`.
- Mức ưu tiên: Trung hạn.

## Nhóm tính năng 3 - Tương tác và realtime

### 3.1 Cảnh báo Breaking News theo chủ đề

- Mục tiêu: Tăng tốc độ tiếp cận tin nóng.
- Giá trị người dùng: Nhận thông báo gần thời gian thực theo chủ đề quan tâm.
- Phụ thuộc kỹ thuật: subscription preferences, realtime gateway, push service.
- Rủi ro: spam thông báo nếu chiến lược ngưỡng không hợp lý.
- Effort: `M`.
- Mức ưu tiên: Ngắn hạn.

### 3.2 Live update banner cho sự kiện lớn

- Mục tiêu: Cập nhật nhanh diễn biến trong cùng một giao diện.
- Giá trị người dùng: Theo dõi sự kiện liên tục không cần tải lại trang.
- Phụ thuộc kỹ thuật: SSE/WebSocket, event pipeline ổn định.
- Rủi ro: tải tăng đột biến ở thời điểm sự kiện nóng.
- Effort: `L`.
- Mức ưu tiên: Trung hạn.

## Nhóm tính năng 4 - AI hỗ trợ ban biên tập

### 4.1 Trợ lý AI gợi ý tiêu đề trung tính

- Mục tiêu: Hỗ trợ biên tập viên tạo tiêu đề rõ nghĩa, giảm giật gân.
- Giá trị người dùng: Chất lượng tin ổn định, giảm clickbait.
- Phụ thuộc kỹ thuật: prompt governance, human-in-the-loop.
- Rủi ro: đề xuất không phù hợp tone tòa soạn.
- Effort: `M`.
- Mức ưu tiên: Ngắn hạn.

### 4.2 Kiểm tra trùng lặp nội dung trước publish

- Mục tiêu: Tránh đăng lặp và nâng chất lượng biên tập.
- Giá trị người dùng: Nội dung mới mẻ và có giá trị hơn.
- Phụ thuộc kỹ thuật: text similarity index, threshold tuning.
- Rủi ro: false positive làm chậm quy trình xuất bản.
- Effort: `M`.
- Mức ưu tiên: Ngắn hạn.

## Bảng tổng hợp ưu tiên

| Tính năng                   | Priority  | Effort | Impact         |
| --------------------------- | --------- | ------ | -------------- |
| Breaking news alerts        | Ngắn hạn  | M      | Cao            |
| AI gợi ý tiêu đề trung tính | Ngắn hạn  | M      | Trung bình-cao |
| Kiểm tra trùng lặp nội dung | Ngắn hạn  | M      | Trung bình-cao |
| Topic page theo sự kiện     | Trung hạn | L      | Cao            |
| Live update banner          | Trung hạn | L      | Trung bình-cao |
| Gợi ý bài theo hành vi đọc  | Trung hạn | L      | Cao            |
| Trang chủ cá nhân hóa block | Dài hạn   | XL     | Cao            |
| Semantic search             | Dài hạn   | XL     | Rất cao        |

## Điều kiện mở rộng

| Điều kiện                          | Khi đạt điều kiện                      |
| ---------------------------------- | -------------------------------------- |
| Dữ liệu hành vi đủ lớn             | Mở tính năng recommendation            |
| Hạ tầng realtime ổn định           | Mở live update và breaking alerts      |
| Đội ngũ vận hành AI đủ năng lực    | Mở semantic search và copilot nâng cao |
| KPI retention tăng ổn định 3 tháng | Mở rộng cá nhân hóa sâu                |

## Mermaid: Priority matrix

```mermaid
flowchart TD
    LowEffortHighImpact["M effort + Cao impact\nBreaking alerts\nAI tiêu đề"]
    HighEffortHighImpact["L XL effort + Cao impact\nRecommendation\nSemantic search"]
    Medium["L effort + Trung bình cao impact\nTopic page\nLive update"]

    Start["Đánh giá tính năng"] --> LowEffortHighImpact
    Start --> Medium
    Start --> HighEffortHighImpact
```

## ✅ Checklist nghiệm thu

- [ ] Có tối thiểu 3 nhóm tính năng nâng cao phù hợp domain news.
- [ ] Mỗi tính năng có mục tiêu, phụ thuộc, rủi ro và effort.
- [ ] Có phân loại ưu tiên ngắn hạn, trung hạn, dài hạn.
- [ ] Có điều kiện rõ để bắt đầu từng nhóm mở rộng.
- [ ] Có liên kết tới tài liệu kiến trúc, dữ liệu, backend, frontend.

## 🔗 Tham chiếu

- [02-architecture.md](./02-architecture.md)
- [03-database-schema.md](./03-database-schema.md)
- [04-backend-plan.md](./04-backend-plan.md)
- [05-frontend-plan.md](./05-frontend-plan.md)
- [06-implementation-phases.md](./06-implementation-phases.md)

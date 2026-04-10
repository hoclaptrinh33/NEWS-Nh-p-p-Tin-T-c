# Quality Gates cho bộ docs đầy đủ

> Checklist kiểm tra chất lượng bắt buộc chạy sau khi hoàn thành bộ docs.
> Agent phải đánh giá từng gate và báo cáo trạng thái PASS/FAIL.

---

## Gate 1: Đủ bộ file

- [ ] Có đủ 16 file theo danh sách bắt buộc (README + 15 file đánh số).
- [ ] Tên file viết đúng format `XX-tên-file.md`, không sai chính tả.
- [ ] File được đặt đúng thư mục mục tiêu.
- [ ] Mỗi file có đúng 1 heading H1.

## Gate 2: Đúng phạm vi từng file

- [ ] Mỗi file có nhiệm vụ rõ ràng, khớp với blueprint.
- [ ] Không trùng lặp quá mức nội dung giữa các file (tóm tắt + link thay vì copy).
- [ ] Có liên kết chéo khi cần tham chiếu sâu.
- [ ] Mỗi file có section "Tham chiếu" hoặc "Tài liệu liên quan" ở cuối.

## Gate 3: Nhất quán công nghệ

- [ ] Frontend, backend, data layer và deployment model nhất quán xuyên suốt 01→05.
- [ ] Kiến trúc dữ liệu trong file 03 khớp với ràng buộc thực tế của dự án.
- [ ] File 09 khớp cách truyền dữ liệu theo framework/rendering model đã chọn.
- [ ] File 10 (API Reference) khớp với 04 (Backend Plan) — endpoints khớp controllers.
- [ ] File 11 (Testing) tham chiếu đúng tool và framework từ stack đã chọn.
- [ ] File 12 (DevOps) mô tả hạ tầng phù hợp với kiến trúc trong file 02.
- [ ] File 13 (Environment) liệt kê đúng prerequisites theo stack thực tế.

## Gate 4: Tính triển khai được

- [ ] 06 có phase cụ thể với tasks, không chỉ là ý tưởng chung.
- [ ] 04 và 05 có cấu trúc module hoặc component rõ ràng.
- [ ] 08 có ma trận quyền có thể kiểm thử được.
- [ ] 07 có lộ trình ưu tiên tính năng nâng cao theo giá trị và độ khả thi.
- [ ] 11 có commands chạy test cụ thể.
- [ ] 12 có pipeline steps cụ thể, không chung chung.
- [ ] 13 có step-by-step chạy được thực tế.

## Gate 5: Chất lượng nội dung

- [ ] Toàn bộ tiếng Việt hiển thị có đầy đủ dấu.
- [ ] Có mục quyết định thiết kế hoặc trade-off trong 02 (ít nhất 3 ADR).
- [ ] Có checklist nghiệm thu ở cuối từng file hoặc theo nhóm file.
- [ ] Mỗi file có phạm vi rõ ràng, không copy lặp nguyên khối từ file khác.
- [ ] Heading hierarchy đúng chuẩn (H1 → H2 → H3, không skip level).
- [ ] Code block có chỉ định ngôn ngữ (```bash, ```json, ```php...).
- [ ] Bảng có header và alignment rõ ràng.

## Gate 6: Bảo mật và vận hành

- [ ] Không lộ secrets, API keys, mật khẩu trong tài liệu.
- [ ] Có nguyên tắc quản lý credentials bằng biến môi trường.
- [ ] Có lưu ý về logging, audit và rollback trong các file liên quan.
- [ ] File 13 dùng placeholder cho sensitive values (ví dụ: `DB_PASSWORD=your_password_here`).
- [ ] File 12 có mô tả secret management.

## Gate 7: Tính tái sử dụng đa dự án

- [ ] Tài liệu không hardcode vào một tên dự án cụ thể nếu người dùng không yêu cầu.
- [ ] Tài liệu không khóa cứng vào một framework duy nhất trừ khi đã được xác nhận.
- [ ] Các ví dụ minh họa được ghi rõ là ví dụ, không phải ràng buộc bắt buộc.

## Gate 8: Hoàn tất bàn giao

- [ ] Có tóm tắt kết quả đã tạo.
- [ ] Nêu rõ giả định đang dùng.
- [ ] Nêu rõ điểm cần người dùng xác nhận để khóa phiên bản cuối.

## Gate 9: Visual & Diagrams ⭐ MỚI

- [ ] Có ít nhất 3 mermaid diagrams xuyên suốt bộ docs.
- [ ] File 02 có ít nhất 1 System Context hoặc Container diagram.
- [ ] File 03 có ERD diagram.
- [ ] Diagrams dùng template chuẩn từ `mermaid-templates.md`.
- [ ] Labels trong mermaid không chứa ký tự đặc biệt ngoài dấu ngoặc kép.
- [ ] Diagrams có chú thích bằng tiếng Việt.

## Gate 10: Tính hành động được ⭐ MỚI

- [ ] Mỗi file có ít nhất 1 actionable element (checklist, command, bảng tra cứu).
- [ ] File 13 có đủ commands để setup từ đầu đến chạy dev server.
- [ ] File 06 có Definition of Done cho từng phase.
- [ ] File 11 có commands chạy từng loại test.
- [ ] File 12 có procedure rollback step-by-step.

## Gate 11: Diátaxis compliance ⭐ MỚI

- [ ] Mỗi file có loại Diátaxis chính được xác định (Tutorial/How-to/Explanation/Reference).
- [ ] Nội dung Tutorial tập trung vào step-by-step learning.
- [ ] Nội dung How-to tập trung vào giải quyết task cụ thể.
- [ ] Nội dung Explanation tập trung vào "tại sao" và trade-off.
- [ ] Nội dung Reference tập trung vào tra cứu, có cấu trúc bảng/code block.
- [ ] Không trộn lẫn kiểu nội dung trong cùng 1 section (theo diataxis-guide.md).

## Gate 12: Cross-reference integrity ⭐ MỚI

- [ ] Tất cả link chéo giữa các file đều trỏ đến file tồn tại.
- [ ] Link chéo dùng relative path (./filename.md).
- [ ] Mỗi file tham chiếu ít nhất 1 file khác trong bộ docs.
- [ ] README.md có link đến tất cả 15 file còn lại.
- [ ] Không có file "cô lập" — mỗi file được tham chiếu bởi ít nhất 1 file khác.

## Gate 13: Onboarding test ⭐ MỚI

- [ ] Developer mới có thể hiểu tổng quan dự án chỉ bằng đọc README + 01.
- [ ] Developer mới có thể setup env theo file 13 trong vòng 30 phút.
- [ ] Developer mới biết cách chọn file đọc tiếp theo dựa trên vai trò (developer, devops, lead).
- [ ] Glossary trong file 14 cover đủ thuật ngữ dùng xuyên suốt bộ docs.

---

## Bảng tổng kết gates

| Gate | Tên | Mức độ | Mô tả ngắn |
|------|-----|--------|-------------|
| 1 | Đủ bộ file | Bắt buộc | 16 file đúng tên, đúng vị trí |
| 2 | Đúng phạm vi | Bắt buộc | Mỗi file có nhiệm vụ riêng |
| 3 | Nhất quán | Bắt buộc | Stack nhất quán xuyên suốt |
| 4 | Triển khai được | Bắt buộc | Nội dung cụ thể, actionable |
| 5 | Chất lượng | Bắt buộc | Format, ngôn ngữ, heading chuẩn |
| 6 | Bảo mật | Bắt buộc | Không lộ secrets |
| 7 | Tái sử dụng | Khuyến khích | Không hardcode dự án cụ thể |
| 8 | Bàn giao | Bắt buộc | Tóm tắt và xác nhận |
| 9 | Visual | Bắt buộc | Có diagrams |
| 10 | Hành động | Bắt buộc | Có commands/checklists |
| 11 | Diátaxis | Khuyến khích | Phân loại nội dung đúng |
| 12 | Cross-ref | Bắt buộc | Links hợp lệ |
| 13 | Onboarding | Khuyến khích | Dev mới hiểu và setup được |

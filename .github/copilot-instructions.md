# Project Guidelines

## Code Style

- Ưu tiên tên hàm, biến, module bám sát ngữ nghĩa nghiệp vụ báo điện tử.
- Toàn bộ nội dung hiển thị cho người dùng bằng tiếng Việt phải có đầy đủ dấu tiếng Việt.
- Tách cấu hình môi trường khỏi mã nguồn; không hardcode mật khẩu, token, API key.

## Architecture

- Dự án tổ chức theo monorepo với frontend Next.js, backend NestJS, thư viện dùng chung và thư mục hạ tầng Docker.
- Luồng đọc dữ liệu cho độc giả áp dụng nguyên tắc cache-first với Redis, chỉ fallback PostgreSQL khi cache miss.
- Pipeline AI chạy ngầm bằng BullMQ và Ollama GGUF, không chặn luồng request từ người dùng.
- Xem README.md để nắm tổng quan, ARCHITECTURE.md để hiểu luồng hệ thống, RULES.md để tuân thủ bảo mật vận hành.

## Build and Test

- Môi trường local bắt buộc có Docker và Node.js LTS.
- Luôn khởi động các dịch vụ nền (PostgreSQL, Redis, Ollama) trước khi chạy ứng dụng.
- Khi dự án đã có scripts, chỉ chạy lệnh trong scripts chính thức của workspace; không tự phát minh command trái chuẩn dự án.

## Conventions

- Hybrid Scoring là bắt buộc: Rule-based 70% cộng AI-based 30%.
- Tính năng tóm tắt AI chỉ chạy ở background jobs, không chạy đồng bộ theo request người dùng cuối.
- Chỉ đọc/ghi file trong phạm vi workspace hiện tại, tuyệt đối không truy cập thư mục hệ thống ngoài dự án.

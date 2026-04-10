# 12 - DevOps và triển khai

## 🎯 Mục tiêu

Tài liệu này mô tả mô hình hạ tầng, CI/CD pipeline, chiến lược triển khai và rollback cho hệ thống Nhịp Đập Tin Tức.

**Loại Diátaxis chính:** How-to

**Loại Diátaxis phụ:** Reference

**Đối tượng đọc:** DevOps Engineer, Tech Lead, Backend Developer, SRE

## Hosting platform và topology

- Mô hình chính: VPS + Docker Compose.
- Các container chính: `web`, `api`, `worker`, `postgres`, `redis`, `ollama`, `nginx`.
- Ứng dụng chạy theo nguyên tắc least-privilege, không dùng container `--privileged`.

## Environments

| Môi trường    | Mục tiêu                          | Dữ liệu                   | Domain                     |
| ------------- | --------------------------------- | ------------------------- | -------------------------- |
| `development` | Phát triển tính năng              | Dữ liệu giả lập hoặc seed | `localhost`                |
| `staging`     | Kiểm thử tích hợp trước phát hành | Snapshot dữ liệu ẩn danh  | `staging.nhipdaptintuc.vn` |
| `production`  | Vận hành cho người dùng thật      | Dữ liệu thật              | `nhipdaptintuc.vn`         |

## CI/CD pipeline

### Tool

- GitHub Actions cho CI/CD tự động.

### Stages bắt buộc

1. `lint`: kiểm tra format và coding standards.
2. `test`: chạy unit, integration và E2E smoke.
3. `build`: build image cho `web`, `api`, `worker`.
4. `scan`: security scan cho dependency và image.
5. `deploy`: triển khai staging hoặc production theo nhánh.

### Quality gates

- Build fail nếu test fail hoặc coverage dưới ngưỡng.
- Build fail nếu security scan có lỗ hổng mức cao chưa được chấp nhận.
- Chỉ deploy production khi có approval thủ công.

### Trigger rules

| Trigger                 | Hành vi                        |
| ----------------------- | ------------------------------ |
| Push vào feature branch | Chạy lint + unit test          |
| Pull Request vào `main` | Chạy đầy đủ lint + test + scan |
| Merge vào `main`        | Build image + deploy staging   |
| Tag release `v*`        | Deploy production              |

### Thiết lập GitHub Environment cho `deploy-phase5`

Để workflow [deploy-phase5.yml](../.github/workflows/deploy-phase5.yml) chạy end-to-end, bắt buộc cấu hình môi trường trên GitHub repository:

1. Tạo environment `staging`.
2. Tạo environment `production`.
3. Bật `Required reviewers` cho `production` để tạo manual approval trước khi deploy.

Secrets bắt buộc theo từng environment:

| Secret                       | `staging`   | `production` | Mô tả                                     |
| ---------------------------- | ----------- | ------------ | ----------------------------------------- |
| `DEPLOY_HOST`                | Bắt buộc    | Bắt buộc     | IP hoặc domain máy chủ deploy             |
| `DEPLOY_USER`                | Bắt buộc    | Bắt buộc     | User SSH deploy                           |
| `DEPLOY_SSH_KEY`             | Bắt buộc    | Bắt buộc     | Private key SSH (PEM/OpenSSH)             |
| `STAGING_APP_PATH`           | Bắt buộc    | Không dùng   | Đường dẫn app trên staging server         |
| `PRODUCTION_APP_PATH`        | Không dùng  | Bắt buộc     | Đường dẫn app trên production server      |
| `STAGING_HEALTHCHECK_URL`    | Khuyến nghị | Không dùng   | URL health endpoint sau deploy staging    |
| `PRODUCTION_HEALTHCHECK_URL` | Không dùng  | Khuyến nghị  | URL health endpoint sau deploy production |

Lưu ý vận hành:

- Nếu chưa có healthcheck URL, workflow sẽ tự bỏ qua bước verify endpoint.
- Không đặt các secret deploy ở repository-level nếu muốn tách quyền giữa `staging` và `production`.
- Nên dùng SSH key chuyên biệt cho CI deploy, không dùng khóa cá nhân của developer.

## Docker setup

### Dockerfile và compose

- Mỗi service chính có Dockerfile riêng để tối ưu layer cache.
- Dùng multi-stage build cho web/api để giảm dung lượng image.
- `docker-compose.yml` production chỉ mount volume cần thiết.
- Yêu cầu cài đặt NVIDIA Container Toolkit và cấu hình GPU constraints (ví dụ: `deploy.resources.reservations.devices`) cho AI model pipeline (Ollama) để tránh tình trạng timeout khi infer model.

### AI runtime requirements (Gemma 4 E4B)

| Hạng mục               | Khuyến nghị production | Tối thiểu chấp nhận cho staging |
| ---------------------- | ---------------------- | ------------------------------- |
| Model                  | `gemma4:e4b`           | `gemma4:e4b`                    |
| GPU                    | NVIDIA >= 12GB VRAM    | NVIDIA >= 8GB VRAM              |
| CPU                    | 8 vCPU                 | 4 vCPU                          |
| RAM hệ thống           | 24GB                   | 16GB                            |
| Timeout `ai.summarize` | 180 giây               | 180 giây                        |

- Nếu không có GPU, chỉ bật scoring + summary ở mức lưu lượng thấp và cấu hình queue concurrency = 1 để tránh backlog.
- Bắt buộc pull model trước khi mở traffic worker: `ollama pull gemma4:e4b`.

### Image registry

- Đẩy image lên GitHub Container Registry.
- Tag theo commit SHA và semantic version.

## Deployment strategy

- Giai đoạn đầu dùng rolling update theo service.
- Với thay đổi rủi ro cao, triển khai canary cho API trước khi mở toàn bộ traffic.
- Ưu tiên zero-downtime migration theo chiến lược expand-and-contract.

## Rollback procedure

1. Xác định release gây lỗi từ dashboard monitoring.
2. Chuyển traffic về image tag ổn định gần nhất.
3. Chạy migration rollback nếu có thay đổi schema phá vỡ tương thích.
4. Xóa cache key không tương thích version cũ.
5. Xác nhận health-check của `web`, `api`, `worker`.
6. Tạo incident report và cập nhật [15-changelog.md](./15-changelog.md).

## Monitoring và alerting

| Hạng mục       | Công cụ đề xuất              | Ngưỡng cảnh báo               |
| -------------- | ---------------------------- | ----------------------------- |
| Error tracking | Sentry                       | Error rate > 2% trong 5 phút  |
| Metrics        | Prometheus + Grafana         | CPU > 80%, RAM > 85%          |
| Uptime check   | Uptime Kuma hoặc tương đương | Mất kết nối > 1 phút          |
| Log tập trung  | Loki/ELK                     | Tăng đột biến lỗi mức `error` |
| Queue health   | Bull Board metrics           | Queue lag > 120 giây          |

### Stack monitoring chạy bằng Docker profile

- Bật stack monitoring cho local/staging bằng profile `monitoring`:

```bash
npm run ops:monitoring:up
```

- Tắt nhanh stack monitoring khi không cần sử dụng:

```bash
npm run ops:monitoring:down
```

- Thành phần được bật mặc định gồm:
  - `prometheus` (http://localhost:9090)
  - `alertmanager` (http://localhost:9093)
  - `grafana` (http://localhost:3001)
  - `uptime-kuma` (http://localhost:3002)
  - `postgres-exporter`, `redis-exporter`

- Cấu hình vận hành đặt tại:
  - `infra/monitoring/prometheus/prometheus.yml`
  - `infra/monitoring/prometheus/alerts/news-alerts.yml`
  - `infra/monitoring/alertmanager/alertmanager.yml`
  - `infra/monitoring/grafana/provisioning/**`

## Backup strategy

| Tài nguyên                 | Tần suất    | Cách lưu                          |
| -------------------------- | ----------- | --------------------------------- |
| PostgreSQL full backup     | Mỗi ngày    | Lưu snapshot và giữ 14 bản        |
| PostgreSQL WAL/incremental | Mỗi 15 phút | Đồng bộ tới storage dự phòng      |
| Media files                | Mỗi ngày    | Đồng bộ object storage            |
| Redis snapshot             | Mỗi 6 giờ   | Dùng cho khôi phục nhanh cache ấm |

### Script vận hành backup và rehearsal

- Backup PostgreSQL thủ công theo chuẩn local/staging:

```bash
npm run ops:backup:postgres
```

- Rollback rehearsal chế độ dry-run (không restore thật):

```bash
npm run ops:rollback:rehearsal
```

- Rollback rehearsal có restore vào database tạm để kiểm chứng khả năng khôi phục:

```bash
powershell -NoProfile -ExecutionPolicy Bypass -File .\\infra\\docker\\rollback_rehearsal.ps1 -ExecuteRestore
```

- Report rehearsal được ghi ra `phase5_rollback_rehearsal_report.json` để lưu bằng chứng vận hành.

## Domain và SSL

- Dùng reverse proxy Nginx phía trước các container ứng dụng.
- SSL quản lý bằng Let's Encrypt và tự động gia hạn.
- Bật HSTS cho production và tắt weak ciphers.

## Secret management

- Secrets lưu ở biến môi trường theo từng môi trường.
- Không commit file `.env` chứa giá trị thật.
- Tách secret theo service: web, api, worker, database.
- Xoay vòng secret định kỳ tối thiểu mỗi 90 ngày.

## Mermaid: Deployment diagram

```mermaid
graph TB
    Client["Trình duyệt độc giả"] --> CDN["CDN và Edge cache"]
    CDN --> Nginx["Nginx reverse proxy"]

    Nginx --> Web["Container web Next.js"]
    Nginx --> API["Container api NestJS"]

    API --> Redis["Redis cache va queue backend"]
    API --> Postgres["PostgreSQL primary"]
    API --> Worker["Worker BullMQ"]

    Worker --> Redis
    Worker --> Postgres
    Worker --> Ollama["Ollama GGUF (Gemma 4 E4B)"]

    Postgres --> Backup["Backup storage"]
```

## Mermaid: CI/CD pipeline flow

```mermaid
flowchart LR
    Push["Git push"] --> CI["GitHub Actions CI"]
    CI --> Lint["Lint"]
    Lint --> Test["Test"]
    Test --> Build["Build images"]
    Build --> Scan["Security scan"]
    Scan --> Gate{"Quality gate"}
    Gate -->|Pass| DeployStaging["Deploy staging"]
    Gate -->|Fail| Stop["Dừng pipeline"]
    DeployStaging --> Approve{"Approve release"}
    Approve -->|Yes| DeployProd["Deploy production"]
    Approve -->|No| Rollback["Rollback"]
```

## ✅ Checklist nghiệm thu

- [ ] Có bảng environment và trigger CI/CD rõ ràng.
- [ ] Có quality gates cụ thể trước deploy.
- [ ] Có procedure rollback từng bước.
- [ ] Có monitoring, alerting và backup strategy.
- [ ] Có nguyên tắc quản lý secrets và SSL.

## 🔗 Tham chiếu

- [02-architecture.md](./02-architecture.md)
- [11-testing-strategy.md](./11-testing-strategy.md)
- [13-environment-setup.md](./13-environment-setup.md)
- [15-changelog.md](./15-changelog.md)
- [14-glossary-conventions.md](./14-glossary-conventions.md)

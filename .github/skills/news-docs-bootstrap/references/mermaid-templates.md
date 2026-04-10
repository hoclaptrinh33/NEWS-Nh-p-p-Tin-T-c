# Template Mermaid Diagrams cho tài liệu dự án

Tài liệu này cung cấp template mermaid diagram sẵn dùng, agent chỉ cần thay thế nội dung cho phù hợp domain.

---

## 1. System Context Diagram (C4 Level 1)

Dùng trong: `02-architecture.md`

Mục đích: Thể hiện hệ thống trong ngữ cảnh với các actor và hệ thống bên ngoài.

```mermaid
graph TB
    User["👤 Người dùng<br/>(Trình duyệt web)"]
    Admin["👤 Quản trị viên<br/>(Dashboard)"]
    
    System["🖥️ Hệ thống chính<br/>(Tên dự án)<br/>---<br/>Mô tả ngắn"]
    
    ExtAPI["🌐 API bên ngoài<br/>(Tên service)"]
    Email["📧 Email Service<br/>(Tên provider)"]
    Storage["☁️ Cloud Storage<br/>(Tên provider)"]
    
    User -->|"Truy cập web"| System
    Admin -->|"Quản lý nội dung"| System
    System -->|"Gọi API"| ExtAPI
    System -->|"Gửi email"| Email
    System -->|"Upload file"| Storage
    
    style System fill:#4A90D9,stroke:#2C5F8A,color:#fff
    style User fill:#87CEEB,stroke:#4A90D9,color:#000
    style Admin fill:#87CEEB,stroke:#4A90D9,color:#000
    style ExtAPI fill:#F5A623,stroke:#D4841C,color:#000
    style Email fill:#F5A623,stroke:#D4841C,color:#000
    style Storage fill:#F5A623,stroke:#D4841C,color:#000
```

---

## 2. Container Diagram (C4 Level 2)

Dùng trong: `02-architecture.md`

Mục đích: Chi tiết các container bên trong hệ thống (web app, database, cache...).

```mermaid
graph TB
    subgraph "Hệ thống chính"
        WebApp["🌐 Web Application<br/>(Framework)<br/>---<br/>Giao diện người dùng"]
        API["⚡ API Server<br/>(Framework)<br/>---<br/>Xử lý logic nghiệp vụ"]
        Worker["⏰ Queue Worker<br/>(Driver)<br/>---<br/>Xử lý tác vụ nền"]
    end
    
    subgraph "Data Store"
        DB["🗄️ Database<br/>(Engine)<br/>---<br/>Lưu trữ dữ liệu chính"]
        Cache["⚡ Cache<br/>(Engine)<br/>---<br/>Cache và session"]
        Search["🔍 Search Engine<br/>(Engine)<br/>---<br/>Full-text search"]
    end
    
    WebApp -->|"HTTP/HTTPS"| API
    API -->|"SQL"| DB
    API -->|"TCP"| Cache
    API -->|"HTTP"| Search
    API -->|"Dispatch job"| Worker
    Worker -->|"SQL"| DB
    
    style WebApp fill:#4A90D9,stroke:#2C5F8A,color:#fff
    style API fill:#4A90D9,stroke:#2C5F8A,color:#fff
    style Worker fill:#7B68EE,stroke:#5B48CE,color:#fff
    style DB fill:#50C878,stroke:#3A9B5B,color:#000
    style Cache fill:#50C878,stroke:#3A9B5B,color:#000
    style Search fill:#50C878,stroke:#3A9B5B,color:#000
```

---

## 3. ERD Diagram

Dùng trong: `03-database-schema.md`

Mục đích: Mô tả quan hệ giữa các bảng dữ liệu.

```mermaid
erDiagram
    USERS {
        bigint id PK
        string name
        string email UK
        string password
        timestamp created_at
    }
    
    POSTS {
        bigint id PK
        bigint user_id FK
        string title
        text content
        enum status
        timestamp published_at
    }
    
    CATEGORIES {
        bigint id PK
        string name
        string slug UK
    }
    
    TAGS {
        bigint id PK
        string name
        string slug UK
    }
    
    POST_TAG {
        bigint post_id FK
        bigint tag_id FK
    }
    
    USERS ||--o{ POSTS : "tạo"
    CATEGORIES ||--o{ POSTS : "thuộc"
    POSTS ||--o{ POST_TAG : "có"
    TAGS ||--o{ POST_TAG : "gắn"
```

---

## 4. Sequence Diagram — API Flow

Dùng trong: `04-backend-plan.md`, `10-api-reference.md`

Mục đích: Mô tả luồng xử lý request-response.

```mermaid
sequenceDiagram
    actor User as Người dùng
    participant FE as Frontend
    participant MW as Middleware
    participant CT as Controller
    participant SV as Service
    participant DB as Database
    participant CA as Cache
    
    User->>FE: Thao tác trên giao diện
    FE->>MW: HTTP Request
    MW->>MW: Auth check + Validate
    MW->>CT: Forward request
    CT->>CA: Kiểm tra cache
    
    alt Cache hit
        CA-->>CT: Trả dữ liệu từ cache
    else Cache miss
        CT->>SV: Gọi business logic
        SV->>DB: Query dữ liệu
        DB-->>SV: Kết quả
        SV-->>CT: Dữ liệu đã xử lý
        CT->>CA: Lưu cache
    end
    
    CT-->>FE: HTTP Response (JSON)
    FE-->>User: Hiển thị kết quả
```

---

## 5. User Journey Flowchart

Dùng trong: `01-project-overview.md`, `05-frontend-plan.md`

Mục đích: Mô tả luồng trải nghiệm người dùng.

```mermaid
flowchart TD
    Start(["🏠 Trang chủ"]) --> Browse["Duyệt nội dung"]
    Browse --> Search["🔍 Tìm kiếm"]
    Browse --> Category["📂 Theo danh mục"]
    
    Search --> Detail["📄 Xem chi tiết"]
    Category --> Detail
    
    Detail --> Action{Hành động?}
    Action -->|Yêu thích| Fav["❤️ Thêm yêu thích"]
    Action -->|Bình luận| Comment["💬 Viết bình luận"]
    Action -->|Chia sẻ| Share["🔗 Chia sẻ"]
    
    Fav --> NeedAuth{Đã đăng nhập?}
    Comment --> NeedAuth
    NeedAuth -->|Chưa| Login["🔐 Đăng nhập"]
    NeedAuth -->|Rồi| Success["✅ Thành công"]
    Login --> Success
    
    style Start fill:#4A90D9,color:#fff
    style Success fill:#50C878,color:#fff
    style Login fill:#F5A623,color:#000
```

---

## 6. State Diagram — Authorization

Dùng trong: `08-authorization-plan.md`

Mục đích: Mô tả trạng thái phân quyền của user.

```mermaid
stateDiagram-v2
    [*] --> Guest: Truy cập lần đầu
    
    Guest --> Registered: Đăng ký
    Registered --> Verified: Xác thực email
    Registered --> Registered: Chưa xác thực
    
    Verified --> Active: Đăng nhập thành công
    Active --> Suspended: Vi phạm chính sách
    Suspended --> Active: Admin gỡ khóa
    Active --> Active: Hoạt động bình thường
    
    Active --> Admin: Được cấp quyền Admin
    Admin --> SuperAdmin: Được nâng cấp
    
    Active --> [*]: Xóa tài khoản
    Suspended --> [*]: Xóa vĩnh viễn
    
    note right of Guest: Chỉ xem nội dung công khai
    note right of Active: CRUD nội dung cá nhân
    note right of Admin: Quản lý nội dung + users
    note right of SuperAdmin: Full access hệ thống
```

---

## 7. Gantt Chart — Implementation Phases

Dùng trong: `06-implementation-phases.md`

Mục đích: Timeline triển khai dự án.

```mermaid
gantt
    title Lộ trình triển khai dự án
    dateFormat YYYY-MM-DD
    axisFormat %d/%m
    
    section Phase 1 - Nền tảng
        Setup môi trường      :done, p1a, 2025-01-01, 3d
        Database schema        :done, p1b, after p1a, 5d
        Auth cơ bản           :done, p1c, after p1b, 5d
    
    section Phase 2 - Core Features
        CRUD chính            :active, p2a, after p1c, 10d
        Frontend pages        :p2b, after p2a, 10d
        Search integration    :p2c, after p2a, 5d
    
    section Phase 3 - Nâng cao
        Caching               :p3a, after p2b, 5d
        Queue & Workers       :p3b, after p2b, 5d
        Notification          :p3c, after p3a, 5d
    
    section Phase 4 - Polish
        Testing               :p4a, after p3c, 7d
        Performance tuning    :p4b, after p4a, 5d
        Deploy production     :milestone, p4c, after p4b, 0d
```

---

## 8. Deployment Diagram

Dùng trong: `12-devops-deployment.md`

Mục đích: Mô tả hạ tầng triển khai.

```mermaid
graph TB
    subgraph "Client"
        Browser["🌐 Browser"]
        Mobile["📱 Mobile"]
    end
    
    subgraph "CDN / Edge"
        CDN["☁️ CDN<br/>(Static assets)"]
    end
    
    subgraph "Load Balancer"
        LB["⚖️ Nginx / LB"]
    end
    
    subgraph "Application Servers"
        App1["🖥️ App Server 1"]
        App2["🖥️ App Server 2"]
    end
    
    subgraph "Background"
        Worker1["⏰ Queue Worker"]
        Scheduler["📅 Task Scheduler"]
    end
    
    subgraph "Data Layer"
        DB_Primary["🗄️ DB Primary"]
        DB_Replica["🗄️ DB Replica"]
        Redis["⚡ Redis"]
        S3["☁️ Object Storage"]
    end
    
    Browser --> CDN
    Mobile --> CDN
    CDN --> LB
    LB --> App1
    LB --> App2
    
    App1 --> DB_Primary
    App2 --> DB_Primary
    App1 --> Redis
    App2 --> Redis
    App1 --> S3
    
    DB_Primary --> DB_Replica
    
    Worker1 --> DB_Primary
    Worker1 --> Redis
    Scheduler --> Worker1
    
    style LB fill:#F5A623,stroke:#D4841C,color:#000
    style DB_Primary fill:#50C878,stroke:#3A9B5B,color:#000
    style Redis fill:#DC143C,stroke:#A10E2C,color:#fff
    style CDN fill:#87CEEB,stroke:#4A90D9,color:#000
```

---

## 9. CI/CD Pipeline Flow

Dùng trong: `12-devops-deployment.md`

Mục đích: Mô tả quy trình CI/CD.

```mermaid
flowchart LR
    Push["📝 Git Push"] --> CI["🔄 CI Pipeline"]
    
    subgraph CI_Steps["CI Pipeline"]
        Lint["Lint & Format"] --> Test["Unit Tests"]
        Test --> Build["Build"]
        Build --> SAST["Security Scan"]
    end
    
    CI --> CI_Steps
    
    CI_Steps --> Gate{Quality Gate}
    Gate -->|Pass| CD["🚀 CD Pipeline"]
    Gate -->|Fail| Notify["❌ Thông báo lỗi"]
    
    subgraph CD_Steps["CD Pipeline"]
        Staging["Deploy Staging"] --> Smoke["Smoke Tests"]
        Smoke --> Approve{Approve?}
        Approve -->|Yes| Prod["Deploy Production"]
        Approve -->|No| Rollback["Rollback"]
    end
    
    CD --> CD_Steps
    
    Prod --> Monitor["📊 Monitoring"]
    
    style Push fill:#87CEEB,color:#000
    style Gate fill:#F5A623,color:#000
    style Prod fill:#50C878,color:#000
    style Notify fill:#DC143C,color:#fff
```

---

## Hướng dẫn sử dụng

### Quy tắc khi dùng template

1. **Thay thế nội dung mẫu** bằng thông tin thực tế của dự án.
2. **Giữ nguyên cấu trúc và style** để đồng nhất visual.
3. **Quote label chứa ký tự đặc biệt** — dùng `id["Label (info)"]` thay vì `id[Label (info)]`.
4. **Không dùng HTML tag** trong mermaid label.
5. **Chọn đúng loại diagram** theo mục đích và file đích.

### Ma trận diagram → file

| Diagram | File đích chính | File đích phụ |
|---------|----------------|---------------|
| System Context | 02-architecture | README |
| Container | 02-architecture | — |
| ERD | 03-database-schema | — |
| Sequence (API) | 04-backend-plan | 10-api-reference |
| User Journey | 01-project-overview | 05-frontend-plan |
| State (Auth) | 08-authorization-plan | — |
| Gantt | 06-implementation-phases | — |
| Deployment | 12-devops-deployment | 02-architecture |
| CI/CD Pipeline | 12-devops-deployment | — |

### Số lượng diagram tối thiểu

Bộ docs hoàn chỉnh **bắt buộc** có ít nhất:
- 1 System Context hoặc Container diagram
- 1 ERD diagram
- 1 Sequence hoặc Flowchart diagram

Khuyến khích thêm:
- Deployment diagram nếu có phần DevOps
- Gantt chart nếu có phần phases
- State diagram nếu có phân quyền phức tạp

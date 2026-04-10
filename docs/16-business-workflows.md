# 16 - Sơ đồ nghiệp vụ chuẩn hóa (Business Workflows)

## 🎯 Mục tiêu

Tài liệu này đóng vai trò kho lưu trữ trung tâm cho các bản đồ logic kinh doanh và biểu diễn quy trình thông qua các hệ thống Sơ đồ UML chuẩn. Cung cấp góc nhìn nghiệp vụ rõ ràng trước khi đi vào Data Flow kỹ thuật.

**Loại Diátaxis chính:** Reference

**Đối tượng đọc:** Product Owner, QA, Tech Lead, Developer.

---

## 1. Sơ đồ Use Case (Tổng quan tính năng)

Do hệ thống thiết kế tách biệt giao diện CMS và Public, luồng Use Case cũng được chia làm 2 góc nhìn.

### 1.1 Use Case - Nhánh độc giả (Public)

```mermaid
flowchart LR
    G((Guest - Độc giả))
    
    G --> A([Đọc bài báo đa chuyên mục])
    G --> B([Tìm kiếm & Lọc dữ liệu])
    G --> C([Xem Widget Thời tiết, Tài chính realtime])
    G --> D([Xem Top Điểm tin quan trọng AI Tóm tắt])
    
    style G fill:#f9f,stroke:#333,stroke-width:2px
```

### 1.2 Use Case - Nhánh nội bộ (CMS)

```mermaid
flowchart LR
    W((Writer\nTác giả))
    E((Editor\nBiên tập))
    A((Admin\nQuản trị))

    %% Use cases cho Writer
    W --> W1([Tạo & Lưu nháp Article])
    W --> W2([Submit xin duyệt bài])
    W --> W3([Upload Media cá nhân])

    %% Use cases cho Editor
    E --> E1([Xem & Review bài PENDING])
    E --> E2([Publish / Unpublish bài])
    E --> E4([Quản lý Category / Tags])
    E --> W3
    
    %% Kế thừa Role
    A -. Cấp bậc cao hơn .-> E
    
    %% Đặc quyền Admin
    A --> A1([Phân quyền & Khóa tài khoản])
    A --> A2([Quản lý Config Môi trường env])
    A --> A3([Xóa vĩnh viễn/Force bài viết hỏng])
    A --> A4([Chỉnh sửa điểm Highlight thủ công])

    classDef special fill:#dfd,stroke:#333,stroke-width:1px
    class A1,A2,A3,A4 special
```

---

## 2. Sơ đồ Hoạt động (Activity Diagram)

Mô tả phân nhánh tiến trình chuẩn cho luồng Sáng tạo và Duyệt nội dung trong CMS.

```mermaid
flowchart TD
    Start((Bắt đầu)) --> Draft[Writer tạo bài Draft]
    Draft --> Edit[Biên soạn text và nhúng media]
    Edit --> Submit{Hoàn tất nội dung?}
    Submit -->|Chưa xong| Edit
    Submit -->|Đề xuất xuất bản| Review[Chuyển bài sang trạng thái PENDING]
    
    Review --> EditorAction[Editor tiếp nhận bài]
    EditorAction --> Check{Chất lượng OK không?}
    
    Check -->|Cần chỉnh sửa| Reject[Comment Feedback & Refund]
    Reject --> Draft
    
    Check -->|Đạt chất lượng| Approve[Approve]
    Approve --> Publish[Xuất bản - Publish state]
    Publish --> Background[Đẩy Event kích hoạt AI Worker chấm điểm ngầm]
    Background --> Finish((Kết thúc))
```

---

## 3. Sơ đồ Trạng thái (State Machine Diagram)

Sơ đồ cực kỳ quan trọng làm rõ VÒNG ĐỜI của bảng `articles` bên trong database. Các trigger thay đổi này là gốc rễ của mọi API.

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Create Note
    DRAFT --> DRAFT : Update/Save
    DRAFT --> PENDING : Writer Submit
    
    PENDING --> REVISION_REQUESTED : Editor Review fail
    REVISION_REQUESTED --> PENDING : Writer Re-submit
    
    PENDING --> APPROVED : Editor Pass
    APPROVED --> PUBLISHED : Lập lịch / Publish Now
    
    PUBLISHED --> UNPUBLISHED : Editor/Admin Gỡ bài
    UNPUBLISHED --> DRAFT : Rút về sửa cục bộ
    UNPUBLISHED --> ARCHIVED : Quá hạn / Đóng băng
    
    ARCHIVED --> [*] : Admin Xóa vĩnh viễn
    PUBLISHED --> [*] : Admin Xóa vĩnh viễn
```

---

## 4. Sơ đồ Tuần tự Nâng cao (Sequence Diagram)

Minh họa quy trình giao tiếp đồng bộ (Synchronous) khi Đăng tải Ảnh/Video - một trong số ít luồng bypass Database thông thường để bắn thẳng ra nhà mạng CDN/S3.

```mermaid
sequenceDiagram
    actor U as CMS User (Writer/Editor)
    participant C as NextJS CMS UI
    participant A as NestJS API (Guard auth)
    participant S as S3 Object Storage / CDN
    participant D as PostgreSQL

    U->>C: Bấm Upload File Ảnh
    C->>A: POST /v1/media/upload (Form/Multipart)
    Note over A: Xác thực Token + Role
    A->>A: Validate Định dạng (MIME, Extensions, File size)
    
    alt Validate thất bại
        A-->>C: 400 Bad Request
        C-->>U: Hiển thị Error Toast (Dung lượng lố 5MB)
    else Validate hợp lệ
        A->>S: Bơm Stream chunk dữ liệu vào S3 Bucket
        S-->>A: Trả về { public_s3_url }
        A->>D: INSERT Row bảng media (url, user_id, mimetype)
        D-->>A: result ID
        A-->>C: 201 Created + Metadata (URL CDN)
        C-->>U: Render Live Preview khung ảnh trong editor
    end
```

---
## ✅ Checklist nghiệm thu
- [ ] 100% sơ đồ đều được nhúng code động Mermaid để dễ dàng thay đổi version.
- [ ] Diagram không bị trùng lặp lại logic của các Data Flow trong file Kiến trúc.
- [ ] Phủ sóng các tác tử (Actor/Role) tuân thủ đúng chuẩn từ file Ủy quyền `08`.

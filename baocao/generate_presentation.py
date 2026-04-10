from __future__ import annotations

from pathlib import Path
from typing import Iterable

from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN
from pptx.util import Inches, Pt

PROJECT_ROOT = Path(__file__).resolve().parent.parent
BAOCAO_DIR = PROJECT_ROOT / "baocao"
OUTPUT_PATH = BAOCAO_DIR / "Thuyet_trinh_Nhip_Dap_Tin_Tuc_Le_Hai_Dang.pptx"

IMAGE_MAP = {
    "guest_use_case": BAOCAO_DIR / "analysis" / "use_case_guest.png",
    "role_use_case": BAOCAO_DIR / "ui_mockups" / "use_case_admin_editer_writer.png",
    "guest_flow": BAOCAO_DIR / "analysis" / "Guest_user_flow.png",
    "editor_flow": BAOCAO_DIR / "analysis" / "editer_user_flow.png",
    "state_uml": BAOCAO_DIR / "analysis" / "state_uml.png",
    "erd": BAOCAO_DIR / "analysis" / "erd.png",
    "home_ui": BAOCAO_DIR / "ui_mockups" / "Home_ui.png",
    "article_detail_ui": BAOCAO_DIR / "ui_mockups" / "Article_Detail_ui.png",
    "admin_dashboard_ui": BAOCAO_DIR / "ui_mockups" / "Admin_dashboard_ui.png",
    "user_management_ui": BAOCAO_DIR / "ui_mockups" / "User_Management_ui.png",
    "login_ui": BAOCAO_DIR / "ui_mockups" / "Login_ui.png",
    "create_article_ui": BAOCAO_DIR / "ui_mockups" / "Create_Article_ui.png",
}

# Modern & vibrant palette
COLOR_PRIMARY = RGBColor(15, 63, 136) # Darker deep blue
COLOR_SECONDARY = RGBColor(220, 53, 69) # Red accent
COLOR_TEXT = RGBColor(33, 37, 41)
COLOR_MUTED = RGBColor(73, 80, 87)
COLOR_BG = RGBColor(248, 249, 250)
COLOR_WHITE = RGBColor(255, 255, 255)

def add_background(slide) -> None:
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = COLOR_BG

def add_section_header(slide, section: str, title: str) -> None:
    banner = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE,
        Inches(0), Inches(0), Inches(13.333), Inches(0.7)
    )
    banner.fill.solid()
    banner.fill.fore_color.rgb = COLOR_PRIMARY
    banner.line.fill.background()

    sec_box = slide.shapes.add_textbox(Inches(0.4), Inches(0.12), Inches(5.0), Inches(0.4))
    sec_tf = sec_box.text_frame
    sec_tf.clear()
    sec_p = sec_tf.paragraphs[0]
    sec_p.text = section.upper()
    sec_p.font.size = Pt(18)
    sec_p.font.bold = True
    sec_p.font.color.rgb = COLOR_WHITE

    title_box = slide.shapes.add_textbox(Inches(0.5), Inches(0.85), Inches(12.3), Inches(0.9))
    title_tf = title_box.text_frame
    title_tf.clear()
    title_p = title_tf.paragraphs[0]
    title_p.text = title
    title_p.font.size = Pt(36)
    title_p.font.bold = True
    title_p.font.color.rgb = COLOR_PRIMARY

def add_bullets(
    slide,
    items: Iterable[str],
    left, top, width, height,
    font_size: int = 24,
    line_spacing: float = 1.3,
) -> None:
    box = slide.shapes.add_textbox(left, top, width, height)
    tf = box.text_frame
    tf.clear()
    tf.word_wrap = True

    items = list(items)
    if not items:
        return

    for idx, item in enumerate(items):
        paragraph = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        if not item.strip().startswith("•"):
            paragraph.text = "• " + item
        else:
            paragraph.text = item
        paragraph.level = 0
        paragraph.font.size = Pt(font_size)
        paragraph.font.color.rgb = COLOR_TEXT
        paragraph.line_spacing = line_spacing
        paragraph.space_before = Pt(8)
        paragraph.space_after = Pt(4)

def add_note(slide, text: str, left, top, width, height, font_size: int = 22) -> None:
    box = slide.shapes.add_textbox(left, top, width, height)
    tf = box.text_frame
    tf.clear()
    paragraph = tf.paragraphs[0]
    paragraph.text = text
    paragraph.alignment = PP_ALIGN.LEFT
    paragraph.font.size = Pt(font_size)
    paragraph.font.bold = True
    paragraph.font.color.rgb = COLOR_PRIMARY

def add_image_contain(slide, image_path: Path, left, top, width, height) -> None:
    with Image.open(image_path) as image:
        img_width, img_height = image.size

    box_ratio = width / height
    img_ratio = img_width / img_height

    if img_ratio >= box_ratio:
        target_width = width
        target_height = int(width / img_ratio)
        target_left = left
        target_top = top + int((height - target_height) / 2)
    else:
        target_height = height
        target_width = int(height * img_ratio)
        target_top = top
        target_left = left + int((width - target_width) / 2)

    try:
        slide.shapes.add_picture(
            str(image_path),
            target_left,
            target_top,
            width=target_width,
            height=target_height,
        )
    except Exception as e:
        print(f"Khoong ther them anh: {e}")

def add_caption(slide, text: str, left, top, width, height=Inches(0.4)) -> None:
    box = slide.shapes.add_textbox(left, top, width, height)
    tf = box.text_frame
    tf.clear()
    paragraph = tf.paragraphs[0]
    paragraph.text = text
    paragraph.alignment = PP_ALIGN.CENTER
    paragraph.font.size = Pt(16)
    paragraph.font.bold = True
    paragraph.font.color.rgb = COLOR_SECONDARY

def validate_images() -> None:
    missing = [str(path) for path in IMAGE_MAP.values() if not path.exists()]
    if missing:
        print(f"Canh bao: Khong tim thay cac anh sau:\n{chr(10).join(missing)}")

def build_presentation() -> None:
    validate_images()

    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    # Slide 1: Trang bia
    slide = prs.slides.add_slide(blank)
    add_background(slide)

    cover_bar = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE,
        Inches(0), Inches(0), Inches(13.333), Inches(1.5)
    )
    cover_bar.fill.solid()
    cover_bar.fill.fore_color.rgb = COLOR_PRIMARY
    cover_bar.line.fill.background()

    cover_title = slide.shapes.add_textbox(Inches(0.5), Inches(0.4), Inches(12.3), Inches(0.8))
    cover_title_tf = cover_title.text_frame
    cover_title_tf.clear()
    cover_title_p = cover_title_tf.paragraphs[0]
    cover_title_p.text = "BÁO CÁO ĐỒ ÁN MÔN HỌC"
    cover_title_p.alignment = PP_ALIGN.CENTER
    cover_title_p.font.size = Pt(36)
    cover_title_p.font.bold = True
    cover_title_p.font.color.rgb = COLOR_WHITE

    main_title = slide.shapes.add_textbox(Inches(0.5), Inches(2.2), Inches(12.3), Inches(1.5))
    main_tf = main_title.text_frame
    main_tf.clear()
    main_p = main_tf.paragraphs[0]
    main_p.text = "HỆ THỐNG QUẢN LÝ NỘI DUNG\nBÁO ĐIỆN TỬ NHỊP ĐẬP TIN TỨC"
    main_p.alignment = PP_ALIGN.CENTER
    main_p.font.size = Pt(48)
    main_p.font.bold = True
    main_p.font.color.rgb = COLOR_PRIMARY

    info_box = slide.shapes.add_textbox(Inches(2.0), Inches(4.5), Inches(9.3), Inches(2.0))
    info_tf = info_box.text_frame
    info_tf.clear()
    info_lines = [
        "Người thực hiện: Lê Hải Đăng",
        "MSSV: 12345678",
        "Giảng viên hướng dẫn: [Tên Giảng Viên]",
        "Ngày báo cáo: 11/04/2026",
    ]
    for idx, line in enumerate(info_lines):
        p = info_tf.paragraphs[0] if idx == 0 else info_tf.add_paragraph()
        p.text = line
        p.alignment = PP_ALIGN.CENTER
        p.font.size = Pt(26 if idx == 0 else 24)
        p.font.color.rgb = COLOR_MUTED
        if idx == 0:
            p.font.bold = True

    # Slide 2: Ly do chon de tai
    slide = prs.slides.add_slide(blank)
    add_background(slide)
    add_section_header(slide, "1. Phần Mở Đầu", "Lý do chọn đề tài")
    add_bullets(
        slide,
        [
            "Nhu cầu số hóa quy trình cập nhật và xuất bản tin tức theo thời gian thực.",
            "Luồng nghiệp vụ tinh gọn cho Writer, Editor, Admin trên cùng một nền tảng.",
            "Tối ưu hóa khả năng tìm kiếm, lọc nội dung và trải nghiệm đọc tin đa chuyên mục.",
            "Định hướng tích hợp AI tóm tắt và hệ widget dữ liệu phục vụ độc giả.",
        ],
        Inches(0.5), Inches(2.0), Inches(6.0), Inches(4.8), font_size=24
    )
    if IMAGE_MAP["home_ui"].exists():
        add_image_contain(slide, IMAGE_MAP["home_ui"], Inches(6.8), Inches(1.9), Inches(6.0), Inches(4.7))
        add_caption(slide, "Giao diện trang chủ Public Web", Inches(6.8), Inches(6.7), Inches(6.0))

    # Slide 3: Actors va use case
    slide = prs.slides.add_slide(blank)
    add_background(slide)
    add_section_header(slide, "2. Phân tích & Đặc tả", "Đối tượng sử dụng & Phạm vi chức năng")
    add_bullets(
        slide,
        [
            "Guest: Đọc tin, tìm kiếm, xem chuyên mục, theo dõi widget tài chính.",
            "Writer: Tạo nội dung, lưu nháp, cập nhật media, gửi duyệt bài.",
            "Editor: Duyệt bài viết, quản lý tags / category, xuất bản tin tức.",
            "Admin: Quản trị người dùng, hệ thống phân quyền, quản lý chung.",
        ],
        Inches(0.4), Inches(2.0), Inches(6.2), Inches(4.8), font_size=22
    )
    if IMAGE_MAP["guest_use_case"].exists():
        add_image_contain(slide, IMAGE_MAP["guest_use_case"], Inches(6.8), Inches(1.7), Inches(6.0), Inches(2.4))
    if IMAGE_MAP["role_use_case"].exists():
        add_image_contain(slide, IMAGE_MAP["role_use_case"], Inches(6.8), Inches(4.3), Inches(6.0), Inches(2.4))
    add_caption(slide, "Mô hình tương tác người dùng - Use Case", Inches(6.8), Inches(6.9), Inches(6.0))

    # Slide 4: Yeu cau chuc nang va phi chuc nang
    slide = prs.slides.add_slide(blank)
    add_background(slide)
    add_section_header(slide, "2. Phân tích & Đặc tả", "Yêu cầu chức năng & Phi chức năng")

    func_box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.5), Inches(2.0), Inches(6.0), Inches(4.7))
    func_box.fill.solid(); func_box.fill.fore_color.rgb = RGBColor(233, 240, 246)
    func_box.line.color.rgb = COLOR_PRIMARY

    non_func_box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(6.8), Inches(2.0), Inches(6.0), Inches(4.7))
    non_func_box.fill.solid(); non_func_box.fill.fore_color.rgb = RGBColor(253, 244, 245)
    non_func_box.line.color.rgb = COLOR_SECONDARY

    add_note(slide, "Yêu cầu chức năng cốt lõi", Inches(0.7), Inches(2.1), Inches(4.0), Inches(0.4), font_size=22)
    add_bullets(slide, [
        "Đăng nhập JWT cookie, bảo vệ CSRF.",
        "Trình soạn thảo WYSIWYG, phân luồng gửi duyệt chuyên sâu.",
        "Chuẩn hóa Media Library quản lý hình ảnh.",
        "Xuất bản theo lịch / Gỡ bài (Unpublish).",
        "Đọc tin public với tìm kiếm toàn văn & lọc phân loại."
    ], Inches(0.7), Inches(2.6), Inches(5.6), Inches(3.9), font_size=20)

    add_note(slide, "Yêu cầu phi chức năng", Inches(7.0), Inches(2.1), Inches(4.0), Inches(0.4), font_size=22)
    add_bullets(slide, [
        "Giao diện trực quan hóa, tinh giản thao tác cho Editor.",
        "Hiệu năng tải trang cao, Server-Side Rendering (Next.js).",
        "Kiến trúc an toàn, ngăn ngừa XSS/SQL Injection.",
        "Xử lý nền (Background job) không gây nghẽn request.",
        "Thiết kế Responsive trên mọi thiết bị di động."
    ], Inches(7.0), Inches(2.6), Inches(5.6), Inches(3.9), font_size=20)

    # Slide 5: User flow
    slide = prs.slides.add_slide(blank)
    add_background(slide)
    add_section_header(slide, "3. Thiết Kế Hệ Thống", "Luồng Nghiệp Vụ Người Dùng (User Flow)")
    
    if IMAGE_MAP["guest_flow"].exists():
        add_image_contain(slide, IMAGE_MAP["guest_flow"], Inches(0.2), Inches(1.8), Inches(6.4), Inches(4.6))
        add_caption(slide, "Flow Độc Giả (Guest)", Inches(0.2), Inches(6.6), Inches(6.4))
    if IMAGE_MAP["editor_flow"].exists():
        add_image_contain(slide, IMAGE_MAP["editor_flow"], Inches(6.7), Inches(1.8), Inches(6.4), Inches(4.6))
        add_caption(slide, "Flow Biên Tập Viên (Editor)", Inches(6.7), Inches(6.6), Inches(6.4))

    # Slide 6: State diagram
    slide = prs.slides.add_slide(blank)
    add_background(slide)
    add_section_header(slide, "3. Thiết Kế Hệ Thống", "Sơ đồ Vòng đời Bài Viết")
    
    add_bullets(slide, [
        "Chu trình chính: Bản nháp (DRAFT) → Chờ duyệt (PENDING) → Duyệt (APPROVED) → Xuất bản (PUBLISHED).",
        "Xử lý ngoại lệ: Yêu cầu sửa (REVISION_REQUESTED).",
        "Kiểm soát: Gỡ bài (UNPUBLISHED) và Lưu trữ (ARCHIVED)."
    ], Inches(0.5), Inches(1.8), Inches(12.3), Inches(1.5), font_size=22)
    
    if IMAGE_MAP["state_uml"].exists():
        add_image_contain(slide, IMAGE_MAP["state_uml"], Inches(1.0), Inches(3.4), Inches(11.3), Inches(3.7))

    # Slide 7: ERD
    slide = prs.slides.add_slide(blank)
    add_background(slide)
    add_section_header(slide, "3. Thiết Kế Hệ Thống", "Sơ đồ Thực thể Liên kết (ERD)")
    
    add_bullets(slide, [
        "Bảng Cốt lõi: USERS, ROLES, ARTICLES, CATEGORIES, TAGS.",
        "Hệ sinh thái thông tin: MEDIA_ASSETS thuận tiện nhúng ảnh/video.",
        "Quản trị dữ liệu: AUDIT_LOGS lưu lại lịch sử hành động người dùng."
    ], Inches(0.5), Inches(1.8), Inches(12.3), Inches(1.4), font_size=22)
    
    if IMAGE_MAP["erd"].exists():
        add_image_contain(slide, IMAGE_MAP["erd"], Inches(0.5), Inches(3.2), Inches(12.3), Inches(4.0))

    # Slide 8: Visual design
    slide = prs.slides.add_slide(blank)
    add_background(slide)
    add_section_header(slide, "4. Thiết Kế Giao Diện", "Phong cách & Nguyên tắc Trình bày")
    add_bullets(slide, [
        "Phong cách Modern & Clean: Bố cục lưới thẻ (card-based), dải phân cách nội dung rõ rệt.",
        "Màu sắc chủ đạo: Xanh navy & xanh nhạt tạo sự chuyên nghiệp và đáng tin cậy.",
        "Typography: Merriweather (tiêu đề chân) + Be Vietnam Pro (nội dung) tăng độ nhận diện thương hiệu báo chí.",
        "Định hướng UX: Đơn giản hóa quá trình đọc và quy trình soạn thảo cho Biên tập."
    ], Inches(0.5), Inches(1.8), Inches(12.3), Inches(1.6), font_size=22)
    
    if IMAGE_MAP["home_ui"].exists():
        add_image_contain(slide, IMAGE_MAP["home_ui"], Inches(1.5), Inches(3.5), Inches(10.3), Inches(3.3))
        add_caption(slide, "Giao diện minh họa Public Web", Inches(1.5), Inches(6.9), Inches(10.3))

    # Slide 9: Client UI
    slide = prs.slides.add_slide(blank)
    add_background(slide)
    add_section_header(slide, "4. Thiết Kế Giao Diện", "Giao Diện Khách Đọc (Client Layer)")
    if IMAGE_MAP["home_ui"].exists():
        add_image_contain(slide, IMAGE_MAP["home_ui"], Inches(0.4), Inches(1.8), Inches(6.1), Inches(4.5))
        add_caption(slide, "Trang chủ: Tin tức đa chuyên mục & Widget", Inches(0.4), Inches(6.5), Inches(6.1))
    if IMAGE_MAP["article_detail_ui"].exists():
        add_image_contain(slide, IMAGE_MAP["article_detail_ui"], Inches(6.8), Inches(1.8), Inches(6.1), Inches(4.5))
        add_caption(slide, "Trang chi tiết: Layout tập trung vào bản tin", Inches(6.8), Inches(6.5), Inches(6.1))

    # Slide 10: CMS dashboard va user management
    slide = prs.slides.add_slide(blank)
    add_background(slide)
    add_section_header(slide, "4. Thiết Kế Giao Diện", "Giao Diện Quản Trị Hệ Thống (CMS Dashboard)")
    if IMAGE_MAP["admin_dashboard_ui"].exists():
        add_image_contain(slide, IMAGE_MAP["admin_dashboard_ui"], Inches(0.4), Inches(1.8), Inches(6.1), Inches(4.6))
        add_caption(slide, "Bảng Điều khiển: Thống kê & Quản lý Bài", Inches(0.4), Inches(6.6), Inches(6.1))
    if IMAGE_MAP["user_management_ui"].exists():
        add_image_contain(slide, IMAGE_MAP["user_management_ui"], Inches(6.8), Inches(1.8), Inches(6.1), Inches(4.6))
        add_caption(slide, "Quản trị viên: Phân quyền & Giám sát Users", Inches(6.8), Inches(6.6), Inches(6.1))

    # Slide 11: Editor tools
    slide = prs.slides.add_slide(blank)
    add_background(slide)
    add_section_header(slide, "4. Thiết Kế Giao Diện", "Công Cụ Tòa Soạn Báo")
    if IMAGE_MAP["login_ui"].exists():
        add_image_contain(slide, IMAGE_MAP["login_ui"], Inches(0.6), Inches(1.8), Inches(5.6), Inches(4.6))
        add_caption(slide, "Cổng Đăng nhập Bảo mật Cao", Inches(0.6), Inches(6.6), Inches(5.6))
    if IMAGE_MAP["create_article_ui"].exists():
        add_image_contain(slide, IMAGE_MAP["create_article_ui"], Inches(6.5), Inches(1.8), Inches(6.4), Inches(4.6))
        add_caption(slide, "Môi trường Soạn thảo WYSIWYG Hiện đại", Inches(6.5), Inches(6.6), Inches(6.4))

    # Slide 12: Cong nghe su dung
    slide = prs.slides.add_slide(blank)
    add_background(slide)
    add_section_header(slide, "5. Công Nghệ Áp Dụng", "Hệ Thống Tiên Tiến (Tech Stack)")

    tech_box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(2.0), Inches(11.7), Inches(4.7))
    tech_box.fill.solid()
    tech_box.fill.fore_color.rgb = RGBColor(241, 245, 249)
    tech_box.line.color.rgb = COLOR_PRIMARY

    add_bullets(slide, [
        "Frontend:  Next.js 15, React 18, TypeScript, TailwindCSS cho trải nghiệm mượt mà.",
        "Backend:  NestJS 11, Prisma ORM, PostgreSQL xử lý dữ liệu tin tức mạnh mẽ.",
        "Tối ưu Background:  BullMQ Worker & Redis cho tiến trình nền và AI Summarize.",
        "Triển khai:  Docker Compose, Prometheus & Grafana để quản lý trạng thái máy chủ.",
        "Lộ trình tiếp diễn:  Tuyệt đối hóa tốc độ phân phối và E2E Testing với Playwright."
    ], Inches(1.2), Inches(2.4), Inches(10.9), Inches(3.9), font_size=24, line_spacing=1.35)

    # Slide 13: Ket luan
    slide = prs.slides.add_slide(blank)
    add_background(slide)
    add_section_header(slide, "6. Kết Luận", "Thành tựu và Bước tiếp theo")

    done_box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.5), Inches(2.0), Inches(6.0), Inches(4.5))
    done_box.fill.solid(); done_box.fill.fore_color.rgb = RGBColor(230, 244, 234)
    done_box.line.color.rgb = RGBColor(52, 131, 71)

    next_box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(6.8), Inches(2.0), Inches(6.0), Inches(4.5))
    next_box.fill.solid(); next_box.fill.fore_color.rgb = RGBColor(255, 243, 224)
    next_box.line.color.rgb = RGBColor(230, 100, 0)

    add_note(slide, "Đã Đạt Được", Inches(0.8), Inches(2.3), Inches(4.0), Inches(0.5), font_size=26)
    add_bullets(slide, [
        "Đặc tả cực ký hoàn thiện quy trình tòa soạn.",
        "Hệ thống hóa thiết kế UI/UX theo tiêu chuẩn.",
        "Tuyệt đối hóa tính an toàn dữ liệu và flow duyệt.",
        "Xác lập Base/Architecture hoàn chỉnh."
    ], Inches(0.8), Inches(2.9), Inches(5.4), Inches(3.2), font_size=22)

    add_note(slide, "Tiếp Theo (Bứt Phá)", Inches(7.1), Inches(2.3), Inches(4.0), Inches(0.5), font_size=26)
    add_bullets(slide, [
        "Nối thông API và Render Front-end Next.js.",
        "Mở khóa khối xử lý AI Background Process.",
        "Triển khai Production, Cache Redis tối đa truy xuất.",
        "Load test / Security test hoàn chỉnh bản Beta."
    ], Inches(7.1), Inches(2.9), Inches(5.4), Inches(3.2), font_size=22)

    closing = slide.shapes.add_textbox(Inches(0.0), Inches(6.8), Inches(13.333), Inches(0.6))
    closing_tf = closing.text_frame
    closing_tf.clear()
    closing_p = closing_tf.paragraphs[0]
    closing_p.text = "CẢM ƠN HỘI ĐỒNG BAN GIÁM KHẢO ĐÃ LẮNG NGHE & GÓP Ý!"
    closing_p.alignment = PP_ALIGN.CENTER
    closing_p.font.size = Pt(26)
    closing_p.font.bold = True
    closing_p.font.color.rgb = COLOR_PRIMARY

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    prs.save(OUTPUT_PATH)


if __name__ == "__main__":
    build_presentation()
    print(f"\nDa tao xong file PowerPoint: {OUTPUT_PATH}")

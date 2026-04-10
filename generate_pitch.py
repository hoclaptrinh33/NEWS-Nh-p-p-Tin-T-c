from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.enum.shapes import MSO_SHAPE
import os

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)

# Colors
COLOR_PRIMARY = RGBColor(41, 128, 185)
COLOR_SECONDARY = RGBColor(52, 152, 219)
COLOR_TEXT_DARK = RGBColor(44, 62, 80)
COLOR_TEXT_LIGHT = RGBColor(127, 140, 141)
COLOR_BG = RGBColor(250, 251, 252)
COLOR_HINT = RGBColor(230, 126, 34)
COLOR_WHITE = RGBColor(255, 255, 255)

def apply_background(slide):
    background = slide.background
    fill = background.fill
    fill.solid()
    fill.fore_color.rgb = COLOR_BG

    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), prs.slide_width, Inches(0.2))
    bar.fill.solid()
    bar.fill.fore_color.rgb = COLOR_PRIMARY
    bar.line.fill.background()

def add_title(slide, text):
    title_box = slide.shapes.add_textbox(Inches(0.5), Inches(0.4), Inches(12.33), Inches(0.8))
    tf = title_box.text_frame
    tf.text = text
    p = tf.paragraphs[0]
    p.font.size = Pt(38)
    p.font.bold = True
    p.font.color.rgb = COLOR_PRIMARY

def add_bullet_list(slide, items, left=0.5, top=1.5, width=12.33, height=5.5):
    txBox = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = txBox.text_frame
    tf.word_wrap = True
    for i, item in enumerate(items):
        if i == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        p.text = item['text']
        p.level = item.get('level', 0)
        p.space_before = Pt(12)
        p.font.size = Pt(item.get('size', 26 if p.level == 0 else 22))
        p.font.color.rgb = item.get('color', COLOR_TEXT_DARK)
        if item.get('bold'): p.font.bold = True
        if item.get('italic'): p.font.italic = True

def add_mockup_framework(slide, text, left, top, width, height):
    shape = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(left), Inches(top), Inches(width), Inches(height))
    shape.fill.solid()
    shape.fill.fore_color.rgb = RGBColor(240, 243, 244)
    shape.line.color.rgb = COLOR_SECONDARY
    shape.line.width = Pt(3)
    shape.line.dash_style = 4
    
    tf = shape.text_frame
    tf.margin_top = Inches(height/2 - 0.7)
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    p.text = text
    p.font.size = Pt(20)
    p.font.color.rgb = COLOR_TEXT_LIGHT
    p.font.italic = True

# --- SLIDE 1: BÌA ---
slide = prs.slides.add_slide(prs.slide_layouts[6])
slide.background.fill.solid()
slide.background.fill.fore_color.rgb = COLOR_BG

bar_top = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), prs.slide_width, Inches(0.5))
bar_top.fill.solid()
bar_top.fill.fore_color.rgb = COLOR_PRIMARY
bar_top.line.fill.background()

bar_bottom = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(7.0), prs.slide_width, Inches(0.5))
bar_bottom.fill.solid()
bar_bottom.fill.fore_color.rgb = COLOR_PRIMARY
bar_bottom.line.fill.background()

tb = slide.shapes.add_textbox(Inches(1), Inches(2), Inches(11.33), Inches(2))
tb.text_frame.word_wrap = True
p = tb.text_frame.paragraphs[0]
p.alignment = PP_ALIGN.CENTER
p.text = "HỆ THỐNG QUẢN LÝ BÁO CHÍ & TIN TỨC SỐ HÓA\n(NEWS CMS)"
p.font.size = Pt(46)
p.font.bold = True
p.font.color.rgb = COLOR_PRIMARY

tb2 = slide.shapes.add_textbox(Inches(1), Inches(4.5), Inches(11.33), Inches(2))
p2 = tb2.text_frame.paragraphs[0]
p2.alignment = PP_ALIGN.CENTER
p2.text = "Sinh viên thực hiện: Lê Hải Đăng | MSSV: [12345678]\nGiảng viên hướng dẫn: [Tên Giảng Viên Đệm]"
p2.font.size = Pt(24)
p2.font.color.rgb = COLOR_TEXT_DARK

# --- SLIDE 2: MỞ ĐẦU ---
slide = prs.slides.add_slide(prs.slide_layouts[6])
apply_background(slide)
add_title(slide, "1. Lý do thiết lập đề tài")
add_bullet_list(slide, [
    {"text": "Nhu cầu thực tiễn:", "bold": True},
    {"text": "Cực đại hóa tốc độ cập nhật tin tức số; Định hình quy trình tòa soạn thời gian thực.", "level": 1},
    {"text": "Kế hoạch triển khai:", "bold": True},
    {"text": "Xây dựng Hệ thống Quản trị Nội dung (CMS) tinh gọn; Đặc thù hóa luồng nghiệp vụ báo chí.", "level": 1},
    {"text": "💡 Lựa chọn nền tảng nội bộ (In-house System):", "bold": True, "color": COLOR_HINT, "size": 24},
    {"text": "Tối ưu hóa điểm chạm (Touchpoints), loại bỏ độ trễ của các hệ thống CMS đại trà.", "level": 1, "italic": True},
    {"text": "Bảo tồn tính toàn vẹn của quy trình biên tập đa cấp.", "level": 1, "italic": True}
])

# --- SLIDE 3: PHÂN TÍCH HỆ THỐNG - ĐỐI TƯỢNG SỬ DỤNG ---
slide = prs.slides.add_slide(prs.slide_layouts[6])
apply_background(slide)
add_title(slide, "2. Phân loại đối tượng (Actors)")
add_bullet_list(slide, [
    {"text": "Độc giả (Guest):", "bold": True},
    {"text": "Tối ưu hóa Tương tác người dùng (UX) và năng lực truy xuất thông tin.", "level": 1},
    {"text": "Biên tập viên (Editor):", "bold": True},
    {"text": "Kiểm soát vòng đời bài viết cá nhân; Cực đại hóa hiệu suất biên tập.", "level": 1},
    {"text": "Quản trị viên (Admin):", "bold": True},
    {"text": "Phân bổ quyền hạn hệ thống; Điều phối hệ thống danh mục và luồng kiểm duyệt.", "level": 1},
    {"text": "💡 Tư duy bảo mật phân quyền:", "bold": True, "color": COLOR_HINT, "size": 24},
    {"text": "Thiết lập lưới Rào cản chất lượng (Quality Gates); Chặn đứng sự cố vi phạm nội dung xuất bản.", "level": 1, "italic": True}
])

# --- SLIDE 4: YÊU CẦU PHI CHỨC NĂNG ---
slide = prs.slides.add_slide(prs.slide_layouts[6])
apply_background(slide)
add_title(slide, "3. Yêu cầu Hệ thống Cốt lõi")
add_bullet_list(slide, [
    {"text": "Danh mục Tính năng Cốt lõi (Core Features):", "bold": True},
    {"text": "Xác thực định danh; Quy trình duyệt đa cấp; Cấu trúc danh mục; Công cụ soạn thảo chuyên sâu.", "level": 1},
    {"text": "Nhóm Tiêu chuẩn Kỹ thuật (Non-Functional Requirements):", "bold": True},
    {"text": "Mô hình Trực quan hóa dữ liệu (UI/UX) đạt chuẩn ngành.", "level": 1},
    {"text": "Tối đa hóa Hiệu năng (Performance) hồi đáp máy chủ.", "level": 1},
    {"text": "Bảo đảm Tính tương thích (Responsive) đa thiết bị hiển thị.", "level": 1},
    {"text": "💡 Tầm quan trọng của Tiêu chuẩn Kỹ thuật:", "bold": True, "color": COLOR_HINT, "size": 24},
    {"text": "Thu hẹp thời gian tải trang; Giảm thiểu Tỷ lệ thoát (Bounce Rate) của khách viếng thăm.", "level": 1, "italic": True}
])

# --- SLIDE 5: THIẾT KẾ USE CASE ---
slide = prs.slides.add_slide(prs.slide_layouts[6])
apply_background(slide)
add_title(slide, "4. Thiết kế hệ thống: Khung Tương tác (Use Case)")
add_mockup_framework(slide, "[KHUNG GHIM ẢNH 1: Bấm chuột phải tại đây -> Change Picture -> Chọn ảnh Sơ đồ Use Case của bạn]", 0.5, 1.5, 7.5, 5.5)
add_bullet_list(slide, [
    {"text": "Định hướng Kiến trúc:", "bold": True, "size": 22},
    {"text": "Tách bạch Tầng Giao diện (Client) và Tầng Quản trị (CMS Dashboard).", "level":0, "size": 20},
    {"text": "Xây dựng Quản trị viên thành chốt chặn dữ liệu (Data Gatekeeper).", "level":0, "size": 20}
], left=8.2, top=2.5, width=4.8, height=3.5)

# --- SLIDE 6: THIẾT KẾ ERD ---
slide = prs.slides.add_slide(prs.slide_layouts[6])
apply_background(slide)
add_title(slide, "5. Thiết kế hệ thống: Mạng Thực thể (ERD)")
add_mockup_framework(slide, "[KHUNG GHIM ẢNH 2: Bấm chuột phải tại đây -> Change Picture -> Chọn ảnh Sơ đồ Database ERD của bạn]", 0.5, 1.5, 7.5, 5.5)
add_bullet_list(slide, [
    {"text": "Cấu trúc Cơ sở dữ liệu:", "bold": True, "size": 22},
    {"text": "Tổ hợp Thực thể trọng điểm: Users, Articles, Categories.", "level":0, "size": 20},
    {"text": "💡 Chiến lược Phân vùng Dữ liệu:", "bold": True, "color": COLOR_HINT, "size": 20},
    {"text": "Thiết lập Tính toàn vẹn Dữ liệu (Referential Integrity); Trải đường cho Năng lực Mở rộng Kiến trúc (Scalability).", "level":0, "size": 18, "italic": True}
], left=8.2, top=2.5, width=4.8, height=3.5)

# --- SLIDE 7: GIAO DIỆN CLIENT ---
slide = prs.slides.add_slide(prs.slide_layouts[6])
apply_background(slide)
add_title(slide, "6. Thiết kế Trực quan: Tầng Client")
add_mockup_framework(slide, "[KHUNG GHIM ẢNH 3: Bấm chuột phải tại đây -> Change Picture -> Chọn ảnh Giao diện Web Người Dùng (Client)]", 0.5, 1.5, 6.5, 5.5)
add_bullet_list(slide, [
    {"text": "Tư duy Thiết kế (Design Thinking):", "bold": True, "size": 22},
    {"text": "Quy chuẩn Hệ thống Lưới (Grid System); Đồng bộ hóa nhận diện.", "level":0, "size": 20},
    {"text": "Tích hợp hoàn hảo Tính tương thích (Responsive).", "level":0, "size": 20},
    {"text": "💡 Triết lý Tối giản (Minimalism) làm lõi:", "bold": True, "color": COLOR_HINT, "size": 22},
    {"text": "Loại trừ triệt để các khối đồ họa dư thừa; Điều hướng tiêu điểm tập trung trực tiếp vào Nội dung trọng tâm.", "level":0, "size": 20, "italic": True}
], left=7.3, top=2.5, width=5.8, height=3.5)

# --- SLIDE 8: GIAO DIỆN ADMIN ---
slide = prs.slides.add_slide(prs.slide_layouts[6])
apply_background(slide)
add_title(slide, "7. Thiết kế Trực quan: Tầng Admin Dashboard")
add_mockup_framework(slide, "[KHUNG GHIM ẢNH 4: Bấm chuột phải tại đây -> Change Picture -> Chọn ảnh Giao diện CMS làm việc của Editor]", 0.5, 1.5, 6.5, 5.5)
add_bullet_list(slide, [
    {"text": "Tối ưu hóa Luồng Nghiệp vụ:", "bold": True, "size": 22},
    {"text": "Nhúng trực tiếp Tổ hợp Soạn thảo Văn bản chuyên sâu.", "level":0, "size": 20},
    {"text": "💡 Giải pháp Cấu trúc Giao diện song song:", "bold": True, "color": COLOR_HINT, "size": 22},
    {"text": "Hình thái Hai cột (Two-column layout): Phân rã ranh giới giữa Vùng Biên soạn và Bảng Công cụ cấu hình. Triệt tiêu quãng trượt (scroll) thừa, đẩy giới hạn hiệu suất trực quan.", "level":0, "size": 20, "italic": True}
], left=7.3, top=2.5, width=5.8, height=3.5)

# --- SLIDE 9: CÔNG NGHỆ CHỌN LỰA ---
slide = prs.slides.add_slide(prs.slide_layouts[6])
apply_background(slide)
add_title(slide, "8. Cấu trúc Nền tảng Công nghệ")
add_bullet_list(slide, [
    {"text": "Kiến trúc Giao thức Máy khách (Frontend):", "bold": True},
    {"text": "Phân hệ React/Next.js: Kiểm soát Server-Side Rendering (Cực đại SEO).", "level":1, "size":24},
    {"text": "Thư viện Tailwind CSS: Ưu tiên tính đa năng cục bộ (Utility-first).", "level":1, "size":24},
    {"text": "Kiến trúc Giao thức Máy chủ (Backend):", "bold": True},
    {"text": "Phân hệ NestJS API & Lõi Cơ sở dữ liệu PostgreSQL.", "level":1, "size":24},
    {"text": "💡 Chiến lược Đầu tư Nền tảng:", "bold": True, "color": COLOR_HINT, "size": 26},
    {"text": "Trị liệu bài toán Nhu cầu chịu tải tức thì (High Concurrency). Áp dụng mô chuẩn Enterprise nhằm phòng ngừa Rủi ro Nợ Kỹ thuật (Technical Debt).", "level": 1, "italic": True}
])

# --- SLIDE 10: TỔNG KẾT ---
slide = prs.slides.add_slide(prs.slide_layouts[6])
apply_background(slide)
add_title(slide, "9. Kết luận & Viễn cảnh Triển khai")
add_bullet_list(slide, [
    {"text": "Cột mốc Đã Hoàn thiện:", "bold": True},
    {"text": "Đặc tả các luồng ranh giới Quyền hạn và Nghiệp vụ Tòa soạn.", "level": 1},
    {"text": "Đóng băng cấu trúc Trực quan hóa dữ liệu Client/CMS mức phân tích.", "level": 1},
    {"text": "Lộ trình Khai triển Giai đoạn 2:", "bold": True},
    {"text": "Kiến trúc hóa vật lý Cơ sở dữ liệu & Cấu trúc luồng API.", "level": 1},
    {"text": "Ánh xạ Dữ liệu Frontend - Tái tạo nội dung động tức thời.", "level": 1},
    {"text": "Tích hợp Khối Trí tuệ Nhân tạo - Tự động hóa tiến trình tóm lược dữ liệu.", "level": 1}
])

# --- END ---
slide = prs.slides.add_slide(prs.slide_layouts[6])
slide.background.fill.solid()
slide.background.fill.fore_color.rgb = COLOR_PRIMARY
tb = slide.shapes.add_textbox(Inches(1), Inches(3), Inches(11.33), Inches(2))
p = tb.text_frame.paragraphs[0]
p.alignment = PP_ALIGN.CENTER
p.text = "CẢM ƠN HỘI ĐỒNG ĐÃ DÀNH THỜI GIAN THEO DÕI!"
p.font.size = Pt(40)
p.font.bold = True
p.font.color.rgb = COLOR_WHITE

prs.save("Bao_Cao_Tien_Do_News_CMS.pptx")
print("Presentation updated successfully.")

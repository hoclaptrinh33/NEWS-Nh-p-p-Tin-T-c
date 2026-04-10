import Link from "next/link";

export function PublicFooter() {
  return (
    <footer
      style={{
        marginTop: "3rem",
        borderTop: "1px solid var(--border-soft)",
        background: "color-mix(in srgb, var(--color-surface), transparent 8%)",
      }}
    >
      <div className="page-shell" style={{ padding: "1.75rem 0 2rem" }}>
        <p style={{ margin: 0, fontWeight: 700, fontFamily: "var(--font-heading), serif" }}>
          Nhịp Đập Tin Tức
        </p>
        <p className="meta-text" style={{ marginTop: "0.45rem" }}>
          Nền tảng tin tức số với luồng đọc nhanh, rõ ràng và ưu tiên dữ liệu đã kiểm chứng.
        </p>
        <div style={{ display: "flex", gap: "0.85rem", flexWrap: "wrap", marginTop: "0.8rem" }}>
          <Link href="/tim-kiem">Tìm kiếm</Link>
          <Link href="/chuyen-muc/thoi-su">Chuyên mục</Link>
          <Link href="/tag/chuyen-doi-so">Tag nổi bật</Link>
        </div>
      </div>
    </footer>
  );
}

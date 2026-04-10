import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page-shell" style={{ padding: "3rem 0 5rem" }}>
      <section className="surface" style={{ padding: "2rem", textAlign: "center" }}>
        <p className="kicker">404</p>
        <h1 className="section-title" style={{ marginTop: "0.5rem" }}>
          Không tìm thấy nội dung bạn đang cần
        </h1>
        <p className="meta-text" style={{ marginTop: "0.75rem" }}>
          Liên kết có thể đã thay đổi hoặc bài viết đã được gỡ khỏi chuyên mục.
        </p>
        <Link
          href="/"
          style={{
            display: "inline-block",
            marginTop: "1.25rem",
            padding: "0.65rem 1rem",
            borderRadius: "999px",
            border: "1px solid var(--border-soft)",
            background: "var(--color-surface-soft)",
            fontWeight: 600,
          }}
        >
          Quay về trang chủ
        </Link>
      </section>
    </main>
  );
}

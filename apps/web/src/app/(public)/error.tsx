"use client";

import { useEffect } from "react";

export default function PublicError({
  error,
  reset,
}: Readonly<{
  error: Error;
  reset: () => void;
}>) {
  useEffect(() => {
    // Giữ log gọn để hỗ trợ truy vết lỗi tại client.
    console.error("Public route error", error);
  }, [error]);

  return (
    <div className="page-shell" style={{ padding: "2rem 0 3rem" }}>
      <section className="surface" style={{ padding: "1.5rem" }}>
        <p className="kicker">Lỗi hệ thống</p>
        <h2 className="section-title" style={{ marginTop: "0.35rem" }}>
          Không thể tải dữ liệu trang công khai
        </h2>
        <p className="meta-text" style={{ marginTop: "0.7rem" }}>
          Vui lòng thử lại. Nếu lỗi tiếp diễn, đội vận hành sẽ kiểm tra ngay.
        </p>
        <button
          type="button"
          onClick={reset}
          style={{
            marginTop: "1rem",
            border: "1px solid var(--border-soft)",
            borderRadius: "999px",
            padding: "0.55rem 0.95rem",
            background: "var(--color-surface-soft)",
            color: "var(--color-text-primary)",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Tải lại trang
        </button>
      </section>
    </div>
  );
}

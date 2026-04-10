import Link from "next/link";
import { ThemeToggle } from "@/components/layout/theme-toggle";

const PUBLIC_NAV = [
  { href: "/", label: "Trang chủ" },
  { href: "/chuyen-muc/thoi-su", label: "Thời sự" },
  { href: "/chuyen-muc/kinh-te", label: "Kinh tế" },
  { href: "/chuyen-muc/do-thi", label: "Đô thị" },
  { href: "/tim-kiem", label: "Tìm kiếm" },
];

export function PublicHeader() {
  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 20,
        backdropFilter: "blur(14px)",
        borderBottom: "1px solid var(--border-soft)",
        background: "color-mix(in srgb, var(--color-bg), transparent 15%)",
      }}
    >
      <div
        className="page-shell"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem",
          padding: "0.85rem 0",
        }}
      >
        <Link
          href="/"
          style={{
            color: "var(--color-text-primary)",
            fontFamily: "var(--font-heading), serif",
            fontWeight: 700,
            letterSpacing: "0.01em",
            fontSize: "1.25rem",
          }}
        >
          Nhịp Đập Tin Tức
        </Link>

        <nav aria-label="Điều hướng chính">
          <ul
            style={{
              margin: 0,
              padding: 0,
              listStyle: "none",
              display: "flex",
              alignItems: "center",
              gap: "0.65rem",
              flexWrap: "wrap",
              justifyContent: "flex-end",
            }}
          >
            {PUBLIC_NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  style={{
                    display: "inline-block",
                    padding: "0.4rem 0.7rem",
                    borderRadius: "999px",
                    border: "1px solid transparent",
                    color: "var(--color-text-primary)",
                    fontSize: "0.92rem",
                    fontWeight: 600,
                  }}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <ThemeToggle />
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}

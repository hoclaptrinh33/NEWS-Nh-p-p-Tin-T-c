import Link from "next/link";
import type { ArticleCard } from "@/lib/contracts";

type RelatedArticlesProps = {
  items: ArticleCard[];
};

export function RelatedArticles({ items }: RelatedArticlesProps) {
  if (!items.length) {
    return null;
  }

  return (
    <aside
      className="surface"
      style={{
        padding: "1rem",
      }}
    >
      <p className="kicker">Bài liên quan</p>
      <h2 className="section-title" style={{ marginTop: "0.35rem", fontSize: "1.35rem" }}>
        Có thể bạn muốn đọc tiếp
      </h2>

      <ul style={{ listStyle: "none", margin: "0.85rem 0 0", padding: 0, display: "grid", gap: "0.7rem" }}>
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={`/tin-tuc/${item.slug}`}
              style={{
                fontWeight: 700,
                color: "var(--color-text-primary)",
                fontFamily: "var(--font-heading), serif",
              }}
            >
              {item.title}
            </Link>
            <p className="meta-text" style={{ margin: "0.35rem 0 0" }}>
              {item.excerpt}
            </p>
          </li>
        ))}
      </ul>
    </aside>
  );
}

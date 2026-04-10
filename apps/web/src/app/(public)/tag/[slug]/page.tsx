import Link from "next/link";
import { searchPublicArticles } from "@/lib/api-client";

type TagPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export const dynamic = "force-dynamic";

export default async function TagPage({ params }: TagPageProps) {
  const { slug } = await params;
  const query = slug.replaceAll("-", " ");
  const payload = await searchPublicArticles({ q: query, page: 1, pageSize: 12 });

  return (
    <div className="page-shell" style={{ padding: "1.15rem 0 2.6rem" }}>
      <section className="surface" style={{ padding: "1.1rem" }}>
        <p className="kicker">Tag</p>
        <h1 className="section-title" style={{ marginTop: "0.35rem" }}>
          Chủ đề: #{query}
        </h1>
        <p className="meta-text" style={{ marginTop: "0.65rem" }}>
          Gợi ý nội dung liên quan theo từ khóa tag.
        </p>
      </section>

      <ul style={{ listStyle: "none", margin: "0.95rem 0 0", padding: 0, display: "grid", gap: "0.75rem" }}>
        {payload.results.map((item) => (
          <li key={item.id} className="surface" style={{ padding: "0.9rem" }}>
            <h2 style={{ margin: 0, fontSize: "1.05rem" }}>
              <Link href={`/tin-tuc/${item.slug}`} style={{ color: "var(--color-text-primary)" }}>
                {item.title}
              </Link>
            </h2>
            <p className="meta-text" style={{ margin: "0.45rem 0 0" }}>
              {item.excerpt}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

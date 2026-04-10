import { ArticleCard } from "@/components/news/article-card";
import { searchPublicArticles } from "@/lib/api-client";

type CategoryPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export const dynamic = "force-dynamic";

const CATEGORY_NAME_MAP: Record<string, string> = {
  "thoi-su": "Thời sự",
  "kinh-te": "Kinh tế",
  "do-thi": "Đô thị",
  "the-thao": "Thể thao",
  "du-lich": "Du lịch",
};

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const payload = await searchPublicArticles({
    category: slug,
    page: 1,
    pageSize: 12,
  });

  const readableCategory = CATEGORY_NAME_MAP[slug] ?? slug.replaceAll("-", " ");

  return (
    <div className="page-shell" style={{ padding: "1.15rem 0 2.6rem" }}>
      <section className="surface" style={{ padding: "1.1rem" }}>
        <p className="kicker">Chuyên mục</p>
        <h1 className="section-title" style={{ marginTop: "0.35rem" }}>
          Chuyên mục: {readableCategory}
        </h1>
        <p className="meta-text" style={{ marginTop: "0.65rem" }}>
          Tổng số bài: {payload.pagination.totalItems}
        </p>
      </section>

      {!payload.results.length && (
        <section className="surface" style={{ marginTop: "0.9rem", padding: "0.95rem" }}>
          <p style={{ margin: 0 }}>Chưa có bài viết nào trong chuyên mục này ở thời điểm hiện tại.</p>
        </section>
      )}

      {!!payload.results.length && (
        <section
          style={{
            marginTop: "0.95rem",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
            gap: "0.85rem",
          }}
        >
          {payload.results.map((item) => (
            <ArticleCard key={item.id} article={item} />
          ))}
        </section>
      )}
    </div>
  );
}

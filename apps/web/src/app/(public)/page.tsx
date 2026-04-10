import Link from "next/link";
import { HighlightPanel } from "@/components/news/highlight-panel";
import { NewsBlock } from "@/components/news/news-block";
import { WidgetRail } from "@/components/widgets/widget-rail";
import { getPublicHomeData } from "@/lib/api-client";

export const revalidate = 120;

export default async function HomePage() {
  const homeData = await getPublicHomeData(6);

  const articleLookup = new Map(
    homeData.blocks.flatMap((block) => block.articles.map((article) => [article.slug, article] as const)),
  );

  const highlightItems = homeData.highlights.slice(0, 6).map((item) => {
    const matchedArticle = articleLookup.get(item.slug);

    return {
      ...item,
      coverImageUrl: item.coverImageUrl ?? matchedArticle?.coverImageUrl ?? null,
      categorySlug: item.categorySlug || matchedArticle?.categorySlug,
      categoryName: item.categoryName || matchedArticle?.categoryName,
      publishedAt: item.publishedAt || matchedArticle?.publishedAt,
    };
  });

  const sortedHighlightItems = [...highlightItems].sort((left, right) => {
    const scoreDiff = right.score - left.score;
    if (scoreDiff !== 0) {
      return scoreDiff;
    }

    const rightTs = right.publishedAt ? new Date(right.publishedAt).getTime() : 0;
    const leftTs = left.publishedAt ? new Date(left.publishedAt).getTime() : 0;
    return rightTs - leftTs;
  });

  return (
    <div className="page-shell" style={{ padding: "1.2rem 0 2.6rem" }}>
      <section className="surface fade-up" style={{ padding: "1.15rem" }}>
        <p className="kicker">Bản tin đầu ngày</p>
        <h1 className="section-title" style={{ marginTop: "0.45rem", fontSize: "clamp(1.65rem, 3.9vw, 2.4rem)" }}>
          Tin tức theo nhịp sống Việt Nam, ưu tiên nội dung quan trọng trước
        </h1>

        {!!homeData.trendingTags?.length && (
          <div
            style={{
              marginTop: "0.95rem",
              display: "flex",
              gap: "0.55rem",
              flexWrap: "wrap",
            }}
          >
            {homeData.trendingTags.map((tag) => (
              <Link key={tag.slug} className="pill" href={`/tag/${tag.slug}`}>
                #{tag.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      <HighlightPanel highlights={sortedHighlightItems} />

      <WidgetRail widgets={homeData.widgets} />

      {homeData.blocks.map((block) => (
        <NewsBlock key={block.id} block={block} />
      ))}
    </div>
  );
}

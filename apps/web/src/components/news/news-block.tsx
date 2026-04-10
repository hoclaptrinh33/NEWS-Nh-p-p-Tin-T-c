import Link from "next/link";
import { ArticleCard } from "@/components/news/article-card";
import { NewsImage } from "@/components/news/news-image";
import { TrackedArticleLink } from "@/components/telemetry/tracked-article-link";
import type { HomepageBlock } from "@/lib/contracts";

type NewsBlockProps = {
  block: HomepageBlock;
};

export function NewsBlock({ block }: NewsBlockProps) {
  const [leadArticle, ...remainingArticles] = block.articles;
  const sideArticles = remainingArticles.slice(0, 4);
  const tailArticles = remainingArticles.slice(4);

  return (
    <section style={{ marginTop: "1.25rem" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1rem",
        }}
      >
        <div>
          <p className="kicker">Khối nội dung</p>
          <h2 className="section-title" style={{ marginTop: "0.3rem" }}>
            {block.title}
          </h2>
        </div>
        <Link className="pill" href={`/chuyen-muc/${block.slug}`}>
          Xem toàn bộ
        </Link>
      </div>

      {leadArticle && (
        <div className="news-block-feature-grid" style={{ marginTop: "0.9rem" }}>
          <ArticleCard article={leadArticle} variant="lead" />

          {!!sideArticles.length && (
            <aside className="surface" style={{ padding: "0.75rem" }}>
              <h3
                style={{
                  margin: "0.15rem 0 0",
                  fontFamily: "var(--font-heading), serif",
                  fontSize: "1.08rem",
                  lineHeight: 1.35,
                }}
              >
                Tin mới trong mục {block.title.toLowerCase()}
              </h3>

              <ul style={{ listStyle: "none", margin: "0.65rem 0 0", padding: 0, display: "grid", gap: "0.65rem" }}>
                {sideArticles.map((article) => (
                  <li key={`${block.id}-side-${article.id}`}>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "100px minmax(0, 1fr)",
                        gap: "0.6rem",
                        alignItems: "start",
                      }}
                    >
                      <div className="news-image-frame" style={{ aspectRatio: "4 / 3" }}>
                        <NewsImage
                          src={article.coverImageUrl}
                          alt={article.title}
                          categorySlug={article.categorySlug}
                          sizes="100px"
                        />
                      </div>

                      <div>
                        <p className="meta-text" style={{ margin: 0 }}>
                          {article.categoryName}
                        </p>
                        <h4
                          style={{
                            margin: "0.25rem 0 0",
                            fontFamily: "var(--font-heading), serif",
                            fontSize: "1rem",
                            lineHeight: 1.35,
                          }}
                        >
                          <TrackedArticleLink
                            href={`/tin-tuc/${article.slug}`}
                            articleId={article.id}
                            surface="home_block"
                            slot={`block-side-${article.id}`}
                            className="headline-link"
                          >
                            {article.title}
                          </TrackedArticleLink>
                        </h4>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </div>
      )}

      {!!tailArticles.length && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "0.9rem",
            marginTop: "0.9rem",
          }}
        >
          {tailArticles.map((article) => (
            <ArticleCard key={`${block.id}-${article.id}`} article={article} variant="compact" />
          ))}
        </div>
      )}
    </section>
  );
}

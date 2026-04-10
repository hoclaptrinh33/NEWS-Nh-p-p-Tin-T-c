import Link from "next/link";
import { NewsImage } from "@/components/news/news-image";
import { TrackedArticleLink } from "@/components/telemetry/tracked-article-link";
import type { ArticleCard as ArticleCardType } from "@/lib/contracts";

type ArticleCardVariant = "standard" | "compact" | "lead";

type ArticleCardProps = {
  article: ArticleCardType;
  variant?: ArticleCardVariant;
};

function formatPublishedAt(isoTime: string): string {
  const time = new Date(isoTime);
  if (Number.isNaN(time.getTime())) {
    return "Vừa cập nhật";
  }

  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(time);
}

export function ArticleCard({ article, variant = "standard" }: ArticleCardProps) {
  const isCompact = variant === "compact";
  const isLead = variant === "lead";

  const titleSize = isLead ? "1.28rem" : isCompact ? "1rem" : "1.12rem";
  const imageAspectRatio = isLead ? "16 / 9" : isCompact ? "16 / 10" : "16 / 10";

  return (
    <article
      className="surface fade-up"
      style={{
        padding: isCompact ? "0.8rem" : "0.95rem",
        display: "grid",
        gap: "0.72rem",
        height: "100%",
      }}
    >
      <div className="news-image-frame" style={{ aspectRatio: imageAspectRatio }}>
        <NewsImage
          src={article.coverImageUrl}
          alt={article.title}
          categorySlug={article.categorySlug}
          sizes={isLead ? "(max-width: 960px) 100vw, 60vw" : "(max-width: 960px) 100vw, 33vw"}
        />
      </div>

      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        <span className="pill">{article.categoryName}</span>
        <span className="meta-text">{formatPublishedAt(article.publishedAt)}</span>
      </div>

      <h3
        style={{
          margin: 0,
          fontFamily: "var(--font-heading), serif",
          fontSize: titleSize,
          lineHeight: 1.35,
        }}
      >
        <TrackedArticleLink
          href={`/tin-tuc/${article.slug}`}
          articleId={article.id}
          surface="home_block"
          slot={`block-${article.id}`}
          className="headline-link"
        >
          {article.title}
        </TrackedArticleLink>
      </h3>

      {!isCompact && (
        <p className="meta-text" style={{ margin: 0 }}>
          {article.excerpt}
        </p>
      )}

      <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
        {article.tags.slice(0, isCompact ? 1 : 2).map((tag) => (
          <Link key={tag.slug} className="pill" href={`/tag/${tag.slug}`}>
            #{tag.name}
          </Link>
        ))}
      </div>
    </article>
  );
}

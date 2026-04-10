import { NewsImage } from "@/components/news/news-image";
import { TrackedArticleLink } from "@/components/telemetry/tracked-article-link";
import type { HighlightItem } from "@/lib/contracts";

type HighlightVisualItem = HighlightItem & {
  coverImageUrl?: string | null;
  categorySlug?: string;
  categoryName?: string;
  publishedAt?: string;
};

type HighlightPanelProps = {
  highlights: HighlightVisualItem[];
};

function formatPublishedAt(isoTime?: string): string {
  if (!isoTime) {
    return "Vừa cập nhật";
  }

  const time = new Date(isoTime);
  if (Number.isNaN(time.getTime())) {
    return "Vừa cập nhật";
  }

  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
  }).format(time);
}

function normalizeSummaryText(summary: string): string {
  const cleaned = summary
    .replace(/[`*_#>]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    return "";
  }

  const sentenceCandidates = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0);

  const metaSentenceRegex = /(duoi day|sau day|theo yeu cau|phuong an|ban tom tat|tom tat|viet dung 3|3 den 4 cau|khong suy dien)/;

  const filteredSentences = sentenceCandidates.filter((sentence, index) => {
    const normalizedSentence = sentence
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/\s+/g, " ")
      .trim();

    if (index === 0 && /^(?:chao ban|duoi day|sau day|theo yeu cau|day la|toi xin|minh xin)/.test(normalizedSentence)) {
      return false;
    }

    if (metaSentenceRegex.test(normalizedSentence) && sentence.length < 220) {
      return false;
    }

    return true;
  });

  const normalized = (filteredSentences.length > 0 ? filteredSentences : sentenceCandidates)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  return normalized;
}

export function HighlightPanel({ highlights }: HighlightPanelProps) {
  if (!highlights.length) {
    return null;
  }

  const displayItems = highlights.slice(0, 6);
  const aiBadgeStyle = {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.3rem",
    padding: "0.14rem 0.5rem",
    borderRadius: "999px",
    border: "1px solid color-mix(in srgb, var(--color-primary), white 62%)",
    background: "color-mix(in srgb, var(--color-primary), white 88%)",
    color: "var(--color-primary)",
    fontSize: "0.74rem",
    fontWeight: 700,
    marginBottom: "0.4rem",
    whiteSpace: "nowrap" as const,
  };

  return (
    <section
      className="surface"
      style={{
        marginTop: "0.95rem",
        padding: "1rem",
      }}
    >
      <p className="kicker">Bản tin tiêu điểm</p>
      <h2 className="section-title" style={{ marginTop: "0.3rem", fontSize: "1.55rem" }}>
        Tiêu điểm trong ngày
      </h2>

      <ol className="highlight-horizontal-grid" style={{ marginTop: "0.9rem" }}>
        {displayItems.map((item) => {
          const normalizedSummary =
            item.summary && item.summary.trim().length > 0
              ? normalizeSummaryText(item.summary)
              : "";
          const summaryText = normalizedSummary || "Nội dung tóm tắt AI đang cập nhật.";

          return (
            <li key={item.id} className="surface highlight-horizontal-item">
              <div style={{ minWidth: 0, display: "grid", gap: "0.38rem", alignContent: "start" }}>
                <TrackedArticleLink
                  href={`/tin-tuc/${item.slug}`}
                  articleId={item.articleId}
                  surface="home_highlight"
                  slot={`highlight-image-${item.id}`}
                  style={{ display: "block" }}
                >
                  <div className="news-image-frame" style={{ aspectRatio: "16 / 10" }}>
                    <NewsImage
                      src={item.coverImageUrl}
                      alt={item.title}
                      categorySlug={item.categorySlug}
                      priority={item === displayItems[0]}
                      sizes="(max-width: 620px) 100vw, (max-width: 960px) 45vw, 320px"
                    />
                  </div>
                </TrackedArticleLink>

                <p className="meta-text" style={{ margin: 0 }}>
                  {item.categoryName ?? "Tin nổi bật"} · {formatPublishedAt(item.publishedAt)}
                </p>
              </div>

              <div style={{ minWidth: 0 }}>
                <h3
                  style={{
                    margin: 0,
                    fontFamily: "var(--font-heading), serif",
                    fontSize: "clamp(1.08rem, 1.35vw, 1.36rem)",
                    lineHeight: 1.33,
                  }}
                >
                  <TrackedArticleLink
                    href={`/tin-tuc/${item.slug}`}
                    articleId={item.articleId}
                    surface="home_highlight"
                    slot={`highlight-title-${item.id}`}
                    className="headline-link"
                  >
                    {item.title}
                  </TrackedArticleLink>
                </h3>

                <div className="highlight-summary-wrap" tabIndex={0}>
                  <p className="meta-text highlight-horizontal-summary" style={{ margin: "0.5rem 0 0" }}>
                    <span style={aiBadgeStyle}>✨ Tóm tắt AI</span>
                    {summaryText}
                  </p>
                  <div className="highlight-summary-popover" role="note" aria-label="Bản đầy đủ tóm tắt AI">
                    <p className="highlight-summary-popover-title">Bản đầy đủ tóm tắt AI</p>
                    <p className="highlight-summary-popover-content">{summaryText}</p>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

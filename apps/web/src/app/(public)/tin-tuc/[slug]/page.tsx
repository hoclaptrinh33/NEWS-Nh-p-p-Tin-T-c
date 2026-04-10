import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleBody } from "@/components/news/article-body";
import { RelatedArticles } from "@/components/news/related-articles";
import { getArticleDetailBySlug } from "@/lib/api-client";

type ArticleDetailPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export const revalidate = 60;

export async function generateMetadata(
  props: ArticleDetailPageProps,
): Promise<Metadata> {
  const { slug } = await props.params;
  const articleData = await getArticleDetailBySlug(slug);

  if (!articleData) {
    return {
      title: "Không tìm thấy bài viết",
      description: "Bài viết không còn tồn tại hoặc đã bị gỡ khỏi hệ thống.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  return {
    title: articleData.article.title,
    description: articleData.article.excerpt,
    alternates: {
      canonical: `/tin-tuc/${articleData.article.slug}`,
    },
    openGraph: {
      title: articleData.article.title,
      description: articleData.article.excerpt,
      type: "article",
      publishedTime: articleData.article.publishedAt,
      modifiedTime: articleData.article.updatedAt,
      locale: "vi_VN",
      url: `/tin-tuc/${articleData.article.slug}`,
      images: articleData.article.coverImageUrl
        ? [{ url: articleData.article.coverImageUrl }]
        : undefined,
    },
  };
}

function formatTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return "Vừa cập nhật";
  }

  return new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export default async function ArticleDetailPage({
  params,
}: ArticleDetailPageProps) {
  const { slug } = await params;
  const articleData = await getArticleDetailBySlug(slug);

  if (!articleData) {
    notFound();
  }

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: articleData.article.title,
    description: articleData.article.excerpt,
    datePublished: articleData.article.publishedAt,
    dateModified: articleData.article.updatedAt,
    articleSection: articleData.article.categoryName,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `http://localhost:3010/tin-tuc/${articleData.article.slug}`,
    },
    author: {
      "@type": "Person",
      name: articleData.authorProfile?.name ?? "Ban Biên tập",
    },
  };

  return (
    <article className="page-shell" style={{ padding: "1.15rem 0 2.4rem" }}>
      <nav aria-label="Breadcrumb" className="meta-text" style={{ marginBottom: "0.8rem" }}>
        {articleData.breadcrumb.map((item, index) => (
          <span key={item.href}>
            {index > 0 ? " / " : ""}
            <Link href={item.href}>{item.label}</Link>
          </span>
        ))}
      </nav>

      <header className="surface" style={{ padding: "1.2rem" }}>
        <p className="kicker">{articleData.article.categoryName}</p>
        <h1 className="section-title" style={{ marginTop: "0.35rem" }}>
          {articleData.article.title}
        </h1>
        <p className="meta-text" style={{ marginTop: "0.65rem" }}>
          {articleData.article.excerpt}
        </p>
        <div style={{ marginTop: "0.8rem", display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
          <span className="pill">{formatTime(articleData.article.publishedAt)}</span>
          {articleData.authorProfile && (
            <span className="pill">
              {articleData.authorProfile.name} - {articleData.authorProfile.title}
            </span>
          )}
        </div>
      </header>

      <div className="article-layout" style={{ marginTop: "1rem" }}>
        <ArticleBody html={articleData.article.body} />
        <RelatedArticles items={articleData.relatedByTag} />
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
    </article>
  );
}

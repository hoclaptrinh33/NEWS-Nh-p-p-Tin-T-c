import Link from "next/link";
import { ArticleCard } from "@/components/news/article-card";
import { SearchFilters } from "@/components/search/search-filters";
import { searchPublicArticles } from "@/lib/api-client";
import type { SearchRequestParams } from "@/lib/contracts";

type SearchPageQuery = {
  q?: string;
  category?: string;
  from?: string;
  to?: string;
  page?: string;
  pageSize?: string;
};

type SearchPageProps = {
  searchParams?: Promise<SearchPageQuery>;
};

export const dynamic = "force-dynamic";

function parseSearchParams(params?: SearchPageQuery): SearchRequestParams {
  const page = Number(params?.page ?? "1");
  const pageSize = Number(params?.pageSize ?? "12");

  return {
    q: params?.q ?? "",
    category: params?.category ?? "",
    from: params?.from ?? "",
    to: params?.to ?? "",
    page: Number.isFinite(page) && page > 0 ? page : 1,
    pageSize: Number.isFinite(pageSize) && pageSize > 0 ? pageSize : 12,
  };
}

function buildPageHref(
  base: SearchRequestParams,
  nextPage: number,
): string {
  const query = new URLSearchParams();

  if (base.q) query.set("q", base.q);
  if (base.category) query.set("category", base.category);
  if (base.from) query.set("from", base.from);
  if (base.to) query.set("to", base.to);

  query.set("page", String(nextPage));
  query.set("pageSize", String(base.pageSize ?? 12));

  return `/tim-kiem?${query.toString()}`;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const filters = parseSearchParams(resolvedSearchParams);
  const payload = await searchPublicArticles(filters);

  return (
    <div className="page-shell" style={{ padding: "1.15rem 0 2.5rem" }}>
      <section className="surface" style={{ padding: "1.1rem" }}>
        <p className="kicker">Trang tìm kiếm</p>
        <h1 className="section-title" style={{ marginTop: "0.35rem" }}>
          Tìm theo từ khóa, thời gian và chuyên mục
        </h1>
        <p className="meta-text" style={{ marginTop: "0.65rem" }}>
          Kết quả được đồng bộ với URL để có thể chia sẻ và tải lại không mất ngữ cảnh.
        </p>
      </section>

      <SearchFilters filters={payload.filters} />

      <section className="surface" style={{ padding: "1rem", marginTop: "0.9rem" }}>
        <p className="meta-text" style={{ margin: 0 }}>
          Tìm thấy {payload.pagination.totalItems} kết quả phù hợp.
        </p>

        {!payload.results.length && (
          <p style={{ marginTop: "0.85rem" }}>
            Không có bài viết phù hợp bộ lọc hiện tại. Hãy thử nới rộng khoảng thời gian hoặc đổi từ khóa.
          </p>
        )}

        {!!payload.results.length && (
          <div
            style={{
              marginTop: "0.8rem",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
              gap: "0.8rem",
            }}
          >
            {payload.results.map((item) => (
              <ArticleCard key={item.id} article={item} variant="compact" />
            ))}
          </div>
        )}

        <div style={{ marginTop: "1rem", display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
          {payload.pagination.hasPrev ? (
            <Link className="pill" href={buildPageHref(payload.filters, payload.pagination.page - 1)}>
              Trang trước
            </Link>
          ) : (
            <span className="pill" style={{ opacity: 0.5 }}>
              Trang trước
            </span>
          )}

          <span className="pill">
            Trang {payload.pagination.page}/{payload.pagination.totalPages}
          </span>

          {payload.pagination.hasNext ? (
            <Link className="pill" href={buildPageHref(payload.filters, payload.pagination.page + 1)}>
              Trang sau
            </Link>
          ) : (
            <span className="pill" style={{ opacity: 0.5 }}>
              Trang sau
            </span>
          )}
        </div>
      </section>
    </div>
  );
}

import {
  CACHE_TAGS,
  CATEGORY_TREE_VERSION,
  HOME_LAYOUT_VERSION,
} from "@/lib/cache-keys";
import {
  buildFallbackSearchData,
  FALLBACK_ARTICLE_DETAILS,
  FALLBACK_HOME_DATA,
} from "@/lib/fallback-content";
import type {
  ApiEnvelope,
  ArticleCard,
  ArticleDetail,
  PaginationMeta,
  PublicArticlePayload,
  PublicHomePayload,
  PublicSearchPayload,
  SearchRequestParams,
} from "@/lib/contracts";

const DEFAULT_API_BASE_URL = "http://localhost:38789/v1";
const REQUEST_TIMEOUT_MS = 4000;

type NextRequestInit = RequestInit & {
  next?: {
    revalidate?: number;
    tags?: string[];
  };
};

function resolveApiBaseUrl(): string {
  return (
    process.env.API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    DEFAULT_API_BASE_URL
  );
}

function sanitizeString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function sanitizeNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function sanitizeArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function sanitizeNumberArray(value: unknown): number[] {
  return sanitizeArray<unknown>(value).filter(
    (item): item is number => typeof item === "number" && Number.isFinite(item),
  );
}

function sanitizeStringArray(value: unknown): string[] {
  return sanitizeArray<unknown>(value)
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter((item) => item.length > 0);
}

function createTimeoutSignal(timeoutMs: number): AbortSignal {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), timeoutMs);
  return controller.signal;
}

async function fetchEnvelope<T>(
  path: string,
  init?: NextRequestInit,
): Promise<ApiEnvelope<T> | null> {
  const baseUrl = resolveApiBaseUrl();

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init?.headers ?? {}),
      },
      signal: createTimeoutSignal(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as ApiEnvelope<T>;
    if (!payload || typeof payload !== "object") {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

function normalizeArticleCard(raw: unknown): ArticleCard | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const item = raw as Record<string, unknown>;
  const slug = sanitizeString(item.slug);
  const title = sanitizeString(item.title);

  if (!slug || !title) {
    return null;
  }

  return {
    id: sanitizeNumber(item.id),
    slug,
    title,
    excerpt: sanitizeString(item.excerpt),
    coverImageUrl:
      typeof item.coverImageUrl === "string" ? item.coverImageUrl : null,
    publishedAt: sanitizeString(item.publishedAt, new Date().toISOString()),
    categoryName: sanitizeString(item.categoryName, "Chưa phân loại"),
    categorySlug: sanitizeString(item.categorySlug, "chua-phan-loai"),
    tags: sanitizeArray<Record<string, unknown>>(item.tags).map((tag, index) => ({
      id: sanitizeNumber(tag.id, index + 1),
      name: sanitizeString(tag.name, "Tin nhanh"),
      slug: sanitizeString(tag.slug, `tin-nhanh-${index + 1}`),
    })),
  };
}

function normalizePagination(raw: unknown): PaginationMeta {
  if (!raw || typeof raw !== "object") {
    return {
      page: 1,
      pageSize: 12,
      totalItems: 0,
      totalPages: 1,
      hasNext: false,
      hasPrev: false,
    };
  }

  const pagination = raw as Record<string, unknown>;
  const page = Math.max(1, sanitizeNumber(pagination.page, 1));
  const pageSize = Math.max(1, sanitizeNumber(pagination.pageSize, 12));
  const totalItems = Math.max(0, sanitizeNumber(pagination.totalItems, 0));
  const totalPages = Math.max(1, sanitizeNumber(pagination.totalPages, 1));

  return {
    page,
    pageSize,
    totalItems,
    totalPages,
    hasNext:
      typeof pagination.hasNext === "boolean"
        ? pagination.hasNext
        : page < totalPages,
    hasPrev:
      typeof pagination.hasPrev === "boolean" ? pagination.hasPrev : page > 1,
  };
}

export async function getPublicHomeData(
  limitPerBlock = 8,
): Promise<PublicHomePayload> {
  const query = new URLSearchParams({
    limitPerBlock: String(limitPerBlock),
    home_layout_version: HOME_LAYOUT_VERSION,
    category_tree_version: CATEGORY_TREE_VERSION,
  });

  const envelope = await fetchEnvelope<unknown>(`/public/home?${query.toString()}`, {
    next: { revalidate: 120, tags: [CACHE_TAGS.publicHome] },
  });

  if (!envelope?.success || !envelope.data || typeof envelope.data !== "object") {
    return FALLBACK_HOME_DATA;
  }

  const data = envelope.data as Record<string, unknown>;
  const blocks = sanitizeArray<Record<string, unknown>>(data.blocks)
    .map((block) => {
      const articles = sanitizeArray<unknown>(block.articles)
        .map(normalizeArticleCard)
        .filter((item): item is ArticleCard => item !== null);

      if (!block.id || !block.title || !block.slug) {
        return null;
      }

      return {
        id: sanitizeString(block.id),
        title: sanitizeString(block.title),
        slug: sanitizeString(block.slug),
        articles,
      };
    })
    .filter((item): item is PublicHomePayload["blocks"][number] => item !== null);

  if (!blocks.length) {
    return FALLBACK_HOME_DATA;
  }

  return {
    blocks,
    highlights: sanitizeArray<Record<string, unknown>>(data.highlights).map(
      (item, index) => ({
        id: sanitizeNumber(item.id, index + 1),
        articleId: sanitizeNumber(item.articleId, index + 1),
        slug: sanitizeString(item.slug, FALLBACK_HOME_DATA.highlights[0]?.slug ?? ""),
        title: sanitizeString(item.title, "Điểm tin nổi bật"),
        summary: sanitizeString(item.summary, "Nội dung tóm tắt đang cập nhật."),
        score: sanitizeNumber(item.score, 0),
        coverImageUrl:
          typeof item.coverImageUrl === "string" ? item.coverImageUrl : null,
        publishedAt: sanitizeString(item.publishedAt),
        categoryName: sanitizeString(item.categoryName),
        categorySlug: sanitizeString(item.categorySlug),
      }),
    ),
    widgets:
      data.widgets && typeof data.widgets === "object"
        ? ({
            weather: (() => {
              const weatherRaw =
                (data.widgets as Record<string, unknown>).weather &&
                typeof (data.widgets as Record<string, unknown>).weather === "object"
                  ? ((data.widgets as Record<string, unknown>).weather as Record<string, unknown>)
                  : undefined;

              const fallbackUpdatedAt = new Date().toISOString();

              return {
                location: sanitizeString(weatherRaw?.location, "Hà Nội"),
                temperatureC: sanitizeNumber(weatherRaw?.temperatureC, 28),
                condition: sanitizeString(weatherRaw?.condition, "Nhiều mây"),
                iconCode: sanitizeString(weatherRaw?.iconCode, ""),
                humidity: sanitizeNumber(weatherRaw?.humidity, 0),
                tempMinC: sanitizeNumber(weatherRaw?.tempMinC, 0),
                tempMaxC: sanitizeNumber(weatherRaw?.tempMaxC, 0),
                aqi: sanitizeNumber(weatherRaw?.aqi, 0),
                forecast3d: sanitizeArray<Record<string, unknown>>(weatherRaw?.forecast3d).map((entry) => ({
                  label: sanitizeString(entry.label, "Ngày mới"),
                  minC: sanitizeNumber(entry.minC, 0),
                  maxC: sanitizeNumber(entry.maxC, 0),
                  condition: sanitizeString(entry.condition, "Đang cập nhật"),
                  iconCode: sanitizeString(entry.iconCode, ""),
                })),
                updatedAt: sanitizeString(weatherRaw?.updatedAt, fallbackUpdatedAt),
                locations: sanitizeArray<Record<string, unknown>>(weatherRaw?.locations).map((entry) => ({
                  location: sanitizeString(entry.location, "Hà Nội"),
                  temperatureC: sanitizeNumber(entry.temperatureC, 28),
                  condition: sanitizeString(entry.condition, "Nhiều mây"),
                  iconCode: sanitizeString(entry.iconCode, ""),
                  humidity: sanitizeNumber(entry.humidity, 0),
                  tempMinC: sanitizeNumber(entry.tempMinC, 0),
                  tempMaxC: sanitizeNumber(entry.tempMaxC, 0),
                  aqi: sanitizeNumber(entry.aqi, 0),
                  updatedAt: sanitizeString(entry.updatedAt, fallbackUpdatedAt),
                })),
              };
            })(),
            finance: {
              usdToVnd: sanitizeNumber(
                (data.widgets as Record<string, unknown>).finance &&
                  typeof (data.widgets as Record<string, unknown>).finance === "object"
                  ? ((data.widgets as Record<string, unknown>).finance as Record<string, unknown>).usdToVnd
                  : undefined,
                25340,
              ),
              usdDeltaVnd: sanitizeNumber(
                (data.widgets as Record<string, unknown>).finance &&
                  typeof (data.widgets as Record<string, unknown>).finance === "object"
                  ? ((data.widgets as Record<string, unknown>).finance as Record<string, unknown>).usdDeltaVnd
                  : undefined,
                0,
              ),
              usdBuyVnd: sanitizeNumber(
                (data.widgets as Record<string, unknown>).finance &&
                  typeof (data.widgets as Record<string, unknown>).finance === "object"
                  ? ((data.widgets as Record<string, unknown>).finance as Record<string, unknown>).usdBuyVnd
                  : undefined,
                0,
              ),
              usdSellVnd: sanitizeNumber(
                (data.widgets as Record<string, unknown>).finance &&
                  typeof (data.widgets as Record<string, unknown>).finance === "object"
                  ? ((data.widgets as Record<string, unknown>).finance as Record<string, unknown>).usdSellVnd
                  : undefined,
                0,
              ),
              goldSjc: sanitizeNumber(
                (data.widgets as Record<string, unknown>).finance &&
                  typeof (data.widgets as Record<string, unknown>).finance === "object"
                  ? ((data.widgets as Record<string, unknown>).finance as Record<string, unknown>).goldSjc
                  : undefined,
                86500000,
              ),
              goldBuyVnd: sanitizeNumber(
                (data.widgets as Record<string, unknown>).finance &&
                  typeof (data.widgets as Record<string, unknown>).finance === "object"
                  ? ((data.widgets as Record<string, unknown>).finance as Record<string, unknown>).goldBuyVnd
                  : undefined,
                0,
              ),
              goldSellVnd: sanitizeNumber(
                (data.widgets as Record<string, unknown>).finance &&
                  typeof (data.widgets as Record<string, unknown>).finance === "object"
                  ? ((data.widgets as Record<string, unknown>).finance as Record<string, unknown>).goldSellVnd
                  : undefined,
                0,
              ),
              updatedAt: sanitizeString(
                (data.widgets as Record<string, unknown>).finance &&
                  typeof (data.widgets as Record<string, unknown>).finance === "object"
                  ? ((data.widgets as Record<string, unknown>).finance as Record<string, unknown>).updatedAt
                  : undefined,
                new Date().toISOString(),
              ),
            },
            stocks: {
              vnindex: sanitizeNumber(
                (data.widgets as Record<string, unknown>).stocks &&
                  typeof (data.widgets as Record<string, unknown>).stocks === "object"
                  ? ((data.widgets as Record<string, unknown>).stocks as Record<string, unknown>).vnindex
                  : undefined,
                1298.55,
              ),
              hnxIndex: sanitizeNumber(
                (data.widgets as Record<string, unknown>).stocks &&
                  typeof (data.widgets as Record<string, unknown>).stocks === "object"
                  ? ((data.widgets as Record<string, unknown>).stocks as Record<string, unknown>).hnxIndex
                  : undefined,
                247.2,
              ),
              changedPercent: sanitizeNumber(
                (data.widgets as Record<string, unknown>).stocks &&
                  typeof (data.widgets as Record<string, unknown>).stocks === "object"
                  ? ((data.widgets as Record<string, unknown>).stocks as Record<string, unknown>).changedPercent
                  : undefined,
                0.2,
              ),
              liquidityValueVndBillion: sanitizeNumber(
                (data.widgets as Record<string, unknown>).stocks &&
                  typeof (data.widgets as Record<string, unknown>).stocks === "object"
                  ? ((data.widgets as Record<string, unknown>).stocks as Record<string, unknown>).liquidityValueVndBillion
                  : undefined,
                0,
              ),
              breadthUp: sanitizeNumber(
                (data.widgets as Record<string, unknown>).stocks &&
                  typeof (data.widgets as Record<string, unknown>).stocks === "object"
                  ? ((data.widgets as Record<string, unknown>).stocks as Record<string, unknown>).breadthUp
                  : undefined,
                0,
              ),
              breadthDown: sanitizeNumber(
                (data.widgets as Record<string, unknown>).stocks &&
                  typeof (data.widgets as Record<string, unknown>).stocks === "object"
                  ? ((data.widgets as Record<string, unknown>).stocks as Record<string, unknown>).breadthDown
                  : undefined,
                0,
              ),
              breadthFlat: sanitizeNumber(
                (data.widgets as Record<string, unknown>).stocks &&
                  typeof (data.widgets as Record<string, unknown>).stocks === "object"
                  ? ((data.widgets as Record<string, unknown>).stocks as Record<string, unknown>).breadthFlat
                  : undefined,
                0,
              ),
              topMovers: sanitizeStringArray(
                (data.widgets as Record<string, unknown>).stocks &&
                  typeof (data.widgets as Record<string, unknown>).stocks === "object"
                  ? ((data.widgets as Record<string, unknown>).stocks as Record<string, unknown>).topMovers
                  : undefined,
              ),
              trendPoints: sanitizeNumberArray(
                (data.widgets as Record<string, unknown>).stocks &&
                  typeof (data.widgets as Record<string, unknown>).stocks === "object"
                  ? ((data.widgets as Record<string, unknown>).stocks as Record<string, unknown>).trendPoints
                  : undefined,
              ),
              updatedAt: sanitizeString(
                (data.widgets as Record<string, unknown>).stocks &&
                  typeof (data.widgets as Record<string, unknown>).stocks === "object"
                  ? ((data.widgets as Record<string, unknown>).stocks as Record<string, unknown>).updatedAt
                  : undefined,
                new Date().toISOString(),
              ),
            },
            crypto: {
              btcUsd: sanitizeNumber(
                (data.widgets as Record<string, unknown>).crypto &&
                  typeof (data.widgets as Record<string, unknown>).crypto === "object"
                  ? ((data.widgets as Record<string, unknown>).crypto as Record<string, unknown>).btcUsd
                  : undefined,
                72100,
              ),
              ethUsd: sanitizeNumber(
                (data.widgets as Record<string, unknown>).crypto &&
                  typeof (data.widgets as Record<string, unknown>).crypto === "object"
                  ? ((data.widgets as Record<string, unknown>).crypto as Record<string, unknown>).ethUsd
                  : undefined,
                3620,
              ),
              changedPercent: sanitizeNumber(
                (data.widgets as Record<string, unknown>).crypto &&
                  typeof (data.widgets as Record<string, unknown>).crypto === "object"
                  ? ((data.widgets as Record<string, unknown>).crypto as Record<string, unknown>).changedPercent
                  : undefined,
                0,
              ),
              trendPoints: sanitizeNumberArray(
                (data.widgets as Record<string, unknown>).crypto &&
                  typeof (data.widgets as Record<string, unknown>).crypto === "object"
                  ? ((data.widgets as Record<string, unknown>).crypto as Record<string, unknown>).trendPoints
                  : undefined,
              ),
              updatedAt: sanitizeString(
                (data.widgets as Record<string, unknown>).crypto &&
                  typeof (data.widgets as Record<string, unknown>).crypto === "object"
                  ? ((data.widgets as Record<string, unknown>).crypto as Record<string, unknown>).updatedAt
                  : undefined,
                new Date().toISOString(),
              ),
            },
          } as PublicHomePayload["widgets"])
        : FALLBACK_HOME_DATA.widgets,
    trendingTags: sanitizeArray<Record<string, unknown>>(data.trendingTags).map(
      (tag, index) => ({
        id: sanitizeNumber(tag.id, index + 1),
        name: sanitizeString(tag.name, "Tag nóng"),
        slug: sanitizeString(tag.slug, `tag-nong-${index + 1}`),
      }),
    ),
  };
}

export async function getArticleDetailBySlug(
  slug: string,
): Promise<PublicArticlePayload | null> {
  const baseUrl = resolveApiBaseUrl();
  let normalizedSlug = slug.trim();

  try {
    normalizedSlug = decodeURIComponent(normalizedSlug).trim();
  } catch {
    normalizedSlug = slug.trim();
  }

  if (!normalizedSlug) {
    return null;
  }

  try {
    const response = await fetch(`${baseUrl}/public/articles/${encodeURIComponent(normalizedSlug)}`, {
      next: { revalidate: 60, tags: [CACHE_TAGS.publicArticles] },
      headers: { Accept: "application/json" },
      signal: createTimeoutSignal(REQUEST_TIMEOUT_MS),
    });

    if (response.status === 404 || response.status === 410) {
      return FALLBACK_ARTICLE_DETAILS[normalizedSlug] ?? null;
    }

    if (!response.ok) {
      return FALLBACK_ARTICLE_DETAILS[normalizedSlug] ?? null;
    }

    const payload = (await response.json()) as ApiEnvelope<unknown>;
    if (!payload.success || !payload.data || typeof payload.data !== "object") {
      return FALLBACK_ARTICLE_DETAILS[normalizedSlug] ?? null;
    }

    const data = payload.data as Record<string, unknown>;
    const articleRaw =
      data.article && typeof data.article === "object"
        ? (data.article as Record<string, unknown>)
        : data;

    const normalizedArticle: ArticleDetail = {
      id: sanitizeNumber(articleRaw.id),
      slug: sanitizeString(articleRaw.slug, normalizedSlug),
      title: sanitizeString(articleRaw.title, "Bài viết đang cập nhật"),
      excerpt: sanitizeString(articleRaw.excerpt),
      body: sanitizeString(articleRaw.body, "<p>Nội dung đang được cập nhật.</p>"),
      coverImageUrl:
        typeof articleRaw.coverImageUrl === "string"
          ? articleRaw.coverImageUrl
          : null,
      publishedAt: sanitizeString(articleRaw.publishedAt, new Date().toISOString()),
      updatedAt: sanitizeString(articleRaw.updatedAt, new Date().toISOString()),
      categoryName: sanitizeString(articleRaw.categoryName, "Chưa phân loại"),
      categorySlug: sanitizeString(articleRaw.categorySlug, "chua-phan-loai"),
      tags: sanitizeArray<Record<string, unknown>>(articleRaw.tags).map((tag, index) => ({
        id: sanitizeNumber(tag.id, index + 1),
        name: sanitizeString(tag.name, "Tin nhanh"),
        slug: sanitizeString(tag.slug, `tin-nhanh-${index + 1}`),
      })),
    };

    const relatedByTag = sanitizeArray<unknown>(data.relatedByTag)
      .map(normalizeArticleCard)
      .filter((item): item is ArticleCard => item !== null);

    return {
      article: normalizedArticle,
      relatedByTag,
      breadcrumb: sanitizeArray<Record<string, unknown>>(data.breadcrumb).map(
        (item, index) => ({
          label: sanitizeString(item.label, index === 0 ? "Trang chủ" : "Tin tức"),
          href: sanitizeString(item.href, "/"),
        }),
      ),
      authorProfile:
        data.authorProfile && typeof data.authorProfile === "object"
          ? {
              id: sanitizeNumber((data.authorProfile as Record<string, unknown>).id, 0),
              name: sanitizeString((data.authorProfile as Record<string, unknown>).name, "Ban Biên tập"),
              title: sanitizeString((data.authorProfile as Record<string, unknown>).title, "Tác giả"),
            }
          : undefined,
    };
  } catch {
    return FALLBACK_ARTICLE_DETAILS[normalizedSlug] ?? null;
  }
}

export async function searchPublicArticles(
  params: SearchRequestParams,
): Promise<PublicSearchPayload> {
  const normalizedPage = params.page && params.page > 0 ? params.page : 1;
  const normalizedPageSize =
    params.pageSize && params.pageSize > 0 && params.pageSize <= 50
      ? params.pageSize
      : 12;

  const query = new URLSearchParams();
  if (params.q) query.set("q", params.q);
  if (params.category) query.set("category", params.category);
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);
  query.set("page", String(normalizedPage));
  query.set("pageSize", String(normalizedPageSize));

  const envelope = await fetchEnvelope<unknown>(`/public/articles?${query.toString()}`, {
    next: { revalidate: 30, tags: [CACHE_TAGS.publicArticles] },
  });

  if (!envelope?.success || !envelope.data || typeof envelope.data !== "object") {
    return buildFallbackSearchData({
      ...params,
      page: normalizedPage,
      pageSize: normalizedPageSize,
    });
  }

  const data = envelope.data as Record<string, unknown>;
  const rawItems = data.results ?? data.items;

  const results = sanitizeArray<unknown>(rawItems)
    .map(normalizeArticleCard)
    .filter((item): item is ArticleCard => item !== null);

  return {
    query: sanitizeString(data.query, params.q ?? ""),
    filters: {
      q: params.q ?? "",
      category: params.category ?? "",
      from: params.from ?? "",
      to: params.to ?? "",
      page: normalizedPage,
      pageSize: normalizedPageSize,
    },
    results,
    pagination: normalizePagination(data.pagination),
  };
}

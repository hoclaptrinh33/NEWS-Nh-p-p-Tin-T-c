export type ApiEnvelope<T> = {
  success: boolean;
  data: T | null;
  meta: {
    requestId: string;
    serverTime: string;
  };
  error: {
    code: string;
    message: string;
    details?: unknown;
  } | null;
};

export type PaginationMeta = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
};

export type TagItem = {
  id: number;
  name: string;
  slug: string;
};

export type ArticleCard = {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  coverImageUrl: string | null;
  publishedAt: string;
  categoryName: string;
  categorySlug: string;
  tags: TagItem[];
};

export type HomepageBlock = {
  id: string;
  title: string;
  slug: string;
  articles: ArticleCard[];
};

export type HighlightItem = {
  id: number;
  articleId: number;
  slug: string;
  title: string;
  summary: string;
  score: number;
  coverImageUrl?: string | null;
  publishedAt?: string;
  categoryName?: string;
  categorySlug?: string;
};

export type WeatherWidget = {
  location: string;
  temperatureC: number;
  condition: string;
  iconCode?: string;
  humidity?: number;
  tempMinC?: number;
  tempMaxC?: number;
  aqi?: number;
  forecast3d?: WeatherForecastDay[];
  locations?: WeatherLocation[];
  updatedAt: string;
};

export type WeatherForecastDay = {
  label: string;
  minC: number;
  maxC: number;
  condition: string;
  iconCode?: string;
};

export type WeatherLocation = {
  location: string;
  temperatureC: number;
  condition: string;
  iconCode?: string;
  humidity?: number;
  tempMinC?: number;
  tempMaxC?: number;
  aqi?: number;
  updatedAt: string;
};

export type FinanceWidget = {
  usdToVnd: number;
  usdDeltaVnd?: number;
  usdBuyVnd?: number;
  usdSellVnd?: number;
  goldSjc: number;
  goldBuyVnd?: number;
  goldSellVnd?: number;
  updatedAt: string;
};

export type StocksWidget = {
  vnindex: number;
  hnxIndex: number;
  changedPercent: number;
  liquidityValueVndBillion?: number;
  breadthUp?: number;
  breadthDown?: number;
  breadthFlat?: number;
  topMovers?: string[];
  trendPoints?: number[];
  updatedAt: string;
};

export type CryptoWidget = {
  btcUsd: number;
  ethUsd: number;
  changedPercent?: number;
  trendPoints?: number[];
  updatedAt: string;
};

export type WidgetMap = {
  weather: WeatherWidget;
  finance: FinanceWidget;
  stocks: StocksWidget;
  crypto: CryptoWidget;
};

export type PublicHomePayload = {
  blocks: HomepageBlock[];
  highlights: HighlightItem[];
  widgets: WidgetMap;
  trendingTags?: TagItem[];
};

export type BreadcrumbItem = {
  label: string;
  href: string;
};

export type AuthorSummary = {
  id: number;
  name: string;
  title: string;
};

export type ArticleDetail = {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  coverImageUrl: string | null;
  publishedAt: string;
  updatedAt: string;
  categoryName: string;
  categorySlug: string;
  tags: TagItem[];
};

export type PublicArticlePayload = {
  article: ArticleDetail;
  relatedByTag: ArticleCard[];
  breadcrumb: BreadcrumbItem[];
  authorProfile?: AuthorSummary;
};

export type SearchRequestParams = {
  q?: string;
  category?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
};

export type SearchFilterState = Required<SearchRequestParams>;

export type PublicSearchPayload = {
  query: string;
  filters: SearchFilterState;
  results: ArticleCard[];
  pagination: PaginationMeta;
};

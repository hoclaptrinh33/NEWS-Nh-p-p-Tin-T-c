import type {
  ArticleCard,
  PublicArticlePayload,
  PublicHomePayload,
  PublicSearchPayload,
  SearchFilterState,
  SearchRequestParams,
} from "@/lib/contracts";

const FALLBACK_ARTICLES: ArticleCard[] = [
  {
    id: 1,
    slug: "chinh-phu-day-manh-chuyen-doi-so",
    title: "Chính phủ đẩy mạnh chương trình chuyển đổi số quốc gia",
    excerpt:
      "Nhiều bộ, ngành đồng loạt công bố kế hoạch số hóa dịch vụ công để rút ngắn thời gian xử lý hồ sơ.",
    coverImageUrl: null,
    publishedAt: "2026-04-07T08:20:00.000Z",
    categoryName: "Thời sự",
    categorySlug: "thoi-su",
    tags: [
      { id: 11, name: "Chuyển đổi số", slug: "chuyen-doi-so" },
      { id: 12, name: "Dịch vụ công", slug: "dich-vu-cong" },
    ],
  },
  {
    id: 2,
    slug: "ha-noi-khoi-cong-tuyen-metro-moi",
    title: "Hà Nội khởi công thêm tuyến metro kết nối cửa ngõ phía Tây",
    excerpt:
      "Dự án metro mới kỳ vọng giảm áp lực giao thông và kết nối nhanh các khu đô thị vệ tinh.",
    coverImageUrl: null,
    publishedAt: "2026-04-07T06:45:00.000Z",
    categoryName: "Đô thị",
    categorySlug: "do-thi",
    tags: [
      { id: 13, name: "Hạ tầng", slug: "ha-tang" },
      { id: 14, name: "Metro", slug: "metro" },
    ],
  },
  {
    id: 3,
    slug: "thi-truong-chung-khoan-giu-sac-xanh",
    title: "Thị trường chứng khoán giữ sắc xanh nhờ nhóm ngân hàng",
    excerpt:
      "VN-Index tăng nhẹ phiên thứ ba liên tiếp khi dòng tiền tập trung vào cổ phiếu vốn hóa lớn.",
    coverImageUrl: null,
    publishedAt: "2026-04-07T04:15:00.000Z",
    categoryName: "Kinh tế",
    categorySlug: "kinh-te",
    tags: [
      { id: 15, name: "Chứng khoán", slug: "chung-khoan" },
      { id: 16, name: "Ngân hàng", slug: "ngan-hang" },
    ],
  },
  {
    id: 4,
    slug: "doi-tuyen-u23-cong-bo-danh-sach",
    title: "Đội tuyển U23 công bố danh sách chuẩn bị giải châu Á",
    excerpt:
      "Ban huấn luyện ưu tiên nhân tố trẻ có phong độ ổn định tại giải quốc nội.",
    coverImageUrl: null,
    publishedAt: "2026-04-06T15:10:00.000Z",
    categoryName: "Thể thao",
    categorySlug: "the-thao",
    tags: [
      { id: 17, name: "U23", slug: "u23" },
      { id: 18, name: "Bóng đá", slug: "bong-da" },
    ],
  },
  {
    id: 5,
    slug: "gia-vang-bien-dong-sat-nguong-moi",
    title: "Giá vàng trong nước biến động sát ngưỡng lịch sử",
    excerpt:
      "Doanh nghiệp vàng điều chỉnh biên độ mua bán để giảm rủi ro trước phiên quốc tế.",
    coverImageUrl: null,
    publishedAt: "2026-04-06T09:05:00.000Z",
    categoryName: "Kinh tế",
    categorySlug: "kinh-te",
    tags: [
      { id: 19, name: "Giá vàng", slug: "gia-vang" },
      { id: 20, name: "Tài chính", slug: "tai-chinh" },
    ],
  },
  {
    id: 6,
    slug: "du-lich-he-2026-tang-truong-manh",
    title: "Du lịch hè 2026 tăng trưởng mạnh ở nhóm tour ngắn ngày",
    excerpt:
      "Nhiều doanh nghiệp lữ hành ghi nhận lượng đặt sớm cao hơn cùng kỳ năm trước.",
    coverImageUrl: null,
    publishedAt: "2026-04-05T13:25:00.000Z",
    categoryName: "Du lịch",
    categorySlug: "du-lich",
    tags: [
      { id: 21, name: "Mùa hè", slug: "mua-he" },
      { id: 22, name: "Lữ hành", slug: "lu-hanh" },
    ],
  },
  {
    id: 7,
    slug: "quoc-hoi-thao-luan-giai-phap-kich-cau",
    title: "Quốc hội thảo luận nhóm giải pháp kích cầu tiêu dùng nội địa",
    excerpt:
      "Đại biểu đề xuất mở rộng các gói hỗ trợ đúng trọng tâm để tạo đà phục hồi bền vững cho doanh nghiệp nhỏ.",
    coverImageUrl: null,
    publishedAt: "2026-04-07T03:35:00.000Z",
    categoryName: "Thời sự",
    categorySlug: "thoi-su",
    tags: [
      { id: 23, name: "Quốc hội", slug: "quoc-hoi" },
      { id: 24, name: "Kích cầu", slug: "kich-cau" },
    ],
  },
  {
    id: 8,
    slug: "bo-y-te-mo-rong-tiem-chung-mua-he",
    title: "Bộ Y tế mở rộng kế hoạch tiêm chủng mùa hè tại nhiều tỉnh thành",
    excerpt:
      "Ngành y tế tăng cường nhân lực tuyến cơ sở, ưu tiên các địa bàn có mật độ dân cư cao và lưu lượng di chuyển lớn.",
    coverImageUrl: null,
    publishedAt: "2026-04-06T22:10:00.000Z",
    categoryName: "Thời sự",
    categorySlug: "thoi-su",
    tags: [
      { id: 25, name: "Y tế", slug: "y-te" },
      { id: 26, name: "Tiêm chủng", slug: "tiem-chung" },
    ],
  },
  {
    id: 9,
    slug: "tp-hcm-thu-nghiem-lan-xe-thong-minh",
    title: "TP.HCM thí điểm làn xe thông minh tại các nút giao đông đúc",
    excerpt:
      "Hệ thống cảm biến giao thông giúp điều phối luồng xe theo thời gian thực, giảm hiện tượng dồn ứ giờ cao điểm.",
    coverImageUrl: null,
    publishedAt: "2026-04-06T18:30:00.000Z",
    categoryName: "Đô thị",
    categorySlug: "do-thi",
    tags: [
      { id: 27, name: "Giao thông", slug: "giao-thong" },
      { id: 28, name: "Đô thị thông minh", slug: "do-thi-thong-minh" },
    ],
  },
  {
    id: 10,
    slug: "ha-noi-cai-tao-he-thong-thoat-nuoc",
    title: "Hà Nội đẩy nhanh cải tạo hệ thống thoát nước trước mùa mưa",
    excerpt:
      "Nhiều quận nội thành ưu tiên xử lý điểm ngập cục bộ bằng phương án nạo vét kết hợp nâng cấp cống hộp.",
    coverImageUrl: null,
    publishedAt: "2026-04-06T12:45:00.000Z",
    categoryName: "Đô thị",
    categorySlug: "do-thi",
    tags: [
      { id: 29, name: "Ngập úng", slug: "ngap-ung" },
      { id: 30, name: "Hạ tầng đô thị", slug: "ha-tang-do-thi" },
    ],
  },
  {
    id: 11,
    slug: "xuat-khau-quy-2-ghi-nhan-tin-hieu-phuc-hoi",
    title: "Xuất khẩu quý II ghi nhận tín hiệu phục hồi ở nhóm điện tử",
    excerpt:
      "Doanh nghiệp tăng đơn hàng từ các thị trường chủ lực, đồng thời mở rộng chuỗi cung ứng sang khu vực mới.",
    coverImageUrl: null,
    publishedAt: "2026-04-06T07:55:00.000Z",
    categoryName: "Kinh tế",
    categorySlug: "kinh-te",
    tags: [
      { id: 31, name: "Xuất khẩu", slug: "xuat-khau" },
      { id: 32, name: "Điện tử", slug: "dien-tu" },
    ],
  },
  {
    id: 12,
    slug: "lai-suat-tiet-kiem-duy-tri-mat-bang-thap",
    title: "Lãi suất tiết kiệm duy trì mặt bằng thấp, dòng tiền tìm kênh mới",
    excerpt:
      "Nhiều nhà đầu tư cá nhân chuyển một phần danh mục sang trái phiếu và quỹ mở để tối ưu hiệu quả dài hạn.",
    coverImageUrl: null,
    publishedAt: "2026-04-05T16:35:00.000Z",
    categoryName: "Kinh tế",
    categorySlug: "kinh-te",
    tags: [
      { id: 33, name: "Lãi suất", slug: "lai-suat" },
      { id: 34, name: "Đầu tư", slug: "dau-tu" },
    ],
  },
];

export const FALLBACK_HOME_DATA: PublicHomePayload = {
  blocks: [
    {
      id: "thoi-su",
      title: "Thời sự nổi bật",
      slug: "thoi-su",
      articles: FALLBACK_ARTICLES.filter((article) => article.categorySlug === "thoi-su"),
    },
    {
      id: "kinh-te",
      title: "Kinh tế",
      slug: "kinh-te",
      articles: FALLBACK_ARTICLES.filter((article) => article.categorySlug === "kinh-te"),
    },
    {
      id: "do-thi",
      title: "Đô thị",
      slug: "do-thi",
      articles: FALLBACK_ARTICLES.filter((article) => article.categorySlug === "do-thi"),
    },
  ],
  highlights: [
    {
      id: 101,
      articleId: 1,
      slug: "chinh-phu-day-manh-chuyen-doi-so",
      title: "Điểm tin: Tăng tốc chuyển đổi số trong khối cơ quan công",
      summary:
        "Nhiều địa phương triển khai song song hồ sơ điện tử và cổng dịch vụ công, rút ngắn thời gian xử lý.",
      score: 88,
    },
    {
      id: 102,
      articleId: 3,
      slug: "thi-truong-chung-khoan-giu-sac-xanh",
      title: "Điểm tin: Chứng khoán giữ đà tăng phiên thứ ba",
      summary:
        "Nhóm ngân hàng và bất động sản hỗ trợ chỉ số, thanh khoản cải thiện ở rổ vốn hóa lớn.",
      score: 82,
    },
    {
      id: 103,
      articleId: 9,
      slug: "tp-hcm-thu-nghiem-lan-xe-thong-minh",
      title: "Điểm tin: TP.HCM thử nghiệm giao thông thông minh tại nút trọng điểm",
      summary:
        "Cảm biến và hệ thống điều phối mới được kỳ vọng giúp giảm ùn tắc cục bộ ở các trục xuyên tâm.",
      score: 79,
    },
  ],
  widgets: {
    weather: {
      location: "Hà Nội",
      temperatureC: 28,
      condition: "Nhiều mây",
      iconCode: "cloud",
      humidity: 78,
      tempMinC: 24,
      tempMaxC: 35,
      aqi: 96,
      forecast3d: [
        {
          label: "Thứ sáu",
          minC: 24,
          maxC: 34,
          condition: "Mây thay đổi",
          iconCode: "03d",
        },
        {
          label: "Thứ bảy",
          minC: 25,
          maxC: 35,
          condition: "Có nắng",
          iconCode: "02d",
        },
        {
          label: "Chủ nhật",
          minC: 24,
          maxC: 33,
          condition: "Mưa rào nhẹ",
          iconCode: "10d",
        },
      ],
      locations: [
        {
          location: "Hà Nội",
          temperatureC: 28,
          condition: "Nhiều mây",
          iconCode: "cloud",
          humidity: 78,
          tempMinC: 24,
          tempMaxC: 35,
          aqi: 96,
          updatedAt: "2026-04-07T09:00:00.000Z",
        },
        {
          location: "Đà Nẵng",
          temperatureC: 30,
          condition: "Có nắng",
          iconCode: "sun",
          humidity: 71,
          tempMinC: 26,
          tempMaxC: 34,
          aqi: 78,
          updatedAt: "2026-04-07T09:00:00.000Z",
        },
        {
          location: "TP.HCM",
          temperatureC: 31,
          condition: "Mây thưa",
          iconCode: "partly-cloudy",
          humidity: 75,
          tempMinC: 27,
          tempMaxC: 35,
          aqi: 121,
          updatedAt: "2026-04-07T09:00:00.000Z",
        },
      ],
      updatedAt: "2026-04-07T09:00:00.000Z",
    },
    finance: {
      usdToVnd: 25340,
      usdDeltaVnd: 12,
      usdBuyVnd: 25295,
      usdSellVnd: 25385,
      goldSjc: 86500000,
      goldBuyVnd: 86100000,
      goldSellVnd: 86900000,
      updatedAt: "2026-04-07T09:00:00.000Z",
    },
    stocks: {
      vnindex: 1298.55,
      hnxIndex: 247.2,
      changedPercent: 0.46,
      liquidityValueVndBillion: 15200,
      breadthUp: 268,
      breadthDown: 179,
      breadthFlat: 64,
      topMovers: ["VCB +1.8%", "FPT +1.2%", "VHM +1.1%"],
      trendPoints: [1289.8, 1290.2, 1291.6, 1293.5, 1294.1, 1296.4, 1298.55],
      updatedAt: "2026-04-07T09:00:00.000Z",
    },
    crypto: {
      btcUsd: 72100,
      ethUsd: 3620,
      changedPercent: -0.83,
      trendPoints: [72880, 72710, 72650, 72420, 72380, 72260, 72100],
      updatedAt: "2026-04-07T09:00:00.000Z",
    },
  },
  trendingTags: [
    { id: 31, name: "Chuyển đổi số", slug: "chuyen-doi-so" },
    { id: 32, name: "Hạ tầng", slug: "ha-tang" },
    { id: 33, name: "Thị trường", slug: "thi-truong" },
  ],
};

const FALLBACK_ARTICLE_BODIES: Record<string, string> = {
  "chinh-phu-day-manh-chuyen-doi-so":
    "<p>Chương trình chuyển đổi số quốc gia bước sang giai đoạn tăng tốc với trọng tâm nâng cấp hạ tầng dữ liệu, đồng bộ quy trình và mở rộng dịch vụ công trực tuyến.</p><p>Các bộ, ngành đặt mục tiêu giảm mạnh thời gian xử lý hồ sơ, tăng tỷ lệ dịch vụ công toàn trình và chuẩn hóa dữ liệu để người dân chỉ cần khai báo một lần.</p><p>Song song, nhiều địa phương thúc đẩy trung tâm điều hành thông minh, kết nối dữ liệu dân cư với các dịch vụ thiết yếu như y tế, giáo dục, bảo hiểm và giao thông.</p>",
};

function buildGenericFallbackBody(article: ArticleCard): string {
  return `<p>${article.excerpt}</p><p>Ban Biên tập đang tiếp tục cập nhật nội dung chi tiết cho bài viết <strong>${article.title}</strong> để bảo đảm thông tin đầy đủ, chính xác và bám sát diễn biến mới nhất.</p><p>Độc giả có thể theo dõi thêm các bản tin liên quan trong cùng chuyên mục để nắm bối cảnh đa chiều trước khi đưa ra quyết định.</p>`;
}

function buildFallbackAuthorProfile(article: ArticleCard, index: number) {
  return {
    id: 501 + index,
    name: `Ban ${article.categoryName}`,
    title: `Tổ biên tập ${article.categoryName.toLowerCase()}`,
  };
}

export const FALLBACK_ARTICLE_DETAILS: Record<string, PublicArticlePayload> =
  Object.fromEntries(
    FALLBACK_ARTICLES.map((article, index) => {
      const body =
        FALLBACK_ARTICLE_BODIES[article.slug] ?? buildGenericFallbackBody(article);
      const publishedAt = new Date(article.publishedAt);
      const updatedAt = Number.isNaN(publishedAt.getTime())
        ? new Date().toISOString()
        : new Date(publishedAt.getTime() + 10 * 60 * 1000).toISOString();

      const detail: PublicArticlePayload = {
        article: {
          ...article,
          body,
          updatedAt,
        },
        relatedByTag: FALLBACK_ARTICLES.filter(
          (candidate) => candidate.slug !== article.slug,
        ).slice(0, 4),
        breadcrumb: [
          { label: "Trang chủ", href: "/" },
          { label: article.categoryName, href: `/chuyen-muc/${article.categorySlug}` },
          { label: article.title, href: `/tin-tuc/${article.slug}` },
        ],
        authorProfile: buildFallbackAuthorProfile(article, index),
      };

      return [article.slug, detail];
    }),
  ) as Record<string, PublicArticlePayload>;

const DEFAULT_FILTERS: SearchFilterState = {
  q: "",
  category: "",
  from: "",
  to: "",
  page: 1,
  pageSize: 12,
};

function normalizeFilters(params: SearchRequestParams): SearchFilterState {
  return {
    q: params.q ?? DEFAULT_FILTERS.q,
    category: params.category ?? DEFAULT_FILTERS.category,
    from: params.from ?? DEFAULT_FILTERS.from,
    to: params.to ?? DEFAULT_FILTERS.to,
    page: params.page && params.page > 0 ? params.page : DEFAULT_FILTERS.page,
    pageSize:
      params.pageSize && params.pageSize > 0 && params.pageSize <= 50
        ? params.pageSize
        : DEFAULT_FILTERS.pageSize,
  };
}

export function buildFallbackSearchData(params: SearchRequestParams): PublicSearchPayload {
  const filters = normalizeFilters(params);
  const keyword = filters.q.toLowerCase();

  let dataset = [...FALLBACK_ARTICLES];

  if (keyword) {
    dataset = dataset.filter(
      (item) =>
        item.title.toLowerCase().includes(keyword) ||
        item.excerpt.toLowerCase().includes(keyword) ||
        item.tags.some((tag) => tag.name.toLowerCase().includes(keyword)),
    );
  }

  if (filters.category) {
    dataset = dataset.filter((item) => item.categorySlug === filters.category);
  }

  if (filters.from) {
    const fromDate = new Date(filters.from).getTime();
    if (!Number.isNaN(fromDate)) {
      dataset = dataset.filter((item) => new Date(item.publishedAt).getTime() >= fromDate);
    }
  }

  if (filters.to) {
    const toDate = new Date(filters.to).getTime();
    if (!Number.isNaN(toDate)) {
      dataset = dataset.filter((item) => new Date(item.publishedAt).getTime() <= toDate);
    }
  }

  const totalItems = dataset.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / filters.pageSize));
  const safePage = Math.min(filters.page, totalPages);
  const start = (safePage - 1) * filters.pageSize;
  const end = start + filters.pageSize;

  return {
    query: filters.q,
    filters: { ...filters, page: safePage },
    results: dataset.slice(start, end),
    pagination: {
      page: safePage,
      pageSize: filters.pageSize,
      totalItems,
      totalPages,
      hasNext: safePage < totalPages,
      hasPrev: safePage > 1,
    },
  };
}

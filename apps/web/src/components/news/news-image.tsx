import Image from "next/image";

type NewsImageProps = {
  src?: string | null;
  alt: string;
  categorySlug?: string;
  priority?: boolean;
  sizes?: string;
};

const DEFAULT_NEWS_FALLBACK = "/images/news-placeholder.svg";

function resolvePublicMediaUrl(path: string): string {
  if (/^https?:\/\//i.test(path) || path.startsWith("data:")) {
    return path;
  }

  const configuredApiBase =
    process.env.NEXT_PUBLIC_API_BASE_URL || process.env.API_BASE_URL || "http://localhost:38789/v1";
  const apiOrigin = configuredApiBase.replace(/\/v1\/?$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  return `${apiOrigin}${normalizedPath}`;
}

export function resolveNewsImage(
  src: string | null | undefined,
  categorySlug?: string,
): string {
  if (src && src.trim().length > 0) {
    return resolvePublicMediaUrl(src.trim());
  }

  const normalizedCategorySlug = categorySlug?.trim();
  return normalizedCategorySlug
    ? `${DEFAULT_NEWS_FALLBACK}?category=${encodeURIComponent(normalizedCategorySlug)}`
    : DEFAULT_NEWS_FALLBACK;
}

export function NewsImage({
  src,
  alt,
  categorySlug,
  priority = false,
  sizes = "(max-width: 960px) 100vw, 50vw",
}: NewsImageProps) {
  const resolvedSrc = resolveNewsImage(src, categorySlug);

  return (
    <Image
      src={resolvedSrc}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      style={{ objectFit: "cover" }}
    />
  );
}

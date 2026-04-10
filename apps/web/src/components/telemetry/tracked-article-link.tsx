"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { trackTelemetryEvent, type TelemetrySurface } from "@/lib/telemetry-client";

type TrackedArticleLinkProps = {
  href: string;
  articleId: number;
  surface: TelemetrySurface;
  slot?: string;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
};

export function TrackedArticleLink({
  href,
  articleId,
  surface,
  slot,
  className,
  style,
  children,
}: TrackedArticleLinkProps) {
  const anchorRef = useRef<HTMLAnchorElement | null>(null);
  const trackedRef = useRef(false);

  useEffect(() => {
    const target = anchorRef.current;

    if (!target || trackedRef.current) {
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      trackTelemetryEvent("impression", {
        articleId,
        surface,
        slot,
      });
      trackedRef.current = true;
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntry = entries.find((entry) => entry.isIntersecting);
        if (!visibleEntry || trackedRef.current) {
          return;
        }

        trackTelemetryEvent("impression", {
          articleId,
          surface,
          slot,
        });
        trackedRef.current = true;
        observer.disconnect();
      },
      {
        threshold: 0.55,
      },
    );

    observer.observe(target);

    return () => {
      observer.disconnect();
    };
  }, [articleId, slot, surface]);

  return (
    <Link
      ref={anchorRef}
      href={href}
      className={className}
      style={style}
      onClick={() => {
        trackTelemetryEvent("click", {
          articleId,
          surface,
          slot,
        });
      }}
    >
      {children}
    </Link>
  );
}

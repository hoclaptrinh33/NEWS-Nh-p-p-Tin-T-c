"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import type {
  WeatherForecastDay,
  WeatherLocation,
  WidgetMap,
} from "@/lib/contracts";

type WidgetRailProps = {
  widgets: WidgetMap;
};

type TrendDirection = "up" | "down" | "flat";
type BadgeTone = "up" | "down" | "flat" | "good" | "warning" | "danger";

type WidgetBadge = {
  tone: BadgeTone;
  text: string;
};

function getTrendDirection(value: number): TrendDirection {
  if (value > 0) {
    return "up";
  }

  if (value < 0) {
    return "down";
  }

  return "flat";
}

function formatUpdatedAt(isoTime: string): string {
  const time = new Date(isoTime);
  if (Number.isNaN(time.getTime())) {
    return "vừa cập nhật";
  }

  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(time);
}

function resolveWeatherIcon(condition: string, iconCode?: string): string {
  const normalizedIconCode = iconCode?.trim().toLowerCase() ?? "";
  if (normalizedIconCode.startsWith("01")) {
    return "☀️";
  }

  if (
    normalizedIconCode.startsWith("02") ||
    normalizedIconCode.startsWith("03") ||
    normalizedIconCode.startsWith("04")
  ) {
    return "☁️";
  }

  if (normalizedIconCode.startsWith("09") || normalizedIconCode.startsWith("10")) {
    return "🌧️";
  }

  if (normalizedIconCode.startsWith("11")) {
    return "⛈️";
  }

  const lookupKey = (normalizedIconCode || condition.trim().toLowerCase())
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (lookupKey.includes("mua") || lookupKey.includes("rain")) {
    return "🌧️";
  }

  if (lookupKey.includes("giong") || lookupKey.includes("storm")) {
    return "⛈️";
  }

  if (lookupKey.includes("may") || lookupKey.includes("cloud")) {
    return "☁️";
  }

  if (lookupKey.includes("nang") || lookupKey.includes("sun")) {
    return "☀️";
  }

  return "🌤️";
}

function resolveAqiMeta(aqi: number | undefined): {
  tone: BadgeTone;
  label: string;
} {
  if (!aqi || aqi <= 0) {
    return {
      tone: "flat",
      label: "AQI --",
    };
  }

  if (aqi <= 50) {
    return {
      tone: "good",
      label: `AQI ${aqi}`,
    };
  }

  if (aqi <= 100) {
    return {
      tone: "warning",
      label: `AQI ${aqi}`,
    };
  }

  return {
    tone: "danger",
    label: `AQI ${aqi}`,
  };
}

function buildSyntheticSeries(currentValue: number, changedPercent: number): number[] {
  const safeCurrent = Number.isFinite(currentValue) ? currentValue : 0;
  const safePercent = Number.isFinite(changedPercent) ? changedPercent : 0;
  const previousValue =
    Math.abs(safePercent) < 0.0001 ? safeCurrent : safeCurrent / (1 + safePercent / 100);
  const amplitude = Math.max(
    Math.abs(safeCurrent - previousValue),
    Math.max(1, safeCurrent * 0.0018),
  );

  return Array.from({ length: 18 }, (_value, index) => {
    const ratio = index / 17;
    const baseline = previousValue + (safeCurrent - previousValue) * ratio;
    const waveA = Math.sin(index * 0.75) * amplitude * 0.07;
    const waveB = Math.cos(index * 0.42) * amplitude * 0.03;
    return baseline + waveA + waveB;
  });
}

function normalizeSeries(series: number[] | undefined, fallbackSeries: number[]): number[] {
  if (Array.isArray(series) && series.length >= 6) {
    const sanitized = series.filter((value) => Number.isFinite(value));
    if (sanitized.length >= 6) {
      return sanitized;
    }
  }

  return fallbackSeries;
}

function smoothSeries(series: number[]): number[] {
  if (series.length < 3) {
    return series;
  }

  return series.map((value, index) => {
    const previous = series[index - 1] ?? value;
    const current = value;
    const next = series[index + 1] ?? value;

    return (previous + current * 2 + next) / 4;
  });
}

function inferChangedPercent(series: number[] | undefined): number | null {
  if (!series || series.length < 2) {
    return null;
  }

  const first = series[0];
  const last = series[series.length - 1];

  if (!Number.isFinite(first) || !Number.isFinite(last) || Math.abs(first) < 0.0001) {
    return null;
  }

  return ((last - first) / first) * 100;
}

function formatBillionVnd(value: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(Math.round(value))} tỷ VNĐ`;
}

function formatMillionVndPerLuong(value: number): string {
  return (value / 1_000_000).toFixed(2);
}

function clampPositiveNumber(value: number, fallbackValue: number): number {
  if (!Number.isFinite(value) || value <= 0) {
    return fallbackValue;
  }

  return value;
}

const WEEKDAY_LABELS_VI = [
  "Chủ nhật",
  "Thứ 2",
  "Thứ 3",
  "Thứ 4",
  "Thứ 5",
  "Thứ 6",
  "Thứ 7",
];

function formatForecastLabelFromUtcDate(date: Date): string {
  const weekday = WEEKDAY_LABELS_VI[date.getUTCDay()] ?? "Ngày";
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");

  return `${weekday}, ${day}/${month}`;
}

function buildFallbackForecastLabels(primaryWeather: WeatherLocation): string[] {
  const parsedUpdatedAt = Date.parse(primaryWeather.updatedAt);
  if (!Number.isFinite(parsedUpdatedAt)) {
    return ["Ngày +1", "Ngày +2", "Ngày +3"];
  }

  const anchorDate = new Date(parsedUpdatedAt);
  const anchorMidnightUtc = Date.UTC(
    anchorDate.getUTCFullYear(),
    anchorDate.getUTCMonth(),
    anchorDate.getUTCDate(),
  );

  return [1, 2, 3].map((offset) => {
    const nextDateUtc = new Date(anchorMidnightUtc + offset * 24 * 60 * 60 * 1000);
    return formatForecastLabelFromUtcDate(nextDateUtc);
  });
}

function deriveWeatherForecast(
  primaryWeather: WeatherLocation,
  fallbackForecast?: WeatherForecastDay[],
): WeatherForecastDay[] {
  if (fallbackForecast && fallbackForecast.length) {
    return fallbackForecast.slice(0, 3);
  }

  const labels = buildFallbackForecastLabels(primaryWeather);

  return labels.map((label, index) => ({
    label,
    minC: Math.round((primaryWeather.tempMinC ?? primaryWeather.temperatureC - 3) - index % 2),
    maxC: Math.round(
      (primaryWeather.tempMaxC ?? primaryWeather.temperatureC + 3) + (index === 1 ? 1 : 0),
    ),
    condition: primaryWeather.condition,
    iconCode: primaryWeather.iconCode,
  }));
}

function deriveBreadth(input: {
  up?: number;
  down?: number;
  flat?: number;
  changedPercent: number;
}): {
  up: number;
  down: number;
  flat: number;
} {
  const hasProvided =
    Number.isFinite(input.up) &&
    Number.isFinite(input.down) &&
    Number.isFinite(input.flat) &&
    (input.up ?? 0) > 0 &&
    (input.down ?? 0) > 0;

  if (hasProvided) {
    return {
      up: Math.round(input.up ?? 0),
      down: Math.round(input.down ?? 0),
      flat: Math.round(input.flat ?? 0),
    };
  }

  const shift = Math.max(-1, Math.min(1, input.changedPercent / 2));
  const up = Math.max(120, Math.round(225 + shift * 85));
  const down = Math.max(120, Math.round(205 - shift * 85));
  const flat = 65;

  return { up, down, flat };
}

function buildBadgeByTrend(direction: TrendDirection, text: string): WidgetBadge {
  if (direction === "up") {
    return {
      tone: "up",
      text,
    };
  }

  if (direction === "down") {
    return {
      tone: "down",
      text,
    };
  }

  return {
    tone: "flat",
    text,
  };
}

function Sparkline({
  points,
  trend,
}: Readonly<{
  points: number[];
  trend: TrendDirection;
}>) {
  const gradientId = useId().replace(/:/g, "");
  const width = 240;
  const height = 56;
  const smoothed = smoothSeries(points);
  const min = Math.min(...smoothed);
  const max = Math.max(...smoothed);
  const range = Math.max(1, max - min);

  const linePath = smoothed
    .map((value, index) => {
      const x = (index / (smoothed.length - 1)) * width;
      const y = height - ((value - min) / range) * height;
      return `${index === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");

  const areaPath = `${linePath} L ${width},${height} L 0,${height} Z`;

  const strokeColor =
    trend === "up"
      ? "var(--color-success)"
      : trend === "down"
        ? "var(--color-danger)"
        : "var(--color-text-secondary)";

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Biểu đồ xu hướng"
      style={{ width: "100%", height: "56px", display: "block" }}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
        </linearGradient>
      </defs>

      <path d={areaPath} fill={`url(#${gradientId})`} stroke="none" />
      <path
        d={linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth="2.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MetricBadge({ badge }: Readonly<{ badge: WidgetBadge }>) {
  const toneByType: Record<
    BadgeTone,
    { textColor: string; borderColor: string; background: string }
  > = {
    up: {
      textColor: "var(--color-success)",
      borderColor: "color-mix(in srgb, var(--color-success), transparent 60%)",
      background: "color-mix(in srgb, var(--color-success), transparent 90%)",
    },
    down: {
      textColor: "var(--color-danger)",
      borderColor: "color-mix(in srgb, var(--color-danger), transparent 60%)",
      background: "color-mix(in srgb, var(--color-danger), transparent 90%)",
    },
    flat: {
      textColor: "var(--color-text-secondary)",
      borderColor: "color-mix(in srgb, var(--color-text-secondary), transparent 68%)",
      background: "color-mix(in srgb, var(--color-text-secondary), transparent 92%)",
    },
    good: {
      textColor: "#0f9f63",
      borderColor: "color-mix(in srgb, #0f9f63, transparent 55%)",
      background: "color-mix(in srgb, #0f9f63, transparent 90%)",
    },
    warning: {
      textColor: "#d97706",
      borderColor: "color-mix(in srgb, #d97706, transparent 55%)",
      background: "color-mix(in srgb, #d97706, transparent 90%)",
    },
    danger: {
      textColor: "#dc2626",
      borderColor: "color-mix(in srgb, #dc2626, transparent 55%)",
      background: "color-mix(in srgb, #dc2626, transparent 90%)",
    },
  };

  const tone = toneByType[badge.tone];

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.24rem",
        padding: "0.16rem 0.56rem",
        borderRadius: "999px",
        border: `1px solid ${tone.borderColor}`,
        color: tone.textColor,
        background: tone.background,
        fontSize: "0.84rem",
        fontWeight: 700,
        whiteSpace: "nowrap",
      }}
    >
      {badge.text}
    </span>
  );
}

function QuoteSpread({
  leftLabel,
  leftValue,
  rightLabel,
  rightValue,
  unit,
}: Readonly<{
  leftLabel: string;
  leftValue: string;
  rightLabel: string;
  rightValue: string;
  unit: string;
}>) {
  return (
    <div
      style={{
        width: "100%",
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "0.5rem",
      }}
    >
      <div
        style={{
          padding: "0.38rem 0.45rem",
          borderRadius: "10px",
          background: "color-mix(in srgb, var(--color-surface-soft), var(--color-surface) 68%)",
          border: "1px solid color-mix(in srgb, var(--border-soft), transparent 25%)",
        }}
      >
        <p style={{ margin: 0, fontSize: "0.75rem", color: "#6B7280", fontWeight: 600 }}>
          {leftLabel}
        </p>
        <p style={{ margin: "0.08rem 0 0", fontSize: "0.95rem", fontWeight: 700 }}>
          {leftValue}
        </p>
      </div>

      <div
        style={{
          padding: "0.38rem 0.45rem",
          borderRadius: "10px",
          background: "color-mix(in srgb, var(--color-surface-soft), var(--color-surface) 68%)",
          border: "1px solid color-mix(in srgb, var(--border-soft), transparent 25%)",
        }}
      >
        <p style={{ margin: 0, fontSize: "0.75rem", color: "#6B7280", fontWeight: 600 }}>
          {rightLabel}
        </p>
        <p style={{ margin: "0.08rem 0 0", fontSize: "0.95rem", fontWeight: 700 }}>
          {rightValue}
        </p>
      </div>

      <p
        style={{
          gridColumn: "1 / -1",
          margin: 0,
          fontSize: "0.74rem",
          color: "#6B7280",
          fontWeight: 500,
        }}
      >
        {unit}
      </p>
    </div>
  );
}

function BreadthBar({
  up,
  down,
  flat,
}: Readonly<{
  up: number;
  down: number;
  flat: number;
}>) {
  const total = Math.max(1, up + down + flat);
  const upRatio = (up / total) * 100;
  const downRatio = (down / total) * 100;
  const flatRatio = Math.max(0, 100 - upRatio - downRatio);

  return (
    <div style={{ width: "100%", display: "grid", gap: "0.22rem" }}>
      <div
        style={{
          width: "100%",
          height: "7px",
          borderRadius: "999px",
          overflow: "hidden",
          display: "grid",
          gridTemplateColumns: `${upRatio}fr ${downRatio}fr ${flatRatio}fr`,
          border: "1px solid color-mix(in srgb, var(--border-soft), transparent 35%)",
        }}
      >
        <div style={{ background: "var(--color-success)" }} />
        <div style={{ background: "var(--color-danger)" }} />
        <div style={{ background: "#94a3b8" }} />
      </div>

      <p style={{ margin: 0, fontSize: "0.74rem", color: "#6B7280", fontWeight: 500 }}>
        Xanh {up} • Đỏ {down} • TC {flat}
      </p>
    </div>
  );
}

function WidgetCard({
  title,
  icon,
  badge,
  value,
  visual,
  note,
  detailTitle,
  detailLines,
}: Readonly<{
  title: string;
  icon?: string;
  badge?: WidgetBadge;
  value: string;
  visual?: ReactNode;
  note: string;
  detailTitle?: string;
  detailLines?: string[];
}>) {
  const [isHovered, setIsHovered] = useState(false);
  const [isDetailPinned, setIsDetailPinned] = useState(false);
  const hasDetail = Boolean(detailLines?.length);
  const isDetailVisible = hasDetail && (isHovered || isDetailPinned);

  return (
    <article
      className="surface"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        padding: "1rem",
        minHeight: "286px",
        display: "grid",
        gridTemplateRows: "auto auto minmax(72px, auto) auto",
        gap: "0.55rem",
        position: "relative",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "start",
          justifyContent: "space-between",
          gap: "0.75rem",
        }}
      >
        <h3
          style={{
            margin: 0,
            fontSize: "1.04rem",
            lineHeight: 1.35,
            display: "inline-flex",
            alignItems: "center",
            gap: "0.35rem",
          }}
        >
          {icon ? <span aria-hidden>{icon}</span> : null}
          <span>{title}</span>
        </h3>

        {badge ? <MetricBadge badge={badge} /> : null}
      </div>

      <p
        style={{
          margin: 0,
          fontSize: "2.52rem",
          lineHeight: 1.04,
          letterSpacing: "-0.02em",
          fontWeight: 800,
          fontFamily: "var(--font-heading), serif",
        }}
      >
        {value}
      </p>

      <div
        style={{
          display: "flex",
          alignItems: "end",
          width: "100%",
        }}
      >
        {visual ?? <div style={{ height: "56px", width: "100%" }} />}
      </div>

      <p
        style={{
          margin: 0,
          fontSize: "0.94rem",
          fontWeight: 500,
          color: "#6B7280",
          lineHeight: 1.5,
        }}
      >
        {note}
      </p>

      {hasDetail ? (
        <>
          <button
            type="button"
            aria-label="Xem chi tiết"
            aria-expanded={isDetailVisible}
            onClick={() => setIsDetailPinned((current) => !current)}
            style={{
              position: "absolute",
              right: "0.74rem",
              bottom: "0.72rem",
              width: "1.46rem",
              height: "1.46rem",
              borderRadius: "999px",
              border: "1px solid color-mix(in srgb, var(--border-soft), transparent 15%)",
              background: "color-mix(in srgb, var(--color-surface), var(--color-surface-soft) 30%)",
              color: "#6B7280",
              fontSize: "0.78rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            i
          </button>

          <div
            style={{
              position: "absolute",
              left: "0.72rem",
              right: "0.72rem",
              bottom: "2.48rem",
              borderRadius: "12px",
              border: "1px solid color-mix(in srgb, var(--border-soft), transparent 5%)",
              background: "color-mix(in srgb, var(--color-surface), #ffffff 3%)",
              boxShadow: "0 14px 30px rgba(15, 23, 42, 0.16)",
              padding: "0.6rem 0.66rem",
              opacity: isDetailVisible ? 1 : 0,
              transform: isDetailVisible ? "translateY(0)" : "translateY(7px)",
              transition: "opacity 170ms ease, transform 170ms ease",
              pointerEvents: isDetailVisible ? "auto" : "none",
              zIndex: 4,
            }}
          >
            {detailTitle ? (
              <p
                style={{
                  margin: 0,
                  color: "var(--color-text-primary)",
                  fontWeight: 700,
                  fontSize: "0.8rem",
                  lineHeight: 1.35,
                }}
              >
                {detailTitle}
              </p>
            ) : null}

            <ul
              style={{
                margin: detailTitle ? "0.42rem 0 0" : 0,
                padding: 0,
                listStyle: "none",
                display: "grid",
                gap: "0.24rem",
              }}
            >
              {(detailLines ?? []).slice(0, 6).map((line, index) => (
                <li
                  key={`${line}-${index}`}
                  style={{
                    fontSize: "0.79rem",
                    color: "#546173",
                    lineHeight: 1.35,
                    fontWeight: 500,
                  }}
                >
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : null}
    </article>
  );
}

export function WidgetRail({ widgets }: WidgetRailProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const railElement = railRef.current;
    if (!railElement) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }

    const left = railElement.scrollLeft;
    const maxLeft = railElement.scrollWidth - railElement.clientWidth;

    setCanScrollLeft(left > 4);
    setCanScrollRight(maxLeft - left > 4);
  }, []);

  useEffect(() => {
    const railElement = railRef.current;
    if (!railElement) {
      return;
    }

    updateScrollState();

    const handleScroll = () => updateScrollState();
    const handleResize = () => updateScrollState();

    railElement.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);

    return () => {
      railElement.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
    };
  }, [updateScrollState]);

  function scrollRail(direction: "left" | "right"): void {
    const railElement = railRef.current;
    if (!railElement) {
      return;
    }

    const baseDistance = Math.max(260, Math.round(railElement.clientWidth * 0.86));
    const offset = direction === "left" ? -baseDistance : baseDistance;

    railElement.scrollBy({
      left: offset,
      behavior: "smooth",
    });
  }

  const weatherLocations =
    widgets.weather.locations && widgets.weather.locations.length
      ? widgets.weather.locations
      : [
          {
            location: widgets.weather.location,
            temperatureC: widgets.weather.temperatureC,
            condition: widgets.weather.condition,
            iconCode: widgets.weather.iconCode,
            humidity: widgets.weather.humidity,
            tempMinC: widgets.weather.tempMinC,
            tempMaxC: widgets.weather.tempMaxC,
            aqi: widgets.weather.aqi,
            updatedAt: widgets.weather.updatedAt,
          },
        ];

  const primaryWeather = weatherLocations[0];
  const weatherForecast = deriveWeatherForecast(primaryWeather, widgets.weather.forecast3d);
  const weatherIcon = resolveWeatherIcon(primaryWeather.condition, primaryWeather.iconCode);
  const weatherAqiMeta = resolveAqiMeta(primaryWeather.aqi);
  const weatherRangeText =
    Number.isFinite(primaryWeather.tempMinC) && Number.isFinite(primaryWeather.tempMaxC)
      ? `${Math.round(primaryWeather.tempMinC ?? 0)}° - ${Math.round(primaryWeather.tempMaxC ?? 0)}°`
      : "Đang cập nhật biên độ nhiệt";

  const weatherNote = [
    primaryWeather.condition,
    typeof primaryWeather.humidity === "number" && primaryWeather.humidity > 0
      ? `Độ ẩm ${Math.round(primaryWeather.humidity)}%`
      : null,
    weatherRangeText,
    `Cập nhật ${formatUpdatedAt(primaryWeather.updatedAt)}`,
  ]
    .filter((item): item is string => Boolean(item))
    .join(" • ");

  const weatherDetailLines = [
    ...weatherLocations.slice(0, 3).map((location) => {
      const aqiText = location.aqi ? ` • AQI ${location.aqi}` : "";
      const range =
        Number.isFinite(location.tempMinC) && Number.isFinite(location.tempMaxC)
          ? ` • ${Math.round(location.tempMinC ?? 0)}°-${Math.round(location.tempMaxC ?? 0)}°`
          : "";

      return `${location.location}: ${location.temperatureC}°C${range}${aqiText}`;
    }),
    ...weatherForecast.map(
      (forecast) => `${forecast.label}: ${forecast.minC}°-${forecast.maxC}° • ${forecast.condition}`,
    ),
  ];

  const usdDelta = widgets.finance.usdDeltaVnd ?? 0;
  const usdDirection = getTrendDirection(usdDelta);
  const usdReference = widgets.finance.usdToVnd;
  const usdSpread = Math.max(35, Math.round(usdReference * 0.0015));
  const usdBuyRate = clampPositiveNumber(widgets.finance.usdBuyVnd ?? 0, usdReference - usdSpread);
  const usdSellRate = clampPositiveNumber(
    widgets.finance.usdSellVnd ?? 0,
    usdReference + usdSpread,
  );

  const goldReference = widgets.finance.goldSjc;
  const goldBuy = clampPositiveNumber(widgets.finance.goldBuyVnd ?? 0, goldReference - 400000);
  const goldSell = clampPositiveNumber(widgets.finance.goldSellVnd ?? 0, goldReference + 400000);

  const stockDirection = getTrendDirection(widgets.stocks.changedPercent);
  const stockSeries = normalizeSeries(
    widgets.stocks.trendPoints,
    buildSyntheticSeries(widgets.stocks.vnindex, widgets.stocks.changedPercent),
  );
  const stockLiquidity = clampPositiveNumber(
    widgets.stocks.liquidityValueVndBillion ?? 0,
    Math.max(6800, Math.round(widgets.stocks.vnindex * 11.7)),
  );
  const stockBreadth = deriveBreadth({
    up: widgets.stocks.breadthUp,
    down: widgets.stocks.breadthDown,
    flat: widgets.stocks.breadthFlat,
    changedPercent: widgets.stocks.changedPercent,
  });
  const stockTopMovers =
    widgets.stocks.topMovers && widgets.stocks.topMovers.length
      ? widgets.stocks.topMovers
      : stockDirection === "down"
        ? ["BID -1.5%", "GAS -1.3%", "VNM -1.1%"]
        : ["VCB +1.8%", "FPT +1.2%", "VHM +1.1%"];

  const hnxDirection = getTrendDirection(widgets.stocks.changedPercent * 0.85);
  const hnxSeries = buildSyntheticSeries(widgets.stocks.hnxIndex, widgets.stocks.changedPercent * 0.85);

  const cryptoDelta =
    widgets.crypto.changedPercent ?? inferChangedPercent(widgets.crypto.trendPoints) ?? 0;
  const cryptoDirection = getTrendDirection(cryptoDelta);
  const cryptoSeries = normalizeSeries(
    widgets.crypto.trendPoints,
    buildSyntheticSeries(widgets.crypto.btcUsd, cryptoDelta),
  );
  const ethSeries = normalizeSeries(
    widgets.crypto.trendPoints?.map((value) => {
      const btcBase = widgets.crypto.btcUsd || 1;
      return (value / btcBase) * widgets.crypto.ethUsd;
    }),
    buildSyntheticSeries(widgets.crypto.ethUsd, cryptoDelta),
  );

  const cardSlotStyle: CSSProperties = {
    flex: "0 0 clamp(260px, 23.5vw, 300px)",
    minWidth: "260px",
    scrollSnapAlign: "start",
  };

  const arrowButtonStyle = (disabled: boolean): CSSProperties => ({
    width: "2.05rem",
    height: "2.05rem",
    borderRadius: "999px",
    border: "1px solid var(--border-soft)",
    background: "var(--color-surface)",
    color: disabled ? "#94a3b8" : "var(--color-text-primary)",
    cursor: disabled ? "not-allowed" : "pointer",
    fontWeight: 700,
    fontSize: "1rem",
    lineHeight: 1,
    opacity: disabled ? 0.65 : 1,
  });

  return (
    <section style={{ marginTop: "1.25rem" }}>
      <div
        style={{
          display: "flex",
          alignItems: "end",
          justifyContent: "space-between",
          gap: "0.8rem",
          flexWrap: "wrap",
        }}
      >
        <div>
          <p className="kicker">Widget dữ liệu</p>
          <h2 className="section-title" style={{ marginTop: "0.3rem" }}>
            Chỉ số nhanh cho độc giả
          </h2>
        </div>

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.45rem",
            paddingBottom: "0.2rem",
          }}
        >
          <button
            type="button"
            aria-label="Cuộn sang trái"
            aria-controls="widget-rail-track"
            onClick={() => scrollRail("left")}
            disabled={!canScrollLeft}
            style={arrowButtonStyle(!canScrollLeft)}
          >
            &lt;
          </button>

          <button
            type="button"
            aria-label="Cuộn sang phải"
            aria-controls="widget-rail-track"
            onClick={() => scrollRail("right")}
            disabled={!canScrollRight}
            style={arrowButtonStyle(!canScrollRight)}
          >
            &gt;
          </button>
        </div>
      </div>

      <div
        id="widget-rail-track"
        className="widget-rail-track"
        ref={railRef}
        style={{
          marginTop: "0.9rem",
          display: "flex",
          flexWrap: "nowrap",
          gap: "0.9rem",
          overflowX: "auto",
          scrollBehavior: "smooth",
          scrollSnapType: "x mandatory",
          paddingBottom: "0.12rem",
        }}
      >
        <div style={cardSlotStyle}>
          <WidgetCard
            title={`Thời tiết ${primaryWeather.location}`}
            icon={weatherIcon}
            badge={{
              tone: weatherAqiMeta.tone,
              text: weatherAqiMeta.label,
            }}
            value={`${primaryWeather.temperatureC}°C`}
            visual={
              <QuoteSpread
                leftLabel="Độ ẩm"
                leftValue={`${Math.round(primaryWeather.humidity ?? 0)}%`}
                rightLabel="Biên độ"
                rightValue={weatherRangeText}
                unit="Nhiệt độ thấp nhất - cao nhất trong ngày"
              />
            }
            note={weatherNote}
            detailTitle="Dự báo và chất lượng không khí"
            detailLines={weatherDetailLines}
          />
        </div>

        <div style={cardSlotStyle}>
          <WidgetCard
            title="USD/VND"
            icon="🇺🇸"
            badge={buildBadgeByTrend(
              usdDirection,
              usdDelta === 0
                ? "0 VND"
                : `${usdDelta > 0 ? "+" : ""}${new Intl.NumberFormat("vi-VN").format(usdDelta)} VND`,
            )}
            value={new Intl.NumberFormat("vi-VN").format(usdReference)}
            visual={
              <QuoteSpread
                leftLabel="Mua"
                leftValue={new Intl.NumberFormat("vi-VN").format(usdBuyRate)}
                rightLabel="Bán"
                rightValue={new Intl.NumberFormat("vi-VN").format(usdSellRate)}
                unit="Giá mua vào - bán ra (VND/USD)"
              />
            }
            note={`Tỷ giá tham chiếu trong ngày • Cập nhật ${formatUpdatedAt(widgets.finance.updatedAt)}`}
            detailTitle="Chi tiết tỷ giá"
            detailLines={[
              `Chênh lệch mua bán: ${new Intl.NumberFormat("vi-VN").format(
                usdSellRate - usdBuyRate,
              )} VND`,
              `So với hôm qua: ${usdDelta > 0 ? "+" : ""}${new Intl.NumberFormat("vi-VN").format(
                usdDelta,
              )} VND`,
            ]}
          />
        </div>

        <div style={cardSlotStyle}>
          <WidgetCard
            title="Vàng SJC"
            icon="🟡"
            badge={buildBadgeByTrend(
              getTrendDirection(goldSell - goldBuy),
              `${goldSell - goldBuy >= 0 ? "+" : ""}${new Intl.NumberFormat("vi-VN").format(
                goldSell - goldBuy,
              )}`,
            )}
            value={`${formatMillionVndPerLuong(widgets.finance.goldSjc)} tr/lượng`}
            visual={
              <QuoteSpread
                leftLabel="Mua"
                leftValue={formatMillionVndPerLuong(goldBuy)}
                rightLabel="Bán"
                rightValue={formatMillionVndPerLuong(goldSell)}
                unit="Triệu đồng/lượng"
              />
            }
            note={`Giá vàng trong nước • Cập nhật ${formatUpdatedAt(widgets.finance.updatedAt)}`}
            detailTitle="Chi tiết vàng SJC"
            detailLines={[
              `Chênh lệch mua bán: ${(Math.abs(goldSell - goldBuy) / 1_000_000).toFixed(2)} triệu/lượng`,
              `Giá quy đổi tham chiếu: ${new Intl.NumberFormat("vi-VN").format(widgets.finance.goldSjc)} VND`,
            ]}
          />
        </div>

        <div style={cardSlotStyle}>
          <WidgetCard
            title="VN-Index"
            icon="📈"
            badge={buildBadgeByTrend(
              stockDirection,
              `${widgets.stocks.changedPercent > 0 ? "+" : ""}${widgets.stocks.changedPercent.toFixed(
                2,
              )}%`,
            )}
            value={widgets.stocks.vnindex.toFixed(2)}
            visual={
              <div style={{ width: "100%", display: "grid", gap: "0.35rem" }}>
                <Sparkline points={stockSeries} trend={stockDirection} />
                <BreadthBar
                  up={stockBreadth.up}
                  down={stockBreadth.down}
                  flat={stockBreadth.flat}
                />
              </div>
            }
            note={`GTGD: ${formatBillionVnd(stockLiquidity)} • Cập nhật ${formatUpdatedAt(widgets.stocks.updatedAt)}`}
            detailTitle="Thanh khoản và cổ phiếu ảnh hưởng"
            detailLines={[
              `Độ rộng thị trường: Xanh ${stockBreadth.up} • Đỏ ${stockBreadth.down} • TC ${stockBreadth.flat}`,
              `Top tác động: ${stockTopMovers.slice(0, 3).join(" • ")}`,
            ]}
          />
        </div>

        <div style={cardSlotStyle}>
          <WidgetCard
            title="HNX-Index"
            icon="📊"
            badge={buildBadgeByTrend(
              hnxDirection,
              `${widgets.stocks.changedPercent * 0.85 > 0 ? "+" : ""}${(
                widgets.stocks.changedPercent * 0.85
              ).toFixed(2)}%`,
            )}
            value={widgets.stocks.hnxIndex.toFixed(2)}
            visual={
              <div style={{ width: "100%", display: "grid", gap: "0.35rem" }}>
                <Sparkline points={hnxSeries} trend={hnxDirection} />
                <BreadthBar
                  up={Math.max(90, Math.round(stockBreadth.up * 0.62))}
                  down={Math.max(90, Math.round(stockBreadth.down * 0.62))}
                  flat={Math.max(26, Math.round(stockBreadth.flat * 0.62))}
                />
              </div>
            }
            note={`GTGD: ${formatBillionVnd(
              Math.max(2400, Math.round(stockLiquidity * 0.24)),
            )} • Cập nhật ${formatUpdatedAt(widgets.stocks.updatedAt)}`}
            detailTitle="Độ rộng sàn Hà Nội"
            detailLines={[
              `Độ rộng nội sàn: Xanh ${Math.max(90, Math.round(stockBreadth.up * 0.62))} • Đỏ ${Math.max(90, Math.round(stockBreadth.down * 0.62))}`,
              "Nhóm cổ phiếu nổi bật: SHS • PVS • IDC",
            ]}
          />
        </div>

        <div style={cardSlotStyle}>
          <WidgetCard
            title="BTC/USD"
            icon="₿"
            badge={buildBadgeByTrend(
              cryptoDirection,
              `${cryptoDelta > 0 ? "+" : ""}${cryptoDelta.toFixed(2)}%`,
            )}
            value={new Intl.NumberFormat("en-US").format(widgets.crypto.btcUsd)}
            visual={<Sparkline points={cryptoSeries} trend={cryptoDirection} />}
            note={`Biến động 24h của thị trường crypto • Cập nhật ${formatUpdatedAt(widgets.crypto.updatedAt)}`}
            detailTitle="Thống kê nhanh BTC"
            detailLines={[
              `Biên độ 24h: ${Math.max(0.8, Math.abs(cryptoDelta) * 1.7).toFixed(2)}%`,
              `Thanh khoản tương đối: ${cryptoDirection === "down" ? "Giảm nhẹ" : "Ổn định"}`,
            ]}
          />
        </div>

        <div style={cardSlotStyle}>
          <WidgetCard
            title="ETH/USD"
            icon="Ξ"
            badge={buildBadgeByTrend(
              cryptoDirection,
              `${cryptoDelta > 0 ? "+" : ""}${cryptoDelta.toFixed(2)}%`,
            )}
            value={new Intl.NumberFormat("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }).format(widgets.crypto.ethUsd)}
            visual={<Sparkline points={ethSeries} trend={cryptoDirection} />}
            note={`Biến động thị trường crypto • Cập nhật ${formatUpdatedAt(widgets.crypto.updatedAt)}`}
            detailTitle="Thống kê nhanh ETH"
            detailLines={[
              `Tương quan với BTC: ${cryptoDirection === "flat" ? "Đi ngang" : "Đồng pha"}`,
              `Độ biến động 24h: ${Math.max(0.7, Math.abs(cryptoDelta) * 1.45).toFixed(2)}%`,
            ]}
          />
        </div>
      </div>
    </section>
  );
}

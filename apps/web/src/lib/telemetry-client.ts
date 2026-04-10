"use client";

export type TelemetrySurface = "home_highlight" | "home_block" | "search";

type TelemetryEventType = "impression" | "click";

type TrackTelemetryInput = {
  articleId: number;
  surface: TelemetrySurface;
  slot?: string;
};

const DEFAULT_API_BASE_URL = "http://localhost:38789/v1";
const SESSION_STORAGE_KEY = "news_telemetry_session_id";

function resolveApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL;

  if (configured && configured.trim().length > 0) {
    return configured;
  }

  return DEFAULT_API_BASE_URL;
}

function getSessionId(): string {
  const fallbackSession = `session-${Date.now()}`;

  try {
    const current = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (current && current.trim().length >= 8) {
      return current;
    }

    const nextSession =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : fallbackSession;

    window.localStorage.setItem(SESSION_STORAGE_KEY, nextSession);
    return nextSession;
  } catch {
    return fallbackSession;
  }
}

function buildPayload(input: TrackTelemetryInput) {
  return {
    articleId: input.articleId,
    surface: input.surface,
    slot: input.slot,
    sessionId: getSessionId(),
    occurredAt: new Date().toISOString(),
    locale: document.documentElement.lang || navigator.language || "vi-VN",
  };
}

export function trackTelemetryEvent(
  eventType: TelemetryEventType,
  input: TrackTelemetryInput,
): void {
  if (!Number.isFinite(input.articleId) || input.articleId <= 0) {
    return;
  }

  const url = `${resolveApiBaseUrl()}/telemetry/${eventType}`;
  const body = JSON.stringify(buildPayload(input));

  if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    const queued = navigator.sendBeacon(
      url,
      new Blob([body], { type: "application/json" }),
    );

    if (queued) {
      return;
    }
  }

  void fetch(url, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body,
    keepalive: true,
    credentials: "omit",
  });
}

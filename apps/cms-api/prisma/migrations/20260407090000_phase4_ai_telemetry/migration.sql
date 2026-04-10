-- Phase 4: AI highlight scoring, summaries, and telemetry tracking.
DO $$
BEGIN
  CREATE TYPE "TelemetryEventType" AS ENUM ('IMPRESSION', 'CLICK');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "highlight_scores" (
  "id" BIGSERIAL PRIMARY KEY,
  "article_id" BIGINT NOT NULL,
  "rule_score" NUMERIC(5,2) NOT NULL,
  "ai_score" NUMERIC(5,2) NOT NULL,
  "final_score" NUMERIC(5,2) NOT NULL,
  "passed_threshold" BOOLEAN NOT NULL,
  "scored_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "highlight_scores_article_id_fkey"
    FOREIGN KEY ("article_id")
    REFERENCES "articles" ("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "highlight_scores_passed_threshold_final_score_idx"
  ON "highlight_scores" ("passed_threshold", "final_score" DESC);

CREATE INDEX IF NOT EXISTS "highlight_scores_article_id_scored_at_idx"
  ON "highlight_scores" ("article_id", "scored_at" DESC);

CREATE TABLE IF NOT EXISTS "highlight_summaries" (
  "id" BIGSERIAL PRIMARY KEY,
  "highlight_score_id" BIGINT NOT NULL,
  "summary_text" TEXT NOT NULL,
  "model_name" VARCHAR(120) NOT NULL,
  "version_no" INTEGER NOT NULL DEFAULT 1,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "highlight_summaries_highlight_score_id_fkey"
    FOREIGN KEY ("highlight_score_id")
    REFERENCES "highlight_scores" ("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "highlight_summaries_score_id_version_no_idx"
  ON "highlight_summaries" ("highlight_score_id", "version_no" DESC);

CREATE TABLE IF NOT EXISTS "telemetry_events" (
  "id" BIGSERIAL PRIMARY KEY,
  "article_id" BIGINT NOT NULL,
  "event_type" "TelemetryEventType" NOT NULL,
  "surface" VARCHAR(50) NOT NULL,
  "slot" VARCHAR(30),
  "session_id" VARCHAR(120) NOT NULL,
  "locale" VARCHAR(12) NOT NULL DEFAULT 'vi-VN',
  "ip_hash" VARCHAR(64),
  "occurred_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "telemetry_events_article_id_fkey"
    FOREIGN KEY ("article_id")
    REFERENCES "articles" ("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "telemetry_events_event_type_occurred_at_idx"
  ON "telemetry_events" ("event_type", "occurred_at" DESC);

CREATE INDEX IF NOT EXISTS "telemetry_events_article_id_surface_occurred_at_idx"
  ON "telemetry_events" ("article_id", "surface", "occurred_at" DESC);

-- Add media management tables for CMS uploads and article attachments.
DO $$
BEGIN
  CREATE TYPE "MediaType" AS ENUM ('IMAGE', 'VIDEO');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE "MediaStorage" AS ENUM ('LOCAL', 'S3');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "media_assets" (
  "id" BIGSERIAL PRIMARY KEY,
  "uploaded_by" BIGINT NOT NULL,
  "file_url" VARCHAR(500) NOT NULL,
  "storage_key" VARCHAR(255) NOT NULL,
  "storage" "MediaStorage" NOT NULL DEFAULT 'LOCAL',
  "media_type" "MediaType" NOT NULL,
  "mime_type" VARCHAR(120) NOT NULL,
  "size_bytes" INTEGER NOT NULL,
  "folder" VARCHAR(80),
  "alt_text" VARCHAR(160),
  "caption" VARCHAR(300),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "media_assets_storage_key_key" UNIQUE ("storage_key"),
  CONSTRAINT "media_assets_uploaded_by_fkey"
    FOREIGN KEY ("uploaded_by")
    REFERENCES "users" ("id")
    ON DELETE RESTRICT
    ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "media_assets_uploaded_by_created_at_idx"
  ON "media_assets" ("uploaded_by", "created_at");

CREATE INDEX IF NOT EXISTS "media_assets_media_type_created_at_idx"
  ON "media_assets" ("media_type", "created_at");

CREATE TABLE IF NOT EXISTS "article_media" (
  "article_id" BIGINT NOT NULL,
  "media_asset_id" BIGINT NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "article_media_pkey" PRIMARY KEY ("article_id", "media_asset_id"),
  CONSTRAINT "article_media_article_id_fkey"
    FOREIGN KEY ("article_id")
    REFERENCES "articles" ("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT "article_media_media_asset_id_fkey"
    FOREIGN KEY ("media_asset_id")
    REFERENCES "media_assets" ("id")
    ON DELETE RESTRICT
    ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "article_media_media_asset_id_article_id_idx"
  ON "article_media" ("media_asset_id", "article_id");

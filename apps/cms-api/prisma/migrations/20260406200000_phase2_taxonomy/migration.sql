-- Add taxonomy entities for editorial classification.
CREATE TABLE IF NOT EXISTS "categories" (
  "id" BIGSERIAL PRIMARY KEY,
  "name" VARCHAR(180) NOT NULL,
  "slug" VARCHAR(200) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "categories_slug_key" UNIQUE ("slug")
);

CREATE INDEX IF NOT EXISTS "categories_name_idx"
  ON "categories" ("name");

CREATE TABLE IF NOT EXISTS "tags" (
  "id" BIGSERIAL PRIMARY KEY,
  "name" VARCHAR(120) NOT NULL,
  "slug" VARCHAR(150) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "tags_slug_key" UNIQUE ("slug")
);

CREATE INDEX IF NOT EXISTS "tags_name_idx"
  ON "tags" ("name");

CREATE TABLE IF NOT EXISTS "article_categories" (
  "article_id" BIGINT NOT NULL,
  "category_id" BIGINT NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "article_categories_pkey" PRIMARY KEY ("article_id", "category_id"),
  CONSTRAINT "article_categories_article_id_fkey"
    FOREIGN KEY ("article_id")
    REFERENCES "articles" ("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT "article_categories_category_id_fkey"
    FOREIGN KEY ("category_id")
    REFERENCES "categories" ("id")
    ON DELETE RESTRICT
    ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "article_categories_category_id_article_id_idx"
  ON "article_categories" ("category_id", "article_id");

CREATE TABLE IF NOT EXISTS "article_tags" (
  "article_id" BIGINT NOT NULL,
  "tag_id" BIGINT NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "article_tags_pkey" PRIMARY KEY ("article_id", "tag_id"),
  CONSTRAINT "article_tags_article_id_fkey"
    FOREIGN KEY ("article_id")
    REFERENCES "articles" ("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT "article_tags_tag_id_fkey"
    FOREIGN KEY ("tag_id")
    REFERENCES "tags" ("id")
    ON DELETE RESTRICT
    ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "article_tags_tag_id_article_id_idx"
  ON "article_tags" ("tag_id", "article_id");

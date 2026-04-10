-- Add new workflow state used by the editorial approval step.
DO $$
BEGIN
  ALTER TYPE "ArticleWorkflowStatus" ADD VALUE 'APPROVED';
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Store optional excerpt in article payloads.
ALTER TABLE "articles"
ADD COLUMN IF NOT EXISTS "excerpt" TEXT;

-- Persist security-sensitive CMS actions for traceability.
CREATE TABLE IF NOT EXISTS "audit_logs" (
  "id" BIGSERIAL PRIMARY KEY,
  "actor_user_id" BIGINT,
  "resource" VARCHAR(80) NOT NULL,
  "action" VARCHAR(80) NOT NULL,
  "resource_id" VARCHAR(120),
  "metadata" JSONB,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "audit_logs_actor_user_id_fkey"
    FOREIGN KEY ("actor_user_id")
    REFERENCES "users" ("id")
    ON DELETE SET NULL
    ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "audit_logs_actor_user_id_created_at_idx"
  ON "audit_logs" ("actor_user_id", "created_at");

CREATE INDEX IF NOT EXISTS "audit_logs_resource_action_created_at_idx"
  ON "audit_logs" ("resource", "action", "created_at");

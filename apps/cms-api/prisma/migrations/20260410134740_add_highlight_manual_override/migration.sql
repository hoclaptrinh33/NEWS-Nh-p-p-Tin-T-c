-- AlterEnum
ALTER TYPE "MediaStorage" ADD VALUE 'CLOUDINARY';

-- AlterTable
ALTER TABLE "highlight_scores" ADD COLUMN     "is_manual_override" BOOLEAN NOT NULL DEFAULT false;

-- RenameIndex
ALTER INDEX "highlight_summaries_score_id_version_no_idx" RENAME TO "highlight_summaries_highlight_score_id_version_no_idx";

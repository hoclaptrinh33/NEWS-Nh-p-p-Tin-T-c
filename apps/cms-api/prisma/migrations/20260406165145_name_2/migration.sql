DO $$
BEGIN
	IF EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = 'public'
			AND table_name = 'categories'
			AND column_name = 'updated_at'
	) THEN
		ALTER TABLE "categories" ALTER COLUMN "updated_at" DROP DEFAULT;
	END IF;
END $$;

DO $$
BEGIN
	IF EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = 'public'
			AND table_name = 'tags'
			AND column_name = 'updated_at'
	) THEN
		ALTER TABLE "tags" ALTER COLUMN "updated_at" DROP DEFAULT;
	END IF;
END $$;

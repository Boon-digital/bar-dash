CREATE TABLE "published_weeks" (
	"week_start" date PRIMARY KEY,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_by" uuid
);
--> statement-breakpoint
ALTER TABLE "shifts" ADD COLUMN "cancelled_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "published_weeks" ADD CONSTRAINT "published_weeks_published_by_users_id_fkey" FOREIGN KEY ("published_by") REFERENCES "users"("id");--> statement-breakpoint
-- A week with at least one published shift is published, also when it still has drafts (Ruben, 2026-12-27)
INSERT INTO "published_weeks" ("week_start", "published_at")
SELECT
	date_trunc('week', "shifts"."starts_at" AT TIME ZONE "company"."timezone")::date,
	coalesce(min("shifts"."published_at"), now())
FROM "shifts"
CROSS JOIN "company"
WHERE "shifts"."status" = 'published'
GROUP BY 1;--> statement-breakpoint
UPDATE "shifts" SET "cancelled_at" = "updated_at" WHERE "status" = 'cancelled';

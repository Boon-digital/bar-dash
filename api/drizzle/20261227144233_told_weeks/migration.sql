CREATE TABLE "told_weeks" (
	"user_id" uuid,
	"week_start" date,
	"shifts" jsonb NOT NULL,
	"told_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "told_weeks_pkey" PRIMARY KEY("user_id","week_start")
);
--> statement-breakpoint
ALTER TABLE "told_weeks" ADD CONSTRAINT "told_weeks_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id");--> statement-breakpoint
-- Shifts that are already published count as told, or everyone gets their old weeks again. Weeks start on Monday
INSERT INTO "told_weeks" ("user_id", "week_start", "shifts")
SELECT
	"user_id",
	date_trunc('week', "start_on_clock")::date,
	jsonb_agg(jsonb_build_object(
		'id', "id",
		'date', to_char("start_on_clock", 'YYYY-MM-DD'),
		'startTime', to_char("start_on_clock", 'HH24:MI'),
		'endTime', to_char("end_on_clock", 'HH24:MI'),
		'position', jsonb_build_object('id', "position_id", 'name', "position_name"),
		'notes', "notes"
	))
FROM (
	SELECT
		"shifts"."id",
		"shifts"."user_id",
		"shifts"."position_id",
		"shifts"."notes",
		"positions"."name" AS "position_name",
		"shifts"."starts_at" AT TIME ZONE "company"."timezone" AS "start_on_clock",
		"shifts"."ends_at" AT TIME ZONE "company"."timezone" AS "end_on_clock"
	FROM "shifts"
	JOIN "positions" ON "positions"."id" = "shifts"."position_id"
	CROSS JOIN "company"
	WHERE "shifts"."status" = 'published'
) AS "published"
GROUP BY 1, 2;

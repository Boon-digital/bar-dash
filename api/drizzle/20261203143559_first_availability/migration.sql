-- Written by hand: from now on, no row for a day means "can't work". So everyone who is here already
-- gets "all day" on all seven days. New people get the same when you invite them (addFirstWeek in hours.service.ts)
INSERT INTO "schedule_hours" ("id", "user_id", "day_of_week", "start_time", "end_time")
SELECT gen_random_uuid(), "users"."id", "day", '00:00', '00:00'
FROM "users" CROSS JOIN generate_series(0, 6) AS "day"
WHERE NOT EXISTS (SELECT 1 FROM "schedule_hours" WHERE "schedule_hours"."user_id" = "users"."id");

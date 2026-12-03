CREATE TYPE "position_color" AS ENUM('blue', 'green', 'violet', 'pink', 'teal', 'orange', 'dark');--> statement-breakpoint
CREATE TABLE "positions" (
	"id" uuid PRIMARY KEY,
	"name" text NOT NULL,
	"color" "position_color" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE UNIQUE INDEX "positions_name_idx" ON "positions" (lower("name"));--> statement-breakpoint
-- Written by hand: what a new bar starts with. You change them on the Company page
INSERT INTO "positions" ("id", "name", "color") VALUES
	(gen_random_uuid(), 'Bar', 'blue'),
	(gen_random_uuid(), 'Floor', 'green'),
	(gen_random_uuid(), 'Kitchen', 'violet');

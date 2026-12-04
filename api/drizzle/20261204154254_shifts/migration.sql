CREATE TYPE "shift_status" AS ENUM('draft', 'published', 'cancelled');--> statement-breakpoint
CREATE TABLE "shifts" (
	"id" uuid PRIMARY KEY,
	"user_id" uuid NOT NULL,
	"position_id" uuid NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"status" "shift_status" DEFAULT 'draft'::"shift_status" NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shifts_times_check" CHECK ("ends_at" > "starts_at")
);
--> statement-breakpoint
CREATE INDEX "shifts_starts_at_idx" ON "shifts" ("starts_at");--> statement-breakpoint
CREATE INDEX "shifts_user_id_idx" ON "shifts" ("user_id","starts_at");--> statement-breakpoint
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_position_id_positions_id_fkey" FOREIGN KEY ("position_id") REFERENCES "positions"("id");--> statement-breakpoint
ALTER TABLE "shifts" ADD CONSTRAINT "shifts_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id");
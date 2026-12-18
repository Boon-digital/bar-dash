CREATE TABLE "email_logs" (
	"id" uuid PRIMARY KEY,
	"user_id" uuid NOT NULL,
	"to_address" text NOT NULL,
	"week_start" date NOT NULL,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"sent_by" uuid NOT NULL,
	"resend_id" text,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "shifts" ADD COLUMN "published_at" timestamp with time zone;--> statement-breakpoint
-- Shifts that were published before this column existed: we do not know when, so the moment they were made is the best guess
UPDATE "shifts" SET "published_at" = "created_at" WHERE "status" <> 'draft';--> statement-breakpoint
CREATE INDEX "email_logs_user_id_idx" ON "email_logs" ("user_id","created_at");--> statement-breakpoint
ALTER TABLE "email_logs" ADD CONSTRAINT "email_logs_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "email_logs" ADD CONSTRAINT "email_logs_sent_by_users_id_fkey" FOREIGN KEY ("sent_by") REFERENCES "users"("id");
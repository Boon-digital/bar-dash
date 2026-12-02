CREATE TYPE "language" AS ENUM('en', 'nl');--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "language" "language";
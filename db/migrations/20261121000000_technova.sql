BEGIN;

CREATE TABLE "attempts" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"data" text NOT NULL,
	"started" bigint NOT NULL,
	"submitted" integer DEFAULT 0 NOT NULL,
	"score" integer
);

CREATE UNIQUE INDEX "attempts_user_id_unique" ON "attempts" ("user_id");

CREATE TABLE "questions" (
	"id" text PRIMARY KEY NOT NULL,
	"subject" text NOT NULL,
	"data" text NOT NULL,
	"published" integer DEFAULT 0 NOT NULL
);

CREATE TABLE "registrations" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"data" text NOT NULL,
	"created" text NOT NULL
);

CREATE UNIQUE INDEX "registrations_user_id_unique" ON "registrations" ("user_id");

CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL
);

CREATE TABLE "sync_queue" (
	"id" text PRIMARY KEY NOT NULL,
	"payload" text NOT NULL,
	"synced" integer DEFAULT 0 NOT NULL,
	"created" text NOT NULL
);

COMMIT;

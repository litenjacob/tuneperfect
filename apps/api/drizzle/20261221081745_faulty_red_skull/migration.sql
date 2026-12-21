CREATE TABLE "performances" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid NOT NULL,
	"song_hash" varchar(256) NOT NULL,
	"song_title" text NOT NULL,
	"song_artist" text NOT NULL,
	"score" integer NOT NULL,
	"difficulty" text DEFAULT 'easy' NOT NULL,
	"played_at" timestamp NOT NULL,
	"timeline" jsonb NOT NULL,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE INDEX "performances_user_id_played_at_index" ON "performances" ("user_id","played_at");--> statement-breakpoint
CREATE INDEX "performances_user_id_song_hash_index" ON "performances" ("user_id","song_hash");--> statement-breakpoint
ALTER TABLE "performances" ADD CONSTRAINT "performances_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
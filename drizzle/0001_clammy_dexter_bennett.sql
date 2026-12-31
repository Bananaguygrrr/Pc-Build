ALTER TABLE "price_history" ADD COLUMN "source" text;--> statement-breakpoint
-- Bestehender Verlauf stammt aus den Beispieldaten.
UPDATE "price_history" SET "source" = 'seed';--> statement-breakpoint
ALTER TABLE "price_history" ALTER COLUMN "source" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "price_history" DROP CONSTRAINT "price_history_offer_id_day_pk";--> statement-breakpoint
ALTER TABLE "price_history" ADD CONSTRAINT "price_history_offer_id_source_day_pk" PRIMARY KEY("offer_id","source","day");--> statement-breakpoint
ALTER TABLE "offers" ADD COLUMN "removed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "parts" ADD COLUMN "color" text;--> statement-breakpoint
ALTER TABLE "parts" ADD COLUMN "lighting" boolean;--> statement-breakpoint
ALTER TABLE "parts" ADD COLUMN "specs_source" text;--> statement-breakpoint
ALTER TABLE "parts" ADD COLUMN "specs_checked_on" date;--> statement-breakpoint
ALTER TABLE "parts" ADD COLUMN "specs_unverified" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
CREATE INDEX "offers_part_slug_idx" ON "offers" USING btree ("part_slug");--> statement-breakpoint
CREATE INDEX "offers_source_idx" ON "offers" USING btree ("source");

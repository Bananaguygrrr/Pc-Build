CREATE TABLE "countries" (
	"code" text PRIMARY KEY NOT NULL,
	"currency" text NOT NULL,
	"language" text NOT NULL,
	"timezone" text NOT NULL,
	"vat_permille" integer NOT NULL,
	"postal_pattern" text NOT NULL,
	"active" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "offers" (
	"id" text PRIMARY KEY NOT NULL,
	"part_slug" text NOT NULL,
	"shop_id" text NOT NULL,
	"country" text NOT NULL,
	"currency" text NOT NULL,
	"price_rappen" integer NOT NULL,
	"shipping_rappen" integer,
	"availability" text NOT NULL,
	"delivery_note" text,
	"seller" text,
	"pickup" boolean,
	"strike_price_rappen" integer,
	"sale_starts_on" date,
	"url" text NOT NULL,
	"affiliate" boolean NOT NULL,
	"source" text NOT NULL,
	"observed_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "parts" (
	"slug" text PRIMARY KEY NOT NULL,
	"category" text NOT NULL,
	"manufacturer" text NOT NULL,
	"name" text NOT NULL,
	"gtin" text,
	"mpn" text,
	"specs" jsonb NOT NULL,
	"length_mm" double precision,
	"width_mm" double precision,
	"height_mm" double precision,
	"source" text NOT NULL,
	"license" text,
	"model_url" text,
	"image_url" text
);
--> statement-breakpoint
CREATE TABLE "postal_codes" (
	"country" text NOT NULL,
	"zip" text NOT NULL,
	"city" text NOT NULL,
	"lat" double precision NOT NULL,
	"lon" double precision NOT NULL,
	CONSTRAINT "postal_codes_country_zip_city_pk" PRIMARY KEY("country","zip","city")
);
--> statement-breakpoint
CREATE TABLE "price_history" (
	"offer_id" text NOT NULL,
	"day" date NOT NULL,
	"price_rappen" integer,
	"shipping_rappen" integer,
	"state" text NOT NULL,
	CONSTRAINT "price_history_offer_id_day_pk" PRIMARY KEY("offer_id","day")
);
--> statement-breakpoint
CREATE TABLE "shops" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"country" text NOT NULL,
	"delivers_to" jsonb NOT NULL,
	"website" text NOT NULL,
	"shipping_rappen" integer,
	"free_shipping_from_rappen" integer,
	"data_source" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "store_branches" (
	"id" text PRIMARY KEY NOT NULL,
	"shop_id" text NOT NULL,
	"name" text NOT NULL,
	"address" text NOT NULL,
	"zip" text NOT NULL,
	"city" text NOT NULL,
	"country" text NOT NULL,
	"lat" double precision NOT NULL,
	"lon" double precision NOT NULL,
	"pickup" boolean NOT NULL
);
--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_part_slug_parts_slug_fk" FOREIGN KEY ("part_slug") REFERENCES "public"."parts"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_country_countries_code_fk" FOREIGN KEY ("country") REFERENCES "public"."countries"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "postal_codes" ADD CONSTRAINT "postal_codes_country_countries_code_fk" FOREIGN KEY ("country") REFERENCES "public"."countries"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_history" ADD CONSTRAINT "price_history_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."offers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shops" ADD CONSTRAINT "shops_country_countries_code_fk" FOREIGN KEY ("country") REFERENCES "public"."countries"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store_branches" ADD CONSTRAINT "store_branches_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store_branches" ADD CONSTRAINT "store_branches_country_countries_code_fk" FOREIGN KEY ("country") REFERENCES "public"."countries"("code") ON DELETE no action ON UPDATE no action;
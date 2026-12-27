CREATE TABLE "accounts" (
	"user_id" text NOT NULL,
	"type" text NOT NULL,
	"provider" text NOT NULL,
	"provider_account_id" text NOT NULL,
	"refresh_token" text,
	"access_token" text,
	"expires_at" integer,
	"token_type" text,
	"scope" text,
	"id_token" text,
	"session_state" text,
	CONSTRAINT "accounts_provider_provider_account_id_pk" PRIMARY KEY("provider","provider_account_id")
);
--> statement-breakpoint
CREATE TABLE "ascendancies" (
	"id" text PRIMARY KEY NOT NULL,
	"class_id" text NOT NULL,
	"name_pt" text NOT NULL,
	"name_en" text NOT NULL,
	"tagline_pt" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "build_variants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"build_id" uuid NOT NULL,
	"name_pt" text NOT NULL,
	"stage_label" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"skill_setups" jsonb NOT NULL,
	"gear_slots" jsonb NOT NULL,
	"passive_tree_data" jsonb NOT NULL,
	"notes_markdown_pt" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "build_votes" (
	"user_id" text NOT NULL,
	"build_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "build_votes_user_id_build_id_pk" PRIMARY KEY("user_id","build_id")
);
--> statement-breakpoint
CREATE TABLE "builds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title_pt" text NOT NULL,
	"title_en" text NOT NULL,
	"summary_pt" text NOT NULL,
	"author_id" text,
	"author_name" text NOT NULL,
	"is_verified" boolean DEFAULT false NOT NULL,
	"patch_code" text NOT NULL,
	"class_id" text NOT NULL,
	"ascendancy_id" text NOT NULL,
	"main_skill_pt" text NOT NULL,
	"main_skill_en" text NOT NULL,
	"build_type" text NOT NULL,
	"budget_tier" text NOT NULL,
	"tier_rank" text DEFAULT 'A' NOT NULL,
	"difficulty" text DEFAULT 'Moderada' NOT NULL,
	"tags" text[] DEFAULT '{}' NOT NULL,
	"youtube_url" text,
	"pob_code" text,
	"votes_count" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'published' NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "builds_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"build_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "data_snapshots" (
	"key" text PRIMARY KEY NOT NULL,
	"league" text DEFAULT 'Standard' NOT NULL,
	"source" text DEFAULT 'fallback' NOT NULL,
	"payload" jsonb NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "game_entities_db" (
	"id" text PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"name_pt" text NOT NULL,
	"name_en" text NOT NULL,
	"base_type_en" text,
	"rarity" text DEFAULT 'unique' NOT NULL,
	"attribute" text,
	"slot" text,
	"stats_json" jsonb NOT NULL,
	"patch_code" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "patches" (
	"code" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"is_current" boolean DEFAULT false NOT NULL,
	"released_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "poe_classes" (
	"id" text PRIMARY KEY NOT NULL,
	"name_pt" text NOT NULL,
	"name_en" text NOT NULL,
	"primary_attributes" text[] NOT NULL,
	"accent_color" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"session_token" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"expires" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_saved_builds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"file_name" text NOT NULL,
	"class_id" text NOT NULL,
	"ascendancy_id" text DEFAULT '' NOT NULL,
	"allocated_node_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"attribute_choices" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"rim_bonuses" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"raw_build_json" jsonb,
	"published_build_id" uuid,
	"source" text DEFAULT 'planner' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text,
	"username" text,
	"email" text,
	"email_verified" timestamp,
	"password_hash" text,
	"image" text,
	"is_verified_creator" boolean DEFAULT false NOT NULL,
	"role" text DEFAULT 'user' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username"),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification_tokens" (
	"identifier" text NOT NULL,
	"token" text NOT NULL,
	"expires" timestamp NOT NULL,
	CONSTRAINT "verification_tokens_identifier_token_pk" PRIMARY KEY("identifier","token")
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ascendancies" ADD CONSTRAINT "ascendancies_class_id_poe_classes_id_fk" FOREIGN KEY ("class_id") REFERENCES "public"."poe_classes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "build_variants" ADD CONSTRAINT "build_variants_build_id_builds_id_fk" FOREIGN KEY ("build_id") REFERENCES "public"."builds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "build_votes" ADD CONSTRAINT "build_votes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "build_votes" ADD CONSTRAINT "build_votes_build_id_builds_id_fk" FOREIGN KEY ("build_id") REFERENCES "public"."builds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "builds" ADD CONSTRAINT "builds_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "builds" ADD CONSTRAINT "builds_patch_code_patches_code_fk" FOREIGN KEY ("patch_code") REFERENCES "public"."patches"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "builds" ADD CONSTRAINT "builds_class_id_poe_classes_id_fk" FOREIGN KEY ("class_id") REFERENCES "public"."poe_classes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "builds" ADD CONSTRAINT "builds_ascendancy_id_ascendancies_id_fk" FOREIGN KEY ("ascendancy_id") REFERENCES "public"."ascendancies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_build_id_builds_id_fk" FOREIGN KEY ("build_id") REFERENCES "public"."builds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_entities_db" ADD CONSTRAINT "game_entities_db_patch_code_patches_code_fk" FOREIGN KEY ("patch_code") REFERENCES "public"."patches"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_saved_builds" ADD CONSTRAINT "user_saved_builds_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_saved_builds" ADD CONSTRAINT "user_saved_builds_published_build_id_builds_id_fk" FOREIGN KEY ("published_build_id") REFERENCES "public"."builds"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "user_saved_builds_user_updated_idx" ON "user_saved_builds" USING btree ("user_id","updated_at");
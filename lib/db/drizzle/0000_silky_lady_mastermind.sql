CREATE TABLE "digevito_cases" (
	"id" serial PRIMARY KEY NOT NULL,
	"problem_id" integer,
	"message_id" text NOT NULL,
	"channel_id" text NOT NULL,
	"thread_id" text,
	"user_id" text NOT NULL,
	"guild_id" text NOT NULL,
	"original_query" text NOT NULL,
	"solved" boolean DEFAULT false NOT NULL,
	"solved_at" timestamp,
	"is_false_positive" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "digevito_knowledge" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"tipo" text NOT NULL,
	"servicio" text NOT NULL,
	"url" text NOT NULL,
	"description" text NOT NULL,
	"keywords" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "digevito_problems" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"keywords" text[] DEFAULT '{}' NOT NULL,
	"occurrences" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "digevito_solutions" (
	"id" serial PRIMARY KEY NOT NULL,
	"problem_id" integer NOT NULL,
	"description" text NOT NULL,
	"cause_description" text DEFAULT '' NOT NULL,
	"steps" text[] DEFAULT '{}' NOT NULL,
	"source" text DEFAULT 'ai' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "digevito_cases" ADD CONSTRAINT "digevito_cases_problem_id_digevito_problems_id_fk" FOREIGN KEY ("problem_id") REFERENCES "public"."digevito_problems"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "digevito_solutions" ADD CONSTRAINT "digevito_solutions_problem_id_digevito_problems_id_fk" FOREIGN KEY ("problem_id") REFERENCES "public"."digevito_problems"("id") ON DELETE no action ON UPDATE no action;
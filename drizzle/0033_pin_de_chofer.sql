ALTER TABLE "intentos_acceso" DROP CONSTRAINT "intentos_acceso_tipo_valido";--> statement-breakpoint
ALTER TABLE "choferes" ADD COLUMN "pin_hash" text;--> statement-breakpoint
ALTER TABLE "choferes" ADD COLUMN "pin_asignado_en" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "intentos_acceso" ADD CONSTRAINT "intentos_acceso_tipo_valido" CHECK (tipo IN ('correo', 'ip', 'folio', 'chofer'));--> statement-breakpoint
ALTER TABLE "choferes" ADD CONSTRAINT "choferes_pin_es_hash" CHECK ("choferes"."pin_hash" IS NULL OR "choferes"."pin_hash" LIKE '$argon2id$%');
CREATE TABLE "cargas_de_combustible" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ayuntamiento_id" uuid NOT NULL,
	"vehiculo_id" uuid NOT NULL,
	"litros" numeric(5, 2) NOT NULL,
	"km" integer NOT NULL,
	"folio" text NOT NULL,
	"cargada_en" timestamp with time zone DEFAULT now() NOT NULL,
	"registrado_por_usuario_id" uuid NOT NULL,
	CONSTRAINT "cargas_de_combustible_litros_validos" CHECK (litros BETWEEN 0.1 AND 500),
	CONSTRAINT "cargas_de_combustible_km_valido" CHECK (km BETWEEN 0 AND 9999999),
	CONSTRAINT "cargas_de_combustible_folio_acotado" CHECK (char_length(folio) BETWEEN 1 AND 30)
);
--> statement-breakpoint
ALTER TABLE "cargas_de_combustible" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "cargas_de_combustible" ADD CONSTRAINT "cargas_de_combustible_ayuntamiento_id_ayuntamientos_id_fk" FOREIGN KEY ("ayuntamiento_id") REFERENCES "public"."ayuntamientos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cargas_de_combustible" ADD CONSTRAINT "cargas_de_combustible_vehiculo_tenant_fk" FOREIGN KEY ("vehiculo_id","ayuntamiento_id") REFERENCES "public"."vehiculos"("id","ayuntamiento_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cargas_de_combustible" ADD CONSTRAINT "cargas_de_combustible_registrado_por_tenant_fk" FOREIGN KEY ("registrado_por_usuario_id","ayuntamiento_id") REFERENCES "public"."usuarios"("id","ayuntamiento_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "cargas_de_combustible_tenant_idx" ON "cargas_de_combustible" USING btree ("ayuntamiento_id");--> statement-breakpoint
CREATE INDEX "cargas_de_combustible_vehiculo_idx" ON "cargas_de_combustible" USING btree ("ayuntamiento_id","vehiculo_id","cargada_en");--> statement-breakpoint
CREATE POLICY "cargas_de_combustible_tenant" ON "cargas_de_combustible" AS PERMISSIVE FOR ALL TO "xula_app" USING (ayuntamiento_id = NULLIF(current_setting('app.tenant', true), '')::uuid) WITH CHECK (ayuntamiento_id = NULLIF(current_setting('app.tenant', true), '')::uuid);--> statement-breakpoint
ALTER TABLE "cargas_de_combustible" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
-- Solo SELECT e INSERT: una carga no se corrige ni se borra, porque es la
-- evidencia contra la que se compara lo recorrido. Un error de captura se
-- documenta con otra carga, no reescribiendo la primera.
GRANT SELECT, INSERT ON "cargas_de_combustible" TO "xula_app";

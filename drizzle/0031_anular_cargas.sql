ALTER TABLE "cargas_de_combustible" ADD COLUMN "anulada_en" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "cargas_de_combustible" ADD COLUMN "anulada_por_usuario_id" uuid;--> statement-breakpoint
ALTER TABLE "cargas_de_combustible" ADD CONSTRAINT "cargas_de_combustible_anulada_por_tenant_fk" FOREIGN KEY ("anulada_por_usuario_id","ayuntamiento_id") REFERENCES "public"."usuarios"("id","ayuntamiento_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "cargas_de_combustible_folio_vigente_idx" ON "cargas_de_combustible" USING btree ("ayuntamiento_id","vehiculo_id",lower("folio")) WHERE anulada_en IS NULL;--> statement-breakpoint
ALTER TABLE "cargas_de_combustible" ADD CONSTRAINT "cargas_de_combustible_anulacion_completa" CHECK ((anulada_en IS NULL) = (anulada_por_usuario_id IS NULL));--> statement-breakpoint
-- La aplicacion anula una carga, nunca la reescribe: el UPDATE se concede
-- solo sobre las dos columnas de la anulacion. Litros, km y folio siguen
-- fuera de su alcance, igual que DELETE.
GRANT UPDATE ("anulada_en", "anulada_por_usuario_id") ON "cargas_de_combustible" TO "xula_app";

-- La FK compuesta de las fotos necesita la clave (id, ayuntamiento_id) de
-- la carga antes de crearse.
ALTER TABLE "cargas_de_combustible" ADD CONSTRAINT "cargas_de_combustible_id_tenant_key" UNIQUE("id","ayuntamiento_id");--> statement-breakpoint
CREATE TABLE "fotos_de_flotilla" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ayuntamiento_id" uuid NOT NULL,
	"viaje_id" uuid,
	"carga_id" uuid,
	"momento" text NOT NULL,
	"clave" text NOT NULL,
	"tipo" text NOT NULL,
	"subida_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "fotos_de_flotilla_momento_valido" CHECK (momento IN ('SALIDA', 'REGRESO', 'ODOMETRO_DE_CARGA', 'TICKET_DE_CARGA')),
	CONSTRAINT "fotos_de_flotilla_de_viaje_o_de_carga" CHECK ((momento IN ('SALIDA', 'REGRESO') AND viaje_id IS NOT NULL AND carga_id IS NULL)
        OR (momento IN ('ODOMETRO_DE_CARGA', 'TICKET_DE_CARGA') AND carga_id IS NOT NULL AND viaje_id IS NULL)),
	CONSTRAINT "fotos_de_flotilla_tipo_valido" CHECK (tipo IN ('image/jpeg', 'image/png')),
	CONSTRAINT "fotos_de_flotilla_clave_del_municipio" CHECK (starts_with(clave, ayuntamiento_id::text || '/flotilla/'))
);
--> statement-breakpoint
ALTER TABLE "fotos_de_flotilla" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "fotos_de_flotilla" ADD CONSTRAINT "fotos_de_flotilla_ayuntamiento_id_ayuntamientos_id_fk" FOREIGN KEY ("ayuntamiento_id") REFERENCES "public"."ayuntamientos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fotos_de_flotilla" ADD CONSTRAINT "fotos_de_flotilla_viaje_tenant_fk" FOREIGN KEY ("viaje_id","ayuntamiento_id") REFERENCES "public"."viajes"("id","ayuntamiento_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fotos_de_flotilla" ADD CONSTRAINT "fotos_de_flotilla_carga_tenant_fk" FOREIGN KEY ("carga_id","ayuntamiento_id") REFERENCES "public"."cargas_de_combustible"("id","ayuntamiento_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "fotos_de_flotilla_tenant_idx" ON "fotos_de_flotilla" USING btree ("ayuntamiento_id");--> statement-breakpoint
CREATE UNIQUE INDEX "fotos_de_flotilla_viaje_momento_idx" ON "fotos_de_flotilla" USING btree ("viaje_id","momento") WHERE viaje_id IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "fotos_de_flotilla_carga_momento_idx" ON "fotos_de_flotilla" USING btree ("carga_id","momento") WHERE carga_id IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "fotos_de_flotilla_clave_idx" ON "fotos_de_flotilla" USING btree ("clave");--> statement-breakpoint
CREATE POLICY "fotos_de_flotilla_tenant" ON "fotos_de_flotilla" AS PERMISSIVE FOR ALL TO "xula_app" USING (ayuntamiento_id = NULLIF(current_setting('app.tenant', true), '')::uuid) WITH CHECK (ayuntamiento_id = NULLIF(current_setting('app.tenant', true), '')::uuid);--> statement-breakpoint
ALTER TABLE "fotos_de_flotilla" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
-- Solo SELECT e INSERT: una foto es evidencia de lo capturado y no se
-- reemplaza ni se borra.
GRANT SELECT, INSERT ON "fotos_de_flotilla" TO "xula_app";

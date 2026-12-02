CREATE TABLE "choferes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ayuntamiento_id" uuid NOT NULL,
	"nombre" text NOT NULL,
	"licencia_vence" date,
	"baja_en" timestamp with time zone,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "choferes_id_tenant_key" UNIQUE("id","ayuntamiento_id"),
	CONSTRAINT "choferes_nombre_acotado" CHECK (char_length(nombre) BETWEEN 2 AND 120)
);
--> statement-breakpoint
ALTER TABLE "choferes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "vehiculos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ayuntamiento_id" uuid NOT NULL,
	"numero_economico" text NOT NULL,
	"placas" text NOT NULL,
	"descripcion" text NOT NULL,
	"tipo" text NOT NULL,
	"odometro_inicial" integer NOT NULL,
	"baja_en" timestamp with time zone,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vehiculos_id_tenant_key" UNIQUE("id","ayuntamiento_id"),
	CONSTRAINT "vehiculos_tipo_valido" CHECK (tipo IN ('AUTOMOVIL', 'CAMIONETA', 'CAMION', 'AMBULANCIA', 'MOTOCICLETA', 'MAQUINARIA', 'OTRO')),
	CONSTRAINT "vehiculos_numero_acotado" CHECK (char_length(numero_economico) BETWEEN 1 AND 20),
	CONSTRAINT "vehiculos_placas_acotadas" CHECK (char_length(placas) BETWEEN 1 AND 12),
	CONSTRAINT "vehiculos_descripcion_acotada" CHECK (char_length(descripcion) BETWEEN 2 AND 80),
	CONSTRAINT "vehiculos_odometro_valido" CHECK (odometro_inicial BETWEEN 0 AND 9999999)
);
--> statement-breakpoint
ALTER TABLE "vehiculos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "viajes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ayuntamiento_id" uuid NOT NULL,
	"vehiculo_id" uuid NOT NULL,
	"chofer_id" uuid NOT NULL,
	"motivo" text NOT NULL,
	"destino" text NOT NULL,
	"sale_en" timestamp with time zone DEFAULT now() NOT NULL,
	"km_salida" integer NOT NULL,
	"regresa_en" timestamp with time zone,
	"km_llegada" integer,
	"registrado_por_usuario_id" uuid NOT NULL,
	CONSTRAINT "viajes_id_tenant_key" UNIQUE("id","ayuntamiento_id"),
	CONSTRAINT "viajes_motivo_valido" CHECK (motivo IN ('SERVICIOS_PUBLICOS', 'OBRA_PUBLICA', 'COMISION_OFICIAL', 'TRASLADO_DE_PERSONAL', 'APOYO_A_LA_CIUDADANIA', 'SEGURIDAD_PUBLICA', 'MANTENIMIENTO_DE_UNIDAD', 'OTRO')),
	CONSTRAINT "viajes_destino_acotado" CHECK (char_length(destino) BETWEEN 2 AND 120),
	CONSTRAINT "viajes_km_salida_valido" CHECK (km_salida BETWEEN 0 AND 9999999),
	CONSTRAINT "viajes_regreso_completo" CHECK ((regresa_en IS NULL) = (km_llegada IS NULL)),
	CONSTRAINT "viajes_km_llegada_valido" CHECK (km_llegada IS NULL OR km_llegada >= km_salida),
	CONSTRAINT "viajes_regreso_posterior" CHECK (regresa_en IS NULL OR regresa_en >= sale_en)
);
--> statement-breakpoint
ALTER TABLE "viajes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "choferes" ADD CONSTRAINT "choferes_ayuntamiento_id_ayuntamientos_id_fk" FOREIGN KEY ("ayuntamiento_id") REFERENCES "public"."ayuntamientos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehiculos" ADD CONSTRAINT "vehiculos_ayuntamiento_id_ayuntamientos_id_fk" FOREIGN KEY ("ayuntamiento_id") REFERENCES "public"."ayuntamientos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "viajes" ADD CONSTRAINT "viajes_ayuntamiento_id_ayuntamientos_id_fk" FOREIGN KEY ("ayuntamiento_id") REFERENCES "public"."ayuntamientos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "viajes" ADD CONSTRAINT "viajes_vehiculo_tenant_fk" FOREIGN KEY ("vehiculo_id","ayuntamiento_id") REFERENCES "public"."vehiculos"("id","ayuntamiento_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "viajes" ADD CONSTRAINT "viajes_chofer_tenant_fk" FOREIGN KEY ("chofer_id","ayuntamiento_id") REFERENCES "public"."choferes"("id","ayuntamiento_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "viajes" ADD CONSTRAINT "viajes_registrado_por_tenant_fk" FOREIGN KEY ("registrado_por_usuario_id","ayuntamiento_id") REFERENCES "public"."usuarios"("id","ayuntamiento_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "choferes_tenant_idx" ON "choferes" USING btree ("ayuntamiento_id");--> statement-breakpoint
CREATE INDEX "vehiculos_tenant_idx" ON "vehiculos" USING btree ("ayuntamiento_id");--> statement-breakpoint
CREATE UNIQUE INDEX "vehiculos_numero_activo_idx" ON "vehiculos" USING btree ("ayuntamiento_id",lower("numero_economico")) WHERE baja_en IS NULL;--> statement-breakpoint
CREATE INDEX "viajes_tenant_idx" ON "viajes" USING btree ("ayuntamiento_id");--> statement-breakpoint
CREATE INDEX "viajes_vehiculo_idx" ON "viajes" USING btree ("ayuntamiento_id","vehiculo_id");--> statement-breakpoint
CREATE INDEX "viajes_chofer_idx" ON "viajes" USING btree ("ayuntamiento_id","chofer_id");--> statement-breakpoint
CREATE UNIQUE INDEX "viajes_uno_abierto_idx" ON "viajes" USING btree ("ayuntamiento_id","vehiculo_id") WHERE regresa_en IS NULL;--> statement-breakpoint
CREATE POLICY "choferes_tenant" ON "choferes" AS PERMISSIVE FOR ALL TO "xula_app" USING (ayuntamiento_id = NULLIF(current_setting('app.tenant', true), '')::uuid) WITH CHECK (ayuntamiento_id = NULLIF(current_setting('app.tenant', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "vehiculos_tenant" ON "vehiculos" AS PERMISSIVE FOR ALL TO "xula_app" USING (ayuntamiento_id = NULLIF(current_setting('app.tenant', true), '')::uuid) WITH CHECK (ayuntamiento_id = NULLIF(current_setting('app.tenant', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "viajes_tenant" ON "viajes" AS PERMISSIVE FOR ALL TO "xula_app" USING (ayuntamiento_id = NULLIF(current_setting('app.tenant', true), '')::uuid) WITH CHECK (ayuntamiento_id = NULLIF(current_setting('app.tenant', true), '')::uuid);--> statement-breakpoint
ALTER TABLE "choferes" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "vehiculos" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "viajes" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
-- Sin DELETE: vehiculos y choferes se dan de baja con `baja_en`, y un viaje
-- no se borra, porque es el registro contra el que se compara el
-- combustible.
GRANT SELECT, INSERT, UPDATE ON "choferes" TO "xula_app";--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON "vehiculos" TO "xula_app";--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON "viajes" TO "xula_app";

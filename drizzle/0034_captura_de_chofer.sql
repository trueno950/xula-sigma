ALTER TABLE "cargas_de_combustible" ALTER COLUMN "registrado_por_usuario_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "viajes" ALTER COLUMN "registrado_por_usuario_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "cargas_de_combustible" ADD COLUMN "registrado_por_chofer_id" uuid;--> statement-breakpoint
ALTER TABLE "viajes" ADD COLUMN "registrado_por_chofer_id" uuid;--> statement-breakpoint
ALTER TABLE "cargas_de_combustible" ADD CONSTRAINT "cargas_de_combustible_registrado_por_chofer_tenant_fk" FOREIGN KEY ("registrado_por_chofer_id","ayuntamiento_id") REFERENCES "public"."choferes"("id","ayuntamiento_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "viajes" ADD CONSTRAINT "viajes_registrado_por_chofer_tenant_fk" FOREIGN KEY ("registrado_por_chofer_id","ayuntamiento_id") REFERENCES "public"."choferes"("id","ayuntamiento_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cargas_de_combustible" ADD CONSTRAINT "cargas_de_combustible_un_autor" CHECK (num_nonnulls(registrado_por_usuario_id, registrado_por_chofer_id) = 1);--> statement-breakpoint
ALTER TABLE "viajes" ADD CONSTRAINT "viajes_un_autor" CHECK (num_nonnulls(registrado_por_usuario_id, registrado_por_chofer_id) = 1);
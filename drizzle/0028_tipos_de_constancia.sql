-- S2 de `constancias-tipos`: entran RESIDENCIA, ORIGEN, BAJOS_RECURSOS y
-- DEPENDENCIA_ECONOMICA a la categoria cerrada de tipos de documento.
--
-- Solo se amplian los dos CHECK: las columnas siguen siendo `text`, ninguna
-- fila existente cambia -todas son VECINDAD y siguen cabiendo- y no hay RLS,
-- GRANT ni FK nuevos que agregar. El consecutivo ya es por tipo
-- (`folios_de_documentos_pk`), asi que cada tipo nuevo arranca su serie en 1.
ALTER TABLE "constancias" DROP CONSTRAINT "constancias_tipo_valido";--> statement-breakpoint
ALTER TABLE "folios_de_documentos" DROP CONSTRAINT "folios_tipo_valido";--> statement-breakpoint
ALTER TABLE "constancias" ADD CONSTRAINT "constancias_tipo_valido" CHECK (tipo IN ('VECINDAD', 'RESIDENCIA', 'ORIGEN', 'BAJOS_RECURSOS', 'DEPENDENCIA_ECONOMICA'));--> statement-breakpoint
ALTER TABLE "folios_de_documentos" ADD CONSTRAINT "folios_tipo_valido" CHECK (tipo IN ('VECINDAD', 'RESIDENCIA', 'ORIGEN', 'BAJOS_RECURSOS', 'DEPENDENCIA_ECONOMICA'));
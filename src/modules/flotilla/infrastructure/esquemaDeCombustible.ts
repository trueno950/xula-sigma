import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { usuarios } from "@/shared/auth/esquema";
import { columnaTenant, politicaTenant } from "@/shared/tenancy/esquema";
import type { CargaId, ChoferId, VehiculoId } from "../domain";
import { LIMITES } from "../domain";

import { choferes, km, largo, vehiculos } from "./esquemaDeVehiculos";

/**
 * Una carga de combustible. Sin columna de pesos: el sistema no es tesoreria
 * (`ROADMAP.md`, seccion 2) y el control es de litros contra km. La
 * aplicacion no corrige ni borra una carga: es la evidencia que se compara
 * contra lo recorrido. Solo la anula, y el `GRANT UPDATE` de 0031 se limita
 * a las dos columnas de la anulacion.
 */
export const cargasDeCombustible = pgTable(
  "cargas_de_combustible",
  {
    id: uuid().primaryKey().defaultRandom().$type<CargaId>(),
    ayuntamientoId: columnaTenant(),
    vehiculoId: uuid().notNull().$type<VehiculoId>(),
    litros: numeric({ precision: 5, scale: 2, mode: "number" }).notNull(),
    km: integer().notNull(),
    folio: text().notNull(),
    cargadaEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
    /** Quien capturo la carga: un usuario del panel o el chofer por QR. */
    registradoPorUsuarioId: uuid(),
    registradoPorChoferId: uuid().$type<ChoferId>(),
    anuladaEn: timestamp({ withTimezone: true }),
    anuladaPorUsuarioId: uuid(),
  },
  (t) => [
    index("cargas_de_combustible_tenant_idx").on(t.ayuntamientoId),
    unique("cargas_de_combustible_id_tenant_key").on(t.id, t.ayuntamientoId),
    index("cargas_de_combustible_vehiculo_idx").on(
      t.ayuntamientoId,
      t.vehiculoId,
      t.cargadaEn,
    ),
    foreignKey({
      columns: [t.vehiculoId, t.ayuntamientoId],
      foreignColumns: [vehiculos.id, vehiculos.ayuntamientoId],
      name: "cargas_de_combustible_vehiculo_tenant_fk",
    }),
    foreignKey({
      columns: [t.registradoPorUsuarioId, t.ayuntamientoId],
      foreignColumns: [usuarios.id, usuarios.ayuntamientoId],
      name: "cargas_de_combustible_registrado_por_tenant_fk",
    }),
    foreignKey({
      columns: [t.registradoPorChoferId, t.ayuntamientoId],
      foreignColumns: [choferes.id, choferes.ayuntamientoId],
      name: "cargas_de_combustible_registrado_por_chofer_tenant_fk",
    }),
    check(
      "cargas_de_combustible_un_autor",
      sql`num_nonnulls(registrado_por_usuario_id, registrado_por_chofer_id) = 1`,
    ),
    foreignKey({
      columns: [t.anuladaPorUsuarioId, t.ayuntamientoId],
      foreignColumns: [usuarios.id, usuarios.ayuntamientoId],
      name: "cargas_de_combustible_anulada_por_tenant_fk",
    }),
    uniqueIndex("cargas_de_combustible_folio_vigente_idx")
      .on(t.ayuntamientoId, t.vehiculoId, sql`lower(${t.folio})`)
      .where(sql`anulada_en IS NULL`),
    check(
      "cargas_de_combustible_anulacion_completa",
      sql`(anulada_en IS NULL) = (anulada_por_usuario_id IS NULL)`,
    ),
    check(
      "cargas_de_combustible_litros_validos",
      sql.raw(`litros BETWEEN ${LIMITES.litros.min} AND ${LIMITES.litros.max}`),
    ),
    check("cargas_de_combustible_km_valido", km("km")),
    check(
      "cargas_de_combustible_folio_acotado",
      largo("folio", LIMITES.folioDeCarga),
    ),
    politicaTenant("cargas_de_combustible"),
  ],
).enableRLS();

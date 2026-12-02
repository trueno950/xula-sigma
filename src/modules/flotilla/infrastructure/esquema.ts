import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { usuarios } from "@/shared/auth/esquema";
import {
  columnaTenant,
  enumerado,
  politicaTenant,
} from "@/shared/tenancy/esquema";
import type {
  CargaId,
  ChoferId,
  FotoId,
  MomentoDeFoto,
  MotivoDeViaje,
  VehiculoId,
  ViajeId,
} from "../domain";
import { LIMITES, MOMENTOS_DE_FOTO, MOTIVOS_DE_VIAJE } from "../domain";

import { cargasDeCombustible } from "./esquemaDeCombustible";
import { choferes, km, largo, vehiculos } from "./esquemaDeVehiculos";

export { cargasDeCombustible } from "./esquemaDeCombustible";
export { choferes, vehiculos } from "./esquemaDeVehiculos";

export const viajes = pgTable(
  "viajes",
  {
    id: uuid().primaryKey().defaultRandom().$type<ViajeId>(),
    ayuntamientoId: columnaTenant(),
    vehiculoId: uuid().notNull().$type<VehiculoId>(),
    choferId: uuid().notNull().$type<ChoferId>(),
    motivo: text().notNull().$type<MotivoDeViaje>(),
    destino: text().notNull(),
    saleEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
    kmSalida: integer().notNull(),
    regresaEn: timestamp({ withTimezone: true }),
    kmLlegada: integer(),
    /** Quien capturo la salida: un usuario del panel o el chofer por QR. */
    registradoPorUsuarioId: uuid(),
    registradoPorChoferId: uuid().$type<ChoferId>(),
    // Quien cerro el viaje desde el QR; el palacio queda en la bitacora.
    regresoPorChoferId: uuid().$type<ChoferId>(),
  },
  (t) => [
    index("viajes_tenant_idx").on(t.ayuntamientoId),
    index("viajes_vehiculo_idx").on(t.ayuntamientoId, t.vehiculoId),
    index("viajes_chofer_idx").on(t.ayuntamientoId, t.choferId),
    unique("viajes_id_tenant_key").on(t.id, t.ayuntamientoId),
    // Un solo viaje abierto por vehiculo, tambien entre dos capturas que
    // llegan a la vez: la base es la que decide, no la lectura previa.
    uniqueIndex("viajes_uno_abierto_idx")
      .on(t.ayuntamientoId, t.vehiculoId)
      .where(sql`regresa_en IS NULL`),
    foreignKey({
      columns: [t.vehiculoId, t.ayuntamientoId],
      foreignColumns: [vehiculos.id, vehiculos.ayuntamientoId],
      name: "viajes_vehiculo_tenant_fk",
    }),
    foreignKey({
      columns: [t.choferId, t.ayuntamientoId],
      foreignColumns: [choferes.id, choferes.ayuntamientoId],
      name: "viajes_chofer_tenant_fk",
    }),
    foreignKey({
      columns: [t.registradoPorUsuarioId, t.ayuntamientoId],
      foreignColumns: [usuarios.id, usuarios.ayuntamientoId],
      name: "viajes_registrado_por_tenant_fk",
    }),
    foreignKey({
      columns: [t.registradoPorChoferId, t.ayuntamientoId],
      foreignColumns: [choferes.id, choferes.ayuntamientoId],
      name: "viajes_registrado_por_chofer_tenant_fk",
    }),
    foreignKey({
      columns: [t.regresoPorChoferId, t.ayuntamientoId],
      foreignColumns: [choferes.id, choferes.ayuntamientoId],
      name: "viajes_regreso_por_chofer_tenant_fk",
    }),
    check(
      "viajes_un_autor",
      sql`num_nonnulls(registrado_por_usuario_id, registrado_por_chofer_id) = 1`,
    ),
    check("viajes_motivo_valido", enumerado("motivo", MOTIVOS_DE_VIAJE)),
    check("viajes_destino_acotado", largo("destino", LIMITES.destino)),
    check("viajes_km_salida_valido", km("km_salida")),
    // El regreso llega completo o no llega: hora y km van juntos.
    check(
      "viajes_regreso_completo",
      sql`(regresa_en IS NULL) = (km_llegada IS NULL)`,
    ),
    check(
      "viajes_km_llegada_valido",
      sql`km_llegada IS NULL OR km_llegada >= km_salida`,
    ),
    check(
      "viajes_regreso_posterior",
      sql`regresa_en IS NULL OR regresa_en >= sale_en`,
    ),
    politicaTenant("viajes"),
  ],
).enableRLS();

/**
 * La foto de un momento de un viaje o de una carga. El archivo vive en el
 * almacen de objetos (regla 10) y aca solo su clave, que nunca sale del
 * servidor: la foto se entrega por `/flotilla/fotos/[id]`, que la lee bajo
 * RLS. Solo SELECT e INSERT: una foto es evidencia y no se reemplaza.
 */
export const fotosDeFlotilla = pgTable(
  "fotos_de_flotilla",
  {
    id: uuid().primaryKey().defaultRandom().$type<FotoId>(),
    ayuntamientoId: columnaTenant(),
    viajeId: uuid().$type<ViajeId>(),
    cargaId: uuid().$type<CargaId>(),
    momento: text().notNull().$type<MomentoDeFoto>(),
    clave: text().notNull(),
    tipo: text().notNull().$type<"image/jpeg" | "image/png">(),
    subidaEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("fotos_de_flotilla_tenant_idx").on(t.ayuntamientoId),
    foreignKey({
      columns: [t.viajeId, t.ayuntamientoId],
      foreignColumns: [viajes.id, viajes.ayuntamientoId],
      name: "fotos_de_flotilla_viaje_tenant_fk",
    }),
    foreignKey({
      columns: [t.cargaId, t.ayuntamientoId],
      foreignColumns: [
        cargasDeCombustible.id,
        cargasDeCombustible.ayuntamientoId,
      ],
      name: "fotos_de_flotilla_carga_tenant_fk",
    }),
    uniqueIndex("fotos_de_flotilla_viaje_momento_idx")
      .on(t.viajeId, t.momento)
      .where(sql`viaje_id IS NOT NULL`),
    uniqueIndex("fotos_de_flotilla_carga_momento_idx")
      .on(t.cargaId, t.momento)
      .where(sql`carga_id IS NOT NULL`),
    uniqueIndex("fotos_de_flotilla_clave_idx").on(t.clave),
    check(
      "fotos_de_flotilla_momento_valido",
      enumerado("momento", MOMENTOS_DE_FOTO),
    ),
    check(
      "fotos_de_flotilla_de_viaje_o_de_carga",
      sql`(momento IN ('SALIDA', 'REGRESO') AND viaje_id IS NOT NULL AND carga_id IS NULL)
        OR (momento IN ('ODOMETRO_DE_CARGA', 'TICKET_DE_CARGA') AND carga_id IS NOT NULL AND viaje_id IS NULL)`,
    ),
    check(
      "fotos_de_flotilla_tipo_valido",
      sql`tipo IN ('image/jpeg', 'image/png')`,
    ),
    check(
      "fotos_de_flotilla_clave_del_municipio",
      sql`starts_with(clave, ayuntamiento_id::text || '/flotilla/')`,
    ),
    politicaTenant("fotos_de_flotilla"),
  ],
).enableRLS();

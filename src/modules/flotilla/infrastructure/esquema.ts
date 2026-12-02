import { sql } from "drizzle-orm";
import {
  check,
  date,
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
  ChoferId,
  MotivoDeViaje,
  TipoDeVehiculo,
  VehiculoId,
  ViajeId,
} from "../domain";
import { LIMITES, MOTIVOS_DE_VIAJE, TIPOS_DE_VEHICULO } from "../domain";

const largo = (columna: string, { min, max }: { min: number; max: number }) =>
  sql.raw(`char_length(${columna}) BETWEEN ${min} AND ${max}`);
const km = (columna: string) =>
  sql.raw(`${columna} BETWEEN ${LIMITES.km.min} AND ${LIMITES.km.max}`);

export const vehiculos = pgTable(
  "vehiculos",
  {
    id: uuid().primaryKey().defaultRandom().$type<VehiculoId>(),
    ayuntamientoId: columnaTenant(),
    numeroEconomico: text().notNull(),
    placas: text().notNull(),
    descripcion: text().notNull(),
    tipo: text().notNull().$type<TipoDeVehiculo>(),
    odometroInicial: integer().notNull(),
    bajaEn: timestamp({ withTimezone: true }),
    creadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("vehiculos_tenant_idx").on(t.ayuntamientoId),
    unique("vehiculos_id_tenant_key").on(t.id, t.ayuntamientoId),
    // Unico entre los activos: el numero de una unidad dada de baja se
    // puede volver a asignar.
    uniqueIndex("vehiculos_numero_activo_idx")
      .on(t.ayuntamientoId, sql`lower(${t.numeroEconomico})`)
      .where(sql`baja_en IS NULL`),
    check("vehiculos_tipo_valido", enumerado("tipo", TIPOS_DE_VEHICULO)),
    check(
      "vehiculos_numero_acotado",
      largo("numero_economico", LIMITES.numeroEconomico),
    ),
    check("vehiculos_placas_acotadas", largo("placas", LIMITES.placas)),
    check(
      "vehiculos_descripcion_acotada",
      largo("descripcion", LIMITES.descripcion),
    ),
    check("vehiculos_odometro_valido", km("odometro_inicial")),
    politicaTenant("vehiculos"),
  ],
).enableRLS();

export const choferes = pgTable(
  "choferes",
  {
    id: uuid().primaryKey().defaultRandom().$type<ChoferId>(),
    ayuntamientoId: columnaTenant(),
    nombre: text().notNull(),
    licenciaVence: date(),
    bajaEn: timestamp({ withTimezone: true }),
    creadoEn: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("choferes_tenant_idx").on(t.ayuntamientoId),
    unique("choferes_id_tenant_key").on(t.id, t.ayuntamientoId),
    check("choferes_nombre_acotado", largo("nombre", LIMITES.nombreDeChofer)),
    politicaTenant("choferes"),
  ],
).enableRLS();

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
    registradoPorUsuarioId: uuid().notNull(),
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

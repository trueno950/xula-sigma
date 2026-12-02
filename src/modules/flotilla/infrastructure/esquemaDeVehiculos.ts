import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import {
  columnaTenant,
  enumerado,
  politicaTenant,
} from "@/shared/tenancy/esquema";
import type { ChoferId, TipoDeVehiculo, VehiculoId } from "../domain";
import { LIMITES, TIPOS_DE_VEHICULO } from "../domain";

export const largo = (
  columna: string,
  { min, max }: { min: number; max: number },
) => sql.raw(`char_length(${columna}) BETWEEN ${min} AND ${max}`);
export const km = (columna: string) =>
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
    /** El hash argon2id del PIN de captura; nunca sale de la infraestructura. */
    pinHash: text(),
    pinAsignadoEn: timestamp({ withTimezone: true }),
  },
  (t) => [
    index("choferes_tenant_idx").on(t.ayuntamientoId),
    check(
      "choferes_pin_es_hash",
      sql`${t.pinHash} IS NULL OR ${t.pinHash} LIKE '$argon2id$%'`,
    ),
    unique("choferes_id_tenant_key").on(t.id, t.ayuntamientoId),
    check("choferes_nombre_acotado", largo("nombre", LIMITES.nombreDeChofer)),
    politicaTenant("choferes"),
  ],
).enableRLS();

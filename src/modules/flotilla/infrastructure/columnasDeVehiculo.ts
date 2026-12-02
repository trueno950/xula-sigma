import { sql } from "drizzle-orm";
import { vehiculos } from "./esquema";

/*
 * Lo que se calcula de un vehiculo a partir de sus viajes. Columnas
 * calificadas a mano: dentro de la subconsulta, Drizzle escribe `"id"` sin
 * tabla y Postgres lo resolveria contra `viajes`, no contra `vehiculos`.
 */

/** El odometro inicial o la llegada mas alta de sus viajes. */
export const ultimoKm =
  sql<number>`GREATEST("vehiculos"."odometro_inicial", COALESCE((
  SELECT max(v.km_llegada) FROM viajes v WHERE v.vehiculo_id = "vehiculos"."id"
), 0))`.mapWith(Number);

/** Si tiene un viaje sin regreso. */
export const enViaje = sql<boolean>`EXISTS (
  SELECT 1 FROM viajes v
  WHERE v.vehiculo_id = "vehiculos"."id" AND v.regresa_en IS NULL
)`.mapWith(Boolean);

/** Un `VehiculoGuardado` tal como lo leen el listado y la ficha. */
export const columnasDeVehiculo = {
  id: vehiculos.id,
  numeroEconomico: vehiculos.numeroEconomico,
  placas: vehiculos.placas,
  descripcion: vehiculos.descripcion,
  tipo: vehiculos.tipo,
  odometroInicial: vehiculos.odometroInicial,
  bajaEn: vehiculos.bajaEn,
  ultimoKm,
  enViaje,
};

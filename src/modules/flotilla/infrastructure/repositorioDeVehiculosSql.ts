import { and, asc, eq, isNull, sql } from "drizzle-orm";
import type { RepositorioDeVehiculos } from "../application/puertos";
import { NumeroEconomicoDuplicadoError } from "../domain";
import { vehiculos } from "./esquema";
import { violaRestriccionUnica } from "./violacionDeRestriccion";

// Columnas calificadas a mano: dentro de la subconsulta, Drizzle escribe
// `"id"` sin tabla y Postgres lo resolveria contra `viajes`, no `vehiculos`.
const ultimoKm = sql<number>`GREATEST("vehiculos"."odometro_inicial", COALESCE((
  SELECT max(v.km_llegada) FROM viajes v WHERE v.vehiculo_id = "vehiculos"."id"
), 0))`.mapWith(Number);

const enViaje = sql<boolean>`EXISTS (
  SELECT 1 FROM viajes v
  WHERE v.vehiculo_id = "vehiculos"."id" AND v.regresa_en IS NULL
)`.mapWith(Boolean);

export const repositorioDeVehiculosSql: RepositorioDeVehiculos = {
  async crear(tx, datos) {
    try {
      const [fila] = await tx
        .insert(vehiculos)
        .values(datos)
        .returning({ id: vehiculos.id });
      if (!fila) throw new Error("El alta del vehiculo no devolvio su id.");
      return fila.id;
    } catch (error) {
      if (violaRestriccionUnica(error, "vehiculos_numero_activo_idx")) {
        throw new NumeroEconomicoDuplicadoError();
      }
      throw error;
    }
  },

  async darDeBaja(tx, id) {
    // El lock ordena la baja contra una salida que llegue a la vez: la salida
    // bloquea la misma fila antes de insertar su viaje.
    const [activo] = await tx
      .select({ id: vehiculos.id, enViaje })
      .from(vehiculos)
      .where(and(eq(vehiculos.id, id), isNull(vehiculos.bajaEn)))
      .for("update");
    if (!activo) return "no-encontrado";
    if (activo.enViaje) return "en-viaje";

    await tx
      .update(vehiculos)
      .set({ bajaEn: new Date() })
      .where(eq(vehiculos.id, id));
    return "dado-de-baja";
  },

  listar(tx) {
    return tx
      .select({
        id: vehiculos.id,
        numeroEconomico: vehiculos.numeroEconomico,
        placas: vehiculos.placas,
        descripcion: vehiculos.descripcion,
        tipo: vehiculos.tipo,
        odometroInicial: vehiculos.odometroInicial,
        bajaEn: vehiculos.bajaEn,
        ultimoKm,
        enViaje,
      })
      .from(vehiculos)
      .orderBy(
        sql`${vehiculos.bajaEn} IS NOT NULL`,
        asc(vehiculos.numeroEconomico),
      );
  },
};

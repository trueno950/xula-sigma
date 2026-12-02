import { asc, eq, sql } from "drizzle-orm";
import type { LectorDeCargas } from "../application/puertosDeCombustible";
import { cargasDeCombustible, vehiculos } from "./esquema";

/** El dia civil de la carga: el servidor corre en UTC. */
const diaDeCarga = sql<string>`to_char(${cargasDeCombustible.cargadaEn} AT TIME ZONE 'America/Merida', 'YYYY-MM-DD')`;

export const lectorDeCargasSql: LectorDeCargas = {
  listar(tx, { vehiculoId }) {
    return tx
      .select({
        id: cargasDeCombustible.id,
        vehiculoId: cargasDeCombustible.vehiculoId,
        numeroEconomico: vehiculos.numeroEconomico,
        litros: cargasDeCombustible.litros,
        km: cargasDeCombustible.km,
        folio: cargasDeCombustible.folio,
        cargadaEn: cargasDeCombustible.cargadaEn,
        diaDeCarga,
      })
      .from(cargasDeCombustible)
      .innerJoin(vehiculos, eq(vehiculos.id, cargasDeCombustible.vehiculoId))
      .where(
        vehiculoId ? eq(cargasDeCombustible.vehiculoId, vehiculoId) : undefined,
      )
      .orderBy(asc(cargasDeCombustible.cargadaEn), asc(cargasDeCombustible.km));
  },
};

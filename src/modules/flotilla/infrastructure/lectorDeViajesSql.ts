import { desc, eq, isNull } from "drizzle-orm";
import type { LectorDeViajes } from "../application/puertosDeLectura";
import { choferes, vehiculos, viajes } from "./esquema";

const columnas = {
  id: viajes.id,
  vehiculoId: viajes.vehiculoId,
  numeroEconomico: vehiculos.numeroEconomico,
  descripcion: vehiculos.descripcion,
  chofer: choferes.nombre,
  motivo: viajes.motivo,
  destino: viajes.destino,
  saleEn: viajes.saleEn,
  kmSalida: viajes.kmSalida,
  regresaEn: viajes.regresaEn,
  kmLlegada: viajes.kmLlegada,
};

const consulta = (tx: Parameters<LectorDeViajes["abiertos"]>[0]) =>
  tx
    .select(columnas)
    .from(viajes)
    .innerJoin(vehiculos, eq(vehiculos.id, viajes.vehiculoId))
    .innerJoin(choferes, eq(choferes.id, viajes.choferId));

export const lectorDeViajesSql: LectorDeViajes = {
  abiertos(tx) {
    return consulta(tx)
      .where(isNull(viajes.regresaEn))
      .orderBy(desc(viajes.saleEn));
  },

  async porId(tx, id) {
    const [fila] = await consulta(tx).where(eq(viajes.id, id));
    return fila ?? null;
  },
};

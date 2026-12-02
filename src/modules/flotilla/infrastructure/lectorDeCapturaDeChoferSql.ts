import { and, asc, eq, isNotNull, isNull } from "drizzle-orm";
import type { LectorDeCapturaDeChofer } from "../application/puertosDeCapturaDeChofer";
import { ultimoKm } from "./columnasDeVehiculo";
import { choferes, vehiculos, viajes } from "./esquema";

export const lectorDeCapturaDeChoferSql: LectorDeCapturaDeChofer = {
  async unidad(tx, id) {
    const [fila] = await tx
      .select({
        id: vehiculos.id,
        numeroEconomico: vehiculos.numeroEconomico,
        descripcion: vehiculos.descripcion,
        ultimoKm,
      })
      .from(vehiculos)
      .where(and(eq(vehiculos.id, id), isNull(vehiculos.bajaEn)));
    if (!fila) return null;
    const [abierto] = await tx
      .select({ id: viajes.id, kmSalida: viajes.kmSalida })
      .from(viajes)
      .where(and(eq(viajes.vehiculoId, id), isNull(viajes.regresaEn)));
    return { ...fila, viajeAbierto: abierto ?? null };
  },

  choferesConPin(tx) {
    return tx
      .select({ id: choferes.id, nombre: choferes.nombre })
      .from(choferes)
      .where(and(isNull(choferes.bajaEn), isNotNull(choferes.pinHash)))
      .orderBy(asc(choferes.nombre));
  },
};

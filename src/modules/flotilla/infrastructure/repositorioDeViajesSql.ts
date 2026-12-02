import { and, eq, isNull, sql } from "drizzle-orm";
import type { RepositorioDeViajes } from "../application/puertos";
import { ViajeAbiertoError } from "../domain";
import { columnasDeAutor } from "./columnasDeAutor";
import { enViaje, ultimoKm } from "./columnasDeVehiculo";
import { choferes, vehiculos, viajes } from "./esquema";
import { violaRestriccionUnica } from "./violacionDeRestriccion";

export const repositorioDeViajesSql: RepositorioDeViajes = {
  async unidadParaSalida(tx, id) {
    // Mismo motivo que `darDeBaja` en `repositorioDeVehiculosSql`: primero el
    // lock, despues la lectura con una foto que ya ve lo confirmado.
    const [bloqueada] = await tx
      .select({ id: vehiculos.id })
      .from(vehiculos)
      .where(eq(vehiculos.id, id))
      .for("update");
    if (!bloqueada) return null;
    const [fila] = await tx
      .select({ bajaEn: vehiculos.bajaEn, enViaje, ultimoKm })
      .from(vehiculos)
      .where(eq(vehiculos.id, id));
    if (!fila) return null;
    return {
      deBaja: fila.bajaEn !== null,
      enViaje: fila.enViaje,
      ultimoKm: fila.ultimoKm,
    };
  },

  async choferEstaActivo(tx, id) {
    const [fila] = await tx
      .select({ bajaEn: choferes.bajaEn })
      .from(choferes)
      .where(eq(choferes.id, id));
    return fila ? fila.bajaEn === null : null;
  },

  async crear(tx, { registradoPor, ...datos }) {
    try {
      const [fila] = await tx
        .insert(viajes)
        .values({ ...datos, ...columnasDeAutor(registradoPor) })
        .returning({ id: viajes.id });
      if (!fila) throw new Error("La salida no devolvio el id del viaje.");
      return fila.id;
    } catch (error) {
      // El lock de la unidad ya ordena dos salidas; el indice es la reja si
      // alguien escribe sin pasar por aca.
      if (violaRestriccionUnica(error, "viajes_uno_abierto_idx")) {
        throw new ViajeAbiertoError();
      }
      throw error;
    }
  },

  async paraRegreso(tx, id) {
    const [fila] = await tx
      .select({ kmSalida: viajes.kmSalida, regresaEn: viajes.regresaEn })
      .from(viajes)
      .where(eq(viajes.id, id))
      .for("update");
    return fila
      ? { kmSalida: fila.kmSalida, cerrado: fila.regresaEn !== null }
      : null;
  },

  async cerrar(tx, id, { kmLlegada, registradoPor }) {
    await tx
      .update(viajes)
      .set({
        kmLlegada,
        regresaEn: sql`now()`,
        regresoPorChoferId:
          columnasDeAutor(registradoPor).registradoPorChoferId,
      })
      .where(and(eq(viajes.id, id), isNull(viajes.regresaEn)));
  },
};

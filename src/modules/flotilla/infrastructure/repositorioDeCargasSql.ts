import { and, eq, isNull } from "drizzle-orm";
import type { RepositorioDeCargas } from "../application/puertosDeCombustible";
import { FolioDeCargaDuplicadoError } from "../domain";
import { columnasDeAutor } from "./columnasDeAutor";
import { ultimoKm } from "./columnasDeVehiculo";
import { cargasDeCombustible, vehiculos } from "./esquema";
import { violaRestriccionUnica } from "./violacionDeRestriccion";

export const repositorioDeCargasSql: RepositorioDeCargas = {
  async unidadParaCarga(tx, id) {
    // Mismo motivo que `darDeBaja` en `repositorioDeVehiculosSql`: primero el
    // lock, despues la lectura con una foto que ya ve lo confirmado.
    const [bloqueada] = await tx
      .select({ id: vehiculos.id })
      .from(vehiculos)
      .where(eq(vehiculos.id, id))
      .for("update");
    if (!bloqueada) return null;
    const [fila] = await tx
      .select({ bajaEn: vehiculos.bajaEn, ultimoKm })
      .from(vehiculos)
      .where(eq(vehiculos.id, id));
    if (!fila) return null;
    return { deBaja: fila.bajaEn !== null, ultimoKm: fila.ultimoKm };
  },

  async crear(tx, { registradoPor, ...datos }) {
    try {
      const [fila] = await tx
        .insert(cargasDeCombustible)
        .values({ ...datos, ...columnasDeAutor(registradoPor) })
        .returning({ id: cargasDeCombustible.id });
      if (!fila) throw new Error("La carga no devolvio su id.");
      return fila.id;
    } catch (error) {
      if (
        violaRestriccionUnica(error, "cargas_de_combustible_folio_vigente_idx")
      ) {
        throw new FolioDeCargaDuplicadoError();
      }
      throw error;
    }
  },

  async anular(tx, id, anuladaPorUsuarioId) {
    const filas = await tx
      .update(cargasDeCombustible)
      .set({ anuladaEn: new Date(), anuladaPorUsuarioId })
      .where(
        and(
          eq(cargasDeCombustible.id, id),
          isNull(cargasDeCombustible.anuladaEn),
        ),
      )
      .returning({ id: cargasDeCombustible.id });
    return filas.length > 0;
  },
};

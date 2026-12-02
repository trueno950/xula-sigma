import { eq } from "drizzle-orm";
import type { RepositorioDeCargas } from "../application/puertosDeCombustible";
import { ultimoKm } from "./columnasDeVehiculo";
import { cargasDeCombustible, vehiculos } from "./esquema";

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

  async crear(tx, datos) {
    const [fila] = await tx
      .insert(cargasDeCombustible)
      .values(datos)
      .returning({ id: cargasDeCombustible.id });
    if (!fila) throw new Error("La carga no devolvio su id.");
    return fila.id;
  },
};

import { and, asc, eq, isNull, sql } from "drizzle-orm";
import type { RepositorioDeVehiculos } from "../application/puertos";
import { NumeroEconomicoDuplicadoError } from "../domain";
import { enViaje, ultimoKm } from "./columnasDeVehiculo";
import { vehiculos } from "./esquema";
import { violaRestriccionUnica } from "./violacionDeRestriccion";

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

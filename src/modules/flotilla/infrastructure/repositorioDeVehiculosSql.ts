import { and, asc, eq, isNull, sql } from "drizzle-orm";
import type { RepositorioDeVehiculos } from "../application/puertos";
import { NumeroEconomicoDuplicadoError } from "../domain";
import { columnasDeVehiculo, enViaje } from "./columnasDeVehiculo";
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
    // Lock y lectura en dos sentencias: en READ COMMITTED, la que espero el
    // lock de una salida evalua sus subconsultas con la foto de antes de
    // esperar y no ve el viaje que esa salida acaba de confirmar. La
    // segunda sentencia toma una foto nueva.
    const [activo] = await tx
      .select({ id: vehiculos.id })
      .from(vehiculos)
      .where(and(eq(vehiculos.id, id), isNull(vehiculos.bajaEn)))
      .for("update");
    if (!activo) return "no-encontrado";
    const [estado] = await tx
      .select({ enViaje })
      .from(vehiculos)
      .where(eq(vehiculos.id, id));
    if (estado?.enViaje) return "en-viaje";

    await tx
      .update(vehiculos)
      .set({ bajaEn: new Date() })
      .where(eq(vehiculos.id, id));
    return "dado-de-baja";
  },

  async corregir(tx, id, datos) {
    try {
      const filas = await tx
        .update(vehiculos)
        .set(datos)
        .where(and(eq(vehiculos.id, id), isNull(vehiculos.bajaEn)))
        .returning({ id: vehiculos.id });
      return filas.length > 0;
    } catch (error) {
      if (violaRestriccionUnica(error, "vehiculos_numero_activo_idx")) {
        throw new NumeroEconomicoDuplicadoError();
      }
      throw error;
    }
  },

  listar(tx) {
    return tx
      .select(columnasDeVehiculo)
      .from(vehiculos)
      .orderBy(
        sql`${vehiculos.bajaEn} IS NOT NULL`,
        asc(vehiculos.numeroEconomico),
      );
  },
};

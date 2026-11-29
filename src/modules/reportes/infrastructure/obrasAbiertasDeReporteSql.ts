import { sql } from "drizzle-orm";
import type { ObrasDelReporte } from "../application/puertosDeObras";

/**
 * Cuenta las obras abiertas leyendo la tabla `intervenciones` y no
 * importando `@/modules/intervenciones`: ese modulo ya depende de `reportes`
 * (programar y cerrar obra mueven el reporte), y el import inverso cerraria un
 * ciclo entre los dos `index.ts`, que ademas exportan componentes y Server
 * Actions. Corre en la misma transaccion, asi que la politica de tenant de
 * `intervenciones` sigue poniendo el limite entre municipios.
 *
 * Los estados de la lista los cruza con el dominio de `intervenciones`
 * `obrasAbiertasDeReporteSql.test.ts`.
 */
export const ESTADOS_ABIERTOS_DE_OBRA = [
  "PLANIFICADA",
  "EN_EJECUCION",
] as const;

export const obrasAbiertasDeReporteSql: ObrasDelReporte = {
  async contarAbiertas(tx, reporteId) {
    const [fila] = await tx.execute<{ abiertas: number }>(sql`
      SELECT count(*)::int AS abiertas
        FROM intervenciones
       WHERE reporte_id = ${reporteId}
         AND estado IN (${sql.join(
           ESTADOS_ABIERTOS_DE_OBRA.map((estado) => sql`${estado}`),
           sql`, `,
         )})
    `);

    return fila?.abiertas ?? 0;
  },
};

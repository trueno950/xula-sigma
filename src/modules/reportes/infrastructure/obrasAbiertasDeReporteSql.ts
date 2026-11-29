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
 * Los dos estados son los no terminales de `intervenciones/domain/estado.ts`.
 * Si ese cuadro cambia, el test de integracion
 * `cierreConObrasAbiertas.integration.test.ts` es el que se entera.
 */
export const obrasAbiertasDeReporteSql: ObrasDelReporte = {
  async contarAbiertas(tx, reporteId) {
    const [fila] = await tx.execute<{ abiertas: number }>(sql`
      SELECT count(*)::int AS abiertas
        FROM intervenciones
       WHERE reporte_id = ${reporteId}
         AND estado IN ('PLANIFICADA', 'EN_EJECUCION')
    `);

    return fila?.abiertas ?? 0;
  },
};

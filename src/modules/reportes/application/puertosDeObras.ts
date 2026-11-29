import type { TransaccionTenant } from "@/shared/tenancy/withTenant";
import type { ReporteId } from "../domain";

/**
 * Lo unico que `reportes` necesita saber de las obras de un reporte para
 * cerrarlo (S3 de `reportes-y-obras-coherentes`): cuantas siguen planificadas
 * o en ejecucion, en la transaccion de quien pregunta.
 */
export type ObrasDelReporte = {
  contarAbiertas(tx: TransaccionTenant, reporteId: ReporteId): Promise<number>;
};

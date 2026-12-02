import { type AnyColumn, sql } from "drizzle-orm";
import type { FotoDeCaptura } from "../application/puertosDeFotos";

/**
 * Las fotos de un viaje o de una carga, en la misma consulta del listado. La
 * subconsulta corre bajo el mismo RLS que la principal.
 */
export const fotosDeLaFila = (
  columna: "viaje_id" | "carga_id",
  id: AnyColumn,
) =>
  sql<FotoDeCaptura[]>`coalesce((
    SELECT json_agg(json_build_object('id', f.id, 'momento', f.momento) ORDER BY f.momento)
    FROM fotos_de_flotilla f WHERE f.${sql.raw(columna)} = ${id}
  ), '[]'::json)`;

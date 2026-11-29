import Link from "next/link";
import { fechaCivilCorta } from "@/shared/lib/fecha";
import { CLASES_DE_ENLACE, CLASES_DE_ETIQUETA } from "@/shared/ui";
import type { ObraDeReporte } from "../application/obrasDeReporte";
import { ETIQUETA_DE_TIPO_DE_INTERVENCION } from "../domain";
import { InsigniaDeIntervencion } from "./InsigniaDeIntervencion";

/**
 * Las obras del reporte en su detalle, con su estado (S5 de
 * `reportes-y-obras-coherentes`). Va arriba del panel de acciones y la ve
 * cualquier rol, tambien con el reporte cerrado: antes solo aparecia dentro
 * de «Programar obra…», y un reporte resuelto no decia que obra lo cerro.
 */
export function ListaDeObrasDelReporte({
  obras,
}: {
  obras: readonly ObraDeReporte[];
}) {
  if (obras.length === 0) return null;

  return (
    <section
      aria-labelledby="obras-del-reporte"
      className="flex flex-col gap-2"
    >
      <h2
        id="obras-del-reporte"
        className="text-[15px] font-semibold text-caliza-tinta"
      >
        Obras de este reporte
      </h2>
      <ul className="flex flex-col gap-2">
        {obras.map((obra) => (
          <li
            key={obra.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-caliza-superficie px-3 py-2"
          >
            <span className="flex flex-col">
              <Link
                href={`/intervenciones/${obra.id}`}
                className={`rounded-sm ${CLASES_DE_ENLACE}`}
              >
                {ETIQUETA_DE_TIPO_DE_INTERVENCION[obra.tipo]}
              </Link>
              <span className={CLASES_DE_ETIQUETA}>
                {fechaCivilCorta(obra.fechaDeOcurrencia)}
              </span>
            </span>
            <InsigniaDeIntervencion estado={obra.estado} />
          </li>
        ))}
      </ul>
    </section>
  );
}

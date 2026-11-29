import type { ReactNode } from "react";
import {
  Boton,
  CampoDeLista,
  CLASES_DE_ETIQUETA,
  opcionesEtiquetadas,
  type VarianteDeBoton,
} from "@/shared/ui";
import {
  AREAS_RESPONSABLES,
  ESTADOS_DE_REPORTE,
  type EstadoDeReporte,
  ETIQUETA_DE_AREA,
  esTerminal,
  transicionValida,
} from "../domain";
import { asignarAreaAction } from "./actions/asignarAreaAction";
import { cambiarEstadoAction } from "./actions/cambiarEstadoAction";
import { Desplegable } from "./DesplegableDeAccion";
import { RechazoDeReporte } from "./RechazoDeReporte";

type Props = {
  reporteId: string;
  estadoActual: EstadoDeReporte;
  /** «Programar obra»: lo compone la pagina, que es la que conoce `intervenciones`. */
  programarObra?: ReactNode;
  /**
   * El reporte tiene obras planificadas o en ejecucion (S5 de
   * `reportes-y-obras-coherentes`): no se ofrece resolver ni rechazar, porque
   * el servidor lo rechazaria (`ReporteConObrasAbiertasError`).
   */
  cierreBloqueado?: boolean;
};

const AVISO_DE_CIERRE_BLOQUEADO =
  "Para resolver o rechazar este reporte, primero finalice o cancele sus obras abiertas.";

const ETIQUETAS: Record<EstadoDeReporte, string> = {
  RECIBIDO: "Marcar recibido",
  EN_ATENCION: "Marcar en atención",
  RESUELTO: "Marcar resuelto",
  RECHAZADO: "Rechazar",
};

/** Un `<form>` de transicion de una sola tecla, a todo el ancho del panel. */
function BotonDeTransicion({
  reporteId,
  destino,
  variante,
}: {
  reporteId: string;
  destino: EstadoDeReporte;
  variante: VarianteDeBoton;
}) {
  return (
    <form action={cambiarEstadoAction} className="[&>button]:w-full">
      <input type="hidden" name="id" value={reporteId} />
      <input type="hidden" name="estadoNuevo" value={destino} />
      <Boton type="submit" variante={variante}>
        {ETIQUETAS[destino]}
      </Boton>
    </form>
  );
}

/**
 * El contenido del panel de acciones (S13 de `reportes-ux`). Visible solo si
 * `puedeAdministrarReportes` -la pagina decide, este componente no se guarda
 * a si mismo, mismo reparto que `BotonDeReimpresion`/`BotonDeCancelacion` de
 * `constancias`-.
 *
 * El primer destino valido de `transicionValida` es la accion primaria -la
 * unica con la marca-, el otro destino simple queda de secundaria, y
 * «Programar obra», «Asignar área» y «Rechazar» van plegados: el rechazo al
 * final y tras un divisor, porque es destructivo y nunca puede quedar al lado
 * del paso siguiente (`RechazoDeReporte`).
 *
 * Con `cierreBloqueado` salen los destinos terminales y en su lugar se dice
 * que hacer primero; programar otra obra y asignar el area siguen.
 */
export function AccionesDeReporte({
  reporteId,
  estadoActual,
  programarObra,
  cierreBloqueado = false,
}: Props) {
  const destinos = ESTADOS_DE_REPORTE.filter(
    (destino) =>
      transicionValida(estadoActual, destino) &&
      !(cierreBloqueado && esTerminal(destino)),
  );
  const [principal, ...resto] = destinos.filter(
    (destino) => destino !== "RECHAZADO",
  );

  if (!principal && !cierreBloqueado) return null;

  return (
    <div className="flex flex-col gap-3">
      {principal ? (
        <div className="flex flex-col gap-1">
          <p className={CLASES_DE_ETIQUETA}>Siguiente paso</p>
          <BotonDeTransicion
            reporteId={reporteId}
            destino={principal}
            variante="primaria"
          />
        </div>
      ) : null}

      {cierreBloqueado ? (
        <p className="rounded-md bg-caliza-superficie px-3.5 py-2.5 text-[14px] text-caliza-tinta">
          {AVISO_DE_CIERRE_BLOQUEADO}
        </p>
      ) : null}

      {resto.map((destino) => (
        <BotonDeTransicion
          key={destino}
          reporteId={reporteId}
          destino={destino}
          variante="secundaria"
        />
      ))}

      {programarObra ? (
        <Desplegable etiqueta="Programar obra…">{programarObra}</Desplegable>
      ) : null}

      <Desplegable etiqueta="Asignar área…">
        <form action={asignarAreaAction} className="flex flex-col gap-3">
          <input type="hidden" name="id" value={reporteId} />
          <CampoDeLista
            id={`area-${reporteId}`}
            name="areaResponsable"
            etiqueta="Área responsable"
            marcador="Seleccione un área"
            opciones={opcionesEtiquetadas(AREAS_RESPONSABLES, ETIQUETA_DE_AREA)}
          />
          <Boton type="submit" variante="secundaria">
            Asignar área
          </Boton>
        </form>
      </Desplegable>

      {destinos.includes("RECHAZADO") ? (
        <RechazoDeReporte reporteId={reporteId} />
      ) : null}
    </div>
  );
}

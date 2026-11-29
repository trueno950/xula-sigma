import type { ReactNode } from "react";
import {
  ETIQUETA_DE_TIPO_DE_INTERVENCION,
  hayObrasAbiertas,
  ListaDeObrasDelReporte,
  type ObraDeReporte,
  obraConfirmada,
  ProgramarObra,
  ProgramarObraConfirmacion,
  TIPOS_DE_INTERVENCION,
} from "@/modules/intervenciones";
import {
  AccionesDeReporte,
  esTerminal,
  PanelDeAcciones,
  type ReporteDeDetalle,
} from "@/modules/reportes";
import { AvisoDePermiso, opcionesEtiquetadas } from "@/shared/ui";

/**
 * La columna de acciones del detalle del reporte, separada de `page.tsx` por
 * la metrica de lineas: aca se juntan `reportes` e `intervenciones`, que no se
 * importan entre si.
 */
const OPCIONES_DE_OBRA = opcionesEtiquetadas(
  TIPOS_DE_INTERVENCION,
  ETIQUETA_DE_TIPO_DE_INTERVENCION,
);

/**
 * El panel para quien administra un reporte abierto, el aviso de permiso para
 * quien no, y nada para un reporte terminal -no hay transiciones que ofrecer,
 * y la ficha ya lo dice-.
 *
 * Con obras abiertas el panel no ofrece cerrar (S5 de
 * `reportes-y-obras-coherentes`), y «Programar obra…» no repite la lista: ya
 * esta arriba, en `accionesDe`.
 */
const panelDe = (
  reporte: ReporteDeDetalle,
  puedeAdministrar: boolean,
  obras: readonly ObraDeReporte[],
): ReactNode => {
  if (!puedeAdministrar) {
    return (
      <AvisoDePermiso
        capacidad="cambiar el estado y asignar el área de un reporte"
        requisito="el rol de administrador municipal"
      />
    );
  }

  if (esTerminal(reporte.estado)) return undefined;

  return (
    <PanelDeAcciones>
      <AccionesDeReporte
        reporteId={reporte.id}
        estadoActual={reporte.estado}
        cierreBloqueado={hayObrasAbiertas(obras)}
        programarObra={
          <ProgramarObra
            reporteId={reporte.id}
            tipos={OPCIONES_DE_OBRA}
            embebido
          />
        }
      />
    </PanelDeAcciones>
  );
};

/**
 * El aviso de exito de S16: el `?obra=` de la URL solo se pinta si esa obra
 * esta entre las que se leyeron bajo RLS para este reporte. Un id inventado,
 * de otro municipio o de otro reporte no produce enlace, sin error ni 404.
 */
export const confirmacionDe = (
  pedida: string | undefined,
  obras: readonly ObraDeReporte[],
): ReactNode => {
  const obra = obraConfirmada(pedida, obras);
  return obra ? <ProgramarObraConfirmacion obra={obra} /> : null;
};

/**
 * Lo que va en la columna de acciones: las obras del reporte con su estado
 * -para cualquier rol y tambien con el reporte cerrado (S5)- y debajo el
 * panel que corresponda.
 */
export const accionesDe = (
  reporte: ReporteDeDetalle,
  puedeAdministrar: boolean,
  obras: readonly ObraDeReporte[],
): ReactNode => (
  <>
    <ListaDeObrasDelReporte obras={obras} />
    {panelDe(reporte, puedeAdministrar, obras)}
  </>
);

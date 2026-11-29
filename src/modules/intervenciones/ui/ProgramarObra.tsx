import {
  BarraDeAcciones,
  Boton,
  CampoDeLista,
  CLASES_DE_ETIQUETA,
  CLASES_DE_FORMULARIO,
  GrupoDeCampos,
  type OpcionDeLista,
} from "@/shared/ui";
import { programarObraAction } from "./actions/programarObraAction";
import { AvisoDePrivacidad } from "./avisoDePrivacidad";

type Props = {
  reporteId: string;
  tipos: readonly OpcionDeLista[];
  /**
   * Dentro de un contenedor que ya titula la accion -el desplegable del panel
   * de acciones del reporte (S14 de `reportes-ux`)-: sin tarjeta propia y sin
   * repetir el titulo, porque `CLASES_DE_TARJETA` prohibe anidarlas.
   */
  embebido?: boolean;
};

function CamposDeLaObra({
  reporteId,
  tipos,
}: {
  reporteId: string;
  tipos: readonly OpcionDeLista[];
}) {
  return (
    <>
      <p className={CLASES_DE_ETIQUETA}>
        La fecha de la obra será hoy y el lugar se copia del reporte.
      </p>
      <CampoDeLista
        id={`tipo-obra-${reporteId}`}
        name="tipo"
        etiqueta="Tipo de obra"
        marcador="Seleccione un tipo"
        opciones={tipos}
      />
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={`descripcion-obra-${reporteId}`}
          className={CLASES_DE_ETIQUETA}
        >
          Descripción del trabajo
        </label>
        <textarea
          id={`descripcion-obra-${reporteId}`}
          name="descripcion"
          required
          minLength={10}
          maxLength={1000}
          rows={3}
          className="w-full rounded-md border border-caliza-borde bg-caliza-lienzo px-3 py-2 text-[15px] text-caliza-tinta"
        />
        <AvisoDePrivacidad />
      </div>
    </>
  );
}

/**
 * «Programar obra» del detalle del reporte (S2): formulario nativo sin
 * `"use client"`, con su fila en la tabla de excepciones de `AGENTS.md`. No
 * pide ubicacion -se copia del reporte- ni fecha: la obra queda planificada
 * con la fecha civil de hoy y se corrige desde su detalle.
 *
 * Lo que si dice, desde S17 (P2), es justamente eso: que la fecha sera hoy y
 * que el lugar viene del reporte, antes de escribir y no despues de guardar.
 *
 * Las obras que el reporte ya tiene no se listan aca: las muestra arriba del
 * panel `ListaDeObrasDelReporte` (S5 de `reportes-y-obras-coherentes`), y el
 * formulario sigue disponible para una segunda obra (S16 de `intervenciones-ux`).
 */
export function ProgramarObra({ reporteId, tipos, embebido = false }: Props) {
  return (
    <form
      action={programarObraAction}
      className={embebido ? "flex flex-col gap-4" : CLASES_DE_FORMULARIO}
    >
      <input type="hidden" name="reporteId" value={reporteId} />

      {embebido ? (
        <CamposDeLaObra reporteId={reporteId} tipos={tipos} />
      ) : (
        <GrupoDeCampos titulo="Obra a programar">
          <CamposDeLaObra reporteId={reporteId} tipos={tipos} />
        </GrupoDeCampos>
      )}

      <BarraDeAcciones>
        <Boton type="submit" variante={embebido ? "secundaria" : "primaria"}>
          Programar obra
        </Boton>
      </BarraDeAcciones>
    </form>
  );
}

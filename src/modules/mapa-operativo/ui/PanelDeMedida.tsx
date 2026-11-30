import type { Medida } from "./medicionLeaflet";

/**
 * Lo que va midiendo la herramienta de medir (S7), arriba al centro del mapa:
 * abajo queda fuera de la vista cuando el mapa es mas alto que la ventana.
 * `aria-live` para que el lector de pantalla diga cada medida nueva.
 */
export function PanelDeMedida({ medida }: { medida: Medida | null }) {
  return (
    <output
      aria-live="polite"
      data-no-imprimir
      className="pointer-events-auto absolute top-3 left-1/2 z-[1000] -translate-x-1/2 rounded-md border border-caliza-borde bg-caliza-lienzo px-4 py-2 text-[14px] text-caliza-tinta shadow-reposo"
    >
      {medida === null ? (
        "Haga clic en el mapa para marcar puntos."
      ) : (
        <>
          <span className="font-semibold">Distancia:</span>{" "}
          <span className="font-mono tabular-nums">{medida.distancia}</span>
          {medida.area === null ? null : (
            <>
              {" · "}
              <span className="font-semibold">Área:</span>{" "}
              <span className="font-mono tabular-nums">{medida.area}</span>
            </>
          )}
        </>
      )}
    </output>
  );
}

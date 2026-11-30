"use client";

import { ArrowClockwise, WifiHigh, WifiSlash } from "@phosphor-icons/react/ssr";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ANILLO_DE_FOCO, clasesDeBoton } from "./estilos";

const UMBRAL_DE_LATIDO_MS = 45_000;

function etiquetaDeEstado(conectado: boolean): string {
  return conectado ? "Actualización en vivo" : "Actualización desconectada";
}

export function EstadoEnVivo({
  variante = "tarjeta",
}: {
  /**
   * `tarjeta` es la de siempre -borde, fondo y sombra- y es el default para
   * que ninguna otra pantalla cambie de aspecto. `compacta` es una pastilla
   * con un boton chico de icono: la usa `/mapa-operativo` en la cabecera,
   * junto al titulo, donde una tarjeta o un boton de 44px competirian con el
   * mapa.
   */
  variante?: "tarjeta" | "compacta";
} = {}) {
  const router = useRouter();
  const [conectado, setConectado] = useState(false);

  useEventosEnVivo(router.refresh, setConectado);

  const Icono = conectado ? WifiHigh : WifiSlash;
  const estado = (
    <>
      <Icono
        size={compacta(variante) ? 18 : 20}
        aria-hidden="true"
        className={conectado ? "text-senial-exito" : "text-caliza-apagada"}
      />
      {etiquetaDeEstado(conectado)}
    </>
  );

  if (compacta(variante)) {
    return (
      <div
        aria-live="polite"
        className="inline-flex h-10 items-center gap-2 rounded-pill border border-caliza-borde bg-caliza-lienzo pr-1 pl-3 text-[14px] text-caliza-tinta"
      >
        {estado}
        <button
          type="button"
          aria-label="Actualizar ahora"
          title="Actualizar ahora"
          onClick={() => router.refresh()}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-pill text-caliza-apagada transition-[color,background-color] duration-150 ease-salida hover:bg-caliza-relleno hover:text-caliza-tinta ${ANILLO_DE_FOCO}`}
        >
          <ArrowClockwise size={18} aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div
      aria-live="polite"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-caliza-divisor bg-caliza-lienzo p-3 shadow-reposo"
    >
      <span className="flex items-center gap-2 pl-2 text-[15px] text-caliza-tinta">
        {estado}
      </span>
      <button
        type="button"
        onClick={() => router.refresh()}
        className={clasesDeBoton("secundaria")}
      >
        Actualizar ahora
      </button>
    </div>
  );
}

const compacta = (variante: "tarjeta" | "compacta") => variante === "compacta";

function useEventosEnVivo(
  refrescar: () => void,
  establecerConectado: (conectado: boolean) => void,
) {
  useEffect(() => {
    const eventos = new EventSource("/eventos");
    let limite = programarDesconexion(establecerConectado);

    const confirmarLatido = () => {
      establecerConectado(true);
      clearTimeout(limite);
      limite = programarDesconexion(establecerConectado);
    };

    eventos.onopen = confirmarLatido;
    eventos.onerror = () => establecerConectado(false);
    eventos.addEventListener("heartbeat", confirmarLatido);
    eventos.addEventListener("actualizacion", refrescar);
    eventos.addEventListener("resync", refrescar);

    return () => {
      clearTimeout(limite);
      eventos.close();
    };
  }, [establecerConectado, refrescar]);
}

function programarDesconexion(
  establecerConectado: (conectado: boolean) => void,
) {
  return window.setTimeout(
    () => establecerConectado(false),
    UMBRAL_DE_LATIDO_MS,
  );
}

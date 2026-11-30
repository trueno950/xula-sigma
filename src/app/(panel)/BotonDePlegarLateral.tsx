"use client";

import { SidebarSimple } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { ANILLO_DE_FOCO } from "@/shared/ui/estilos";
import { COOKIE_DEL_LATERAL, VALOR_PLEGADO } from "./lateralPlegado.valores";

const UN_ANIO_EN_SEGUNDOS = 60 * 60 * 24 * 365;

/**
 * Pliega el lateral a una franja de iconos. Escribe el atributo del `<aside>`
 * directo en el DOM -el CSS del layout hace el resto- y deja la cookie para
 * que la proxima pantalla ya llegue plegada desde el servidor. Sin
 * JavaScript el boton no hace nada y el lateral queda abierto, que es como
 * estaba antes de existir el boton.
 */
export function BotonDePlegarLateral({
  plegadoInicial,
}: {
  plegadoInicial: boolean;
}) {
  const [plegado, setPlegado] = useState(plegadoInicial);
  const texto = plegado ? "Expandir menú" : "Contraer menú";

  const alternar = (boton: HTMLButtonElement) => {
    const siguiente = !plegado;
    const lateral = boton.closest("aside");
    if (lateral) lateral.dataset.lateral = siguiente ? "plegado" : "abierto";
    // biome-ignore lint/suspicious/noDocumentCookie: la Cookie Store API no esta en Safari antes de 18.4, y las operadoras usan equipos viejos.
    document.cookie = siguiente
      ? `${COOKIE_DEL_LATERAL}=${VALOR_PLEGADO}; path=/; max-age=${UN_ANIO_EN_SEGUNDOS}; samesite=lax`
      : `${COOKIE_DEL_LATERAL}=; path=/; max-age=0; samesite=lax`;
    setPlegado(siguiente);
  };

  return (
    <button
      type="button"
      aria-expanded={!plegado}
      title={texto}
      onClick={(evento) => alternar(evento.currentTarget)}
      className={`flex h-11 w-full items-center gap-3 rounded-md px-3 text-[15px] font-semibold text-caliza-apagada transition-[color,background-color] duration-150 ease-salida hover:bg-caliza-superficie hover:text-caliza-tinta group-data-[lateral=plegado]/lateral:justify-center group-data-[lateral=plegado]/lateral:px-0 ${ANILLO_DE_FOCO}`}
    >
      <SidebarSimple size={20} aria-hidden="true" />
      <span className="group-data-[lateral=plegado]/lateral:sr-only">
        {texto}
      </span>
    </button>
  );
}

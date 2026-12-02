"use client";

import { type ReactNode, useEffect, useRef } from "react";

/**
 * La leyenda sale del servidor **abierta** -sin JavaScript se lee entera- y
 * el cliente la pliega al montar, en cualquier ancho: abierta tapaba casi la
 * mitad del mapa en escritorio, y los pines ya dicen tipo y estado con su
 * icono y su aro. Se abre con un clic cuando hace falta.
 */
export function PliegueDeLeyenda({ children }: { children: ReactNode }) {
  const pliegueRef = useRef<HTMLDetailsElement | null>(null);

  useEffect(() => {
    if (pliegueRef.current) pliegueRef.current.open = false;
  }, []);

  return (
    <details
      ref={pliegueRef}
      open
      className="overflow-clip rounded-lg border border-caliza-divisor bg-caliza-lienzo shadow-flotante"
    >
      {children}
    </details>
  );
}

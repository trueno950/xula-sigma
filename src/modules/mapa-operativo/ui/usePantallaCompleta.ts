"use client";

import { type RefObject, useEffect, useState } from "react";

/**
 * La pantalla completa del navegador (S1 de `herramientas-del-mapa`) sobre
 * la `<figure>` del mapa, que es la caja con cabecera, leyenda y herramientas.
 * El estado lo dice `fullscreenchange`: la tecla Escape tambien sale y el
 * boton tiene que enterarse.
 */
export function usePantallaCompleta(ref: RefObject<HTMLElement | null>) {
  const [activa, setActiva] = useState(false);

  useEffect(() => {
    const alCambiar = () =>
      setActiva(
        document.fullscreenElement !== null &&
          document.fullscreenElement === ref.current?.closest("figure"),
      );
    document.addEventListener("fullscreenchange", alCambiar);
    return () => document.removeEventListener("fullscreenchange", alCambiar);
  }, [ref]);

  const alternar = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    void ref.current?.closest("figure")?.requestFullscreen();
  };

  return { activa, alternar };
}

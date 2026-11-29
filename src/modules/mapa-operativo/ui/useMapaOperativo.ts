"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import type { CajaDeMapa, MarcadorDeMapa } from "../domain";
import { firmaDeCaja, firmaDeVista } from "./firmaDeVista";
import {
  type ControlDelMapa,
  mensajeDeFalloDeTiles,
  prepararMapaOperativo,
} from "./mapaLeaflet";

type Args = {
  marcadores: readonly MarcadorDeMapa[];
  caja: CajaDeMapa | null;
  /** La calle elegida en el panel; `null` si no hay ninguna. */
  elegida: string | null;
  onSeleccion: (clave: string | null) => void;
};

type Resultado = {
  mapaRef: RefObject<HTMLDivElement | null>;
  mapaFallido: boolean;
  aviso: string | null;
  /** S3: vuelve a la caja del territorio; no hace nada si el mapa no cargo. */
  verTodo: () => void;
};

const sinMovimiento = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

export function useMapaOperativo({
  marcadores,
  caja,
  elegida,
  onSeleccion,
}: Args): Resultado {
  const mapaRef = useRef<HTMLDivElement | null>(null);
  const controlRef = useRef<ControlDelMapa | null>(null);
  const elegidaRef = useRef<string | null>(elegida);
  // La clave que acaba de elegirse desde el propio pin: esa no acerca (S2).
  const desdeElPinRef = useRef<string | null>(null);
  const avisarRef = useRef(onSeleccion);
  const datosRef = useRef({ marcadores, caja });
  const [mapaFallido, setMapaFallido] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const vista = firmaDeCaja(caja);
  const dibujo = firmaDeVista({ marcadores, caja });

  // Lo que el mapa dibuja se lee por referencia y no por el cierre del
  // efecto: los efectos se disparan con las huellas, y las huellas no cambian
  // cuando el servidor entrega el mismo dibujo en objetos nuevos.
  useEffect(() => {
    datosRef.current = { marcadores, caja };
  }, [marcadores, caja]);

  // Las referencias se actualizan antes de crear el mapa, y el efecto de la
  // seleccion va declarado antes que el de creacion: en el primer render el
  // mapa todavia no existe y quien aplica la seleccion es la creacion, con el
  // valor que ya quedo en la referencia.
  useEffect(() => {
    avisarRef.current = onSeleccion;
  }, [onSeleccion]);

  useEffect(() => {
    elegidaRef.current = elegida;
    const acercar = elegida !== desdeElPinRef.current;
    desdeElPinRef.current = null;
    controlRef.current?.elegir(elegida, { acercar });
  }, [elegida]);

  // S1: un dibujo nuevo con la misma vista solo cambia los pines.
  // biome-ignore lint/correctness/useExhaustiveDependencies: la huella es la dependencia a proposito; los datos se leen de `datosRef` (ver `firmaDeVista`).
  useEffect(() => {
    controlRef.current?.dibujar(datosRef.current.marcadores);
  }, [dibujo]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: la huella de la caja es la dependencia a proposito (ver `firmaDeCaja`).
  useEffect(() => {
    let cancelado = false;
    let control: ControlDelMapa | null = null;
    if (!mapaRef.current) return;

    (async () => {
      try {
        const leaflet = await import("leaflet");
        if (cancelado || !mapaRef.current) return;
        control = prepararMapaOperativo({
          leaflet,
          elemento: mapaRef.current,
          caja: datosRef.current.caja,
          animar: !sinMovimiento(),
          onTileError: () => setAviso(mensajeDeFalloDeTiles()),
          onSeleccion: (clave) => {
            // Volver a tocar el pin elegido no cambia `elegida` ni dispara el
            // efecto: marcarlo dejaria la marca puesta para la proxima vez.
            if (clave !== elegidaRef.current) desdeElPinRef.current = clave;
            avisarRef.current(clave);
          },
        });
        control.dibujar(datosRef.current.marcadores);
        control.elegir(elegidaRef.current, { acercar: false });
        controlRef.current = control;
      } catch {
        setMapaFallido(true);
        setAviso("No se pudo cargar el mapa. Use la lista de abajo.");
      }
    })();

    return () => {
      cancelado = true;
      control?.mapa.remove();
      controlRef.current = null;
    };
  }, [vista]);

  return {
    mapaRef,
    mapaFallido,
    aviso,
    verTodo: () => controlRef.current?.verTodo(),
  };
}

"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import type { CajaDeMapa, MarcadorDeMapa } from "../domain";
import { firmaDeCaja, firmaDeVista } from "./firmaDeVista";
import type { FondoDeMapa } from "./fondosDelMapa";
import {
  type CapasDelMapa,
  type ControlDelMapa,
  mensajeDeFalloDeTiles,
  prepararMapaOperativo,
} from "./mapaLeaflet";
import type { Medida } from "./medicionLeaflet";

type Args = {
  marcadores: readonly MarcadorDeMapa[];
  caja: CajaDeMapa | null;
  fondo: FondoDeMapa;
  capas: CapasDelMapa;
  midiendo: boolean;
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
  ubicar: () => void;
  medida: Medida | null;
};

const sinMovimiento = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

export function useMapaOperativo({
  marcadores,
  caja,
  fondo,
  capas,
  midiendo,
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
  const fondoRef = useRef(fondo);
  const capasRef = useRef(capas);
  const [medida, setMedida] = useState<Medida | null>(null);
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

  useEffect(() => {
    fondoRef.current = fondo;
    controlRef.current?.cambiarFondo(fondo);
  }, [fondo]);

  useEffect(() => {
    capasRef.current = capas;
    controlRef.current?.capas(capas);
  }, [capas]);

  useEffect(() => {
    controlRef.current?.medir(midiendo);
  }, [midiendo]);

  // S1: un dibujo nuevo con la misma vista solo cambia los pines.
  // biome-ignore lint/correctness/useExhaustiveDependencies: la huella es la dependencia a proposito; los datos se leen de `datosRef` (ver `firmaDeVista`).
  useEffect(() => {
    controlRef.current?.dibujar(datosRef.current.marcadores);
  }, [dibujo]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: la huella de la caja es la dependencia a proposito (ver `firmaDeCaja`).
  useEffect(() => {
    let cancelado = false;
    let control: ControlDelMapa | null = null;
    // Leaflet mide su caja una sola vez: si el listado o el lateral se
    // pliegan, el mapa cambia de ancho y sin esto quedaria una franja gris.
    const medida = new ResizeObserver(() => control?.mapa.invalidateSize());
    if (!mapaRef.current) return;
    medida.observe(mapaRef.current);

    (async () => {
      try {
        const leaflet = await import("leaflet");
        if (cancelado || !mapaRef.current) return;
        control = prepararMapaOperativo({
          leaflet,
          elemento: mapaRef.current,
          caja: datosRef.current.caja,
          fondo: fondoRef.current,
          animar: !sinMovimiento(),
          onTileError: () => setAviso(mensajeDeFalloDeTiles()),
          onUbicacionFallida: setAviso,
          onMedida: setMedida,
          onSeleccion: (clave) => {
            // Volver a tocar el pin elegido no cambia `elegida` ni dispara el
            // efecto: marcarlo dejaria la marca puesta para la proxima vez.
            if (clave !== elegidaRef.current) desdeElPinRef.current = clave;
            avisarRef.current(clave);
          },
        });
        control.dibujar(datosRef.current.marcadores);
        control.capas(capasRef.current);
        control.elegir(elegidaRef.current, { acercar: false });
        controlRef.current = control;
      } catch {
        setMapaFallido(true);
        setAviso("No se pudo cargar el mapa. Use la lista de abajo.");
      }
    })();

    return () => {
      cancelado = true;
      medida.disconnect();
      control?.mapa.remove();
      controlRef.current = null;
    };
  }, [vista]);

  return {
    mapaRef,
    mapaFallido,
    aviso,
    verTodo: () => controlRef.current?.verTodo(),
    ubicar: () => {
      setAviso(null);
      controlRef.current?.ubicar();
    },
    medida,
  };
}

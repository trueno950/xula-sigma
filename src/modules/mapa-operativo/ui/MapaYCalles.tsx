"use client";

import { CaretDoubleLeft, CaretDoubleRight } from "@phosphor-icons/react/ssr";
import { type ReactNode, useState } from "react";
import { type Pestana, Pestanas } from "@/shared/ui";
import { clasesDeBoton } from "@/shared/ui/estilos";
import type { CajaDeMapa, MarcadorDeMapa, PanelDeCalles } from "../domain";
import type { FondoDeMapa } from "./fondosDelMapa";
import { ListaDeMarcadores } from "./ListaDeMarcadores";
import { MapaVisual } from "./MapaVisual";
import { callesConHechos } from "./resumenDelMapa";
import { SelectorDeFondo } from "./SelectorDeFondo";

const ID_DEL_LISTADO = "listado-del-mapa";

type Props = {
  marcadores: readonly MarcadorDeMapa[];
  caja: CajaDeMapa | null;
  panel: PanelDeCalles;
  /** Las dos pestanas, con su cuenta y su direccion ya armadas en el servidor. */
  pestanas: readonly Pestana[];
  /** La leyenda, ya renderizada: es HTML del servidor y no depende del clic. */
  leyenda: ReactNode;
  /** El contenido de la pestana «Sin ubicar», tambien del servidor. */
  sinUbicar: ReactNode;
};

/**
 * El mapa y su panel, lado a lado desde 1024px y apilados -mapa primero- por
 * debajo (S2). Es el unico componente cliente de la pantalla: la fila y el
 * pin se eligen entre si (S5), y eso es estado de la vista, no del servidor.
 *
 * Las dos pestanas se pintan siempre y la inactiva queda `hidden`: sin
 * JavaScript las dos listas siguen en el HTML y se cambia de una a otra por su
 * enlace, que es lo que fija S4.
 *
 * Ocultar el listado solo existe desde 1024px, donde va al lado: le deja al
 * mapa todo el ancho. Por debajo va apilado y no le quita nada al mapa.
 */
export function MapaYCalles({
  marcadores,
  caja,
  panel,
  pestanas,
  leyenda,
  sinUbicar,
}: Props) {
  const [elegida, setElegida] = useState<string | null>(null);
  const [fondo, setFondo] = useState<FondoDeMapa>("MAPA");
  const [listadoAbierto, setListadoAbierto] = useState(true);
  const IconoDelListado = listadoAbierto ? CaretDoubleRight : CaretDoubleLeft;

  return (
    <div
      // Alto fijo y fila `minmax(0,1fr)`: con una fila `auto` el listado
      // largo estiraba la fila y el mapa con ella a miles de pixeles.
      className={`flex flex-col gap-4 lg:grid lg:h-[max(560px,calc(100dvh-16rem))] lg:grid-rows-[minmax(0,1fr)] lg:items-stretch ${
        listadoAbierto
          ? "lg:grid-cols-[minmax(0,1fr)_380px]"
          : "lg:grid-cols-[minmax(0,1fr)]"
      }`}
    >
      <figure
        aria-label="Mapa de hechos por calle"
        data-imprimible
        className="relative flex [&:fullscreen]:rounded-none [&:fullscreen]:border-0 min-h-[60dvh] flex-col overflow-hidden rounded-lg border border-caliza-divisor bg-caliza-lienzo shadow-reposo lg:min-h-[max(560px,calc(100dvh-16rem))]"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-caliza-divisor px-4 py-2.5">
          <span className="text-[13px] font-medium text-caliza-apagada">
            Ubicación aproximada de la calle
          </span>
          <div className="ml-auto flex flex-wrap items-center gap-3">
            <span className="font-mono text-[14px] tabular-nums text-caliza-apagada">
              {callesConHechos(marcadores.length)}
            </span>
            <span data-no-imprimir className="contents">
              <SelectorDeFondo fondo={fondo} onCambio={setFondo} />
            </span>
            <button
              type="button"
              aria-expanded={listadoAbierto}
              aria-controls={ID_DEL_LISTADO}
              data-no-imprimir
              onClick={() => setListadoAbierto((abierto) => !abierto)}
              className={`${clasesDeBoton("fantasma")} hidden h-9 px-3 text-[13px] lg:inline-flex`}
            >
              <IconoDelListado size={16} aria-hidden="true" />
              {listadoAbierto ? "Ocultar listado" : "Mostrar listado"}
            </button>
          </div>
        </div>
        <div className="relative isolate flex min-h-0 flex-1 flex-col">
          <MapaVisual
            marcadores={marcadores}
            caja={caja}
            fondo={fondo}
            elegida={elegida}
            onSeleccion={setElegida}
          />
          {leyenda}
        </div>
      </figure>
      <section
        id={ID_DEL_LISTADO}
        aria-label="Calles del mapa"
        className={`${listadoAbierto ? "" : "lg:hidden"} flex min-h-0 flex-col overflow-clip rounded-lg border border-caliza-divisor bg-caliza-lienzo shadow-reposo`}
      >
        <Pestanas pestanas={pestanas} etiqueta="Vistas del panel de calles" />
        <div
          data-panel="en-el-mapa"
          hidden={panel !== "en-el-mapa"}
          className="min-h-0 flex-1 overflow-y-auto"
        >
          <ListaDeMarcadores
            marcadores={marcadores}
            elegida={elegida}
            onSeleccion={setElegida}
          />
        </div>
        <div
          data-panel="sin-ubicar"
          hidden={panel !== "sin-ubicar"}
          className="min-h-0 flex-1 overflow-y-auto"
        >
          {sinUbicar}
        </div>
      </section>
    </div>
  );
}

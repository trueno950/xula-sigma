import {
  Boton,
  CampoDeLista,
  CLASES_DE_ETIQUETA,
  clasesDeCampo,
} from "@/shared/ui";
import type {
  ChoferGuardado,
  FiltrosDeViajes as Filtros,
  VehiculoGuardado,
} from "../application";

type Props = {
  filtros: Filtros;
  vehiculos: readonly VehiculoGuardado[];
  choferes: readonly ChoferGuardado[];
};

const ESTADOS = [
  { valor: "abiertos", etiqueta: "En camino" },
  { valor: "cerrados", etiqueta: "Con regreso" },
] as const;

/**
 * Un `<form method="get">`: los filtros viajan en la URL y anda sin
 * JavaScript. Las fechas son `type="date"` del navegador, ninguna
 * obligatoria, mismo criterio que `FiltrosDeConstancias`.
 */
export function FiltrosDeViajes({ filtros, vehiculos, choferes }: Props) {
  return (
    <form
      method="get"
      action="/flotilla"
      aria-label="Filtrar viajes"
      className="grid grid-cols-1 items-end gap-3 rounded-lg border border-caliza-divisor bg-caliza-lienzo p-4 shadow-reposo sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))_auto]"
    >
      <CampoDeLista
        id="filtro-vehiculo"
        name="vehiculoId"
        etiqueta="Unidad"
        marcador="Todas"
        opcional
        defaultValue={filtros.vehiculoId ?? ""}
        opciones={vehiculos.map((v) => ({
          valor: v.id,
          etiqueta: v.numeroEconomico,
        }))}
      />
      <CampoDeLista
        id="filtro-chofer"
        name="choferId"
        etiqueta="Chofer"
        marcador="Todos"
        opcional
        defaultValue={filtros.choferId ?? ""}
        opciones={choferes.map((c) => ({ valor: c.id, etiqueta: c.nombre }))}
      />
      <CampoDeLista
        id="filtro-estado"
        name="estado"
        etiqueta="Estado"
        marcador="Todos"
        opcional
        defaultValue={filtros.estado ?? ""}
        opciones={ESTADOS}
      />
      <CampoDeFecha
        id="filtro-desde"
        name="desde"
        etiqueta="Salió desde"
        valor={filtros.desde}
      />
      <CampoDeFecha
        id="filtro-hasta"
        name="hasta"
        etiqueta="Salió hasta"
        valor={filtros.hasta}
      />
      <div className="[&>button]:w-full">
        <Boton type="submit" variante="secundaria">
          Filtrar
        </Boton>
      </div>
    </form>
  );
}

function CampoDeFecha({
  id,
  name,
  etiqueta,
  valor,
}: {
  id: string;
  name: string;
  etiqueta: string;
  valor: string | undefined;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className={CLASES_DE_ETIQUETA}>
        {etiqueta}
      </label>
      <input
        id={id}
        name={name}
        type="date"
        defaultValue={valor}
        className={clasesDeCampo()}
      />
    </div>
  );
}

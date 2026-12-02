import { MagnifyingGlass } from "@phosphor-icons/react/ssr";
import {
  Boton,
  CampoDeLista,
  CLASES_DE_ETIQUETA,
  clasesDeCampo,
  opcionesEtiquetadas,
} from "@/shared/ui";
import type { FiltrosDeListado } from "../application/puertos";
import {
  ESTADOS_DE_CONSTANCIA,
  ETIQUETA_CORTA_DE_TIPO_DE_DOCUMENTO,
  ETIQUETA_DE_ESTADO_DE_CONSTANCIA,
  TIPOS_DE_DOCUMENTO,
} from "../domain";

type Props = FiltrosDeListado & { q?: string | undefined };

/**
 * Un solo `<form method="get">` para busqueda y filtro, no dos separados
 * -mismo motivo que `reportes/ui/FiltrosDeReportes.tsx` (`design.md`,
 * "Buscador"): con dos, cambiar el estado mandaria un GET sin `q` y la
 * busqueda escrita se perderia sin que nada lo avise.
 *
 * La ayuda de S2 dice por que el campo -folio o nombre del titular, sin
 * acentos-, y no un `placeholder`: al escribir, el placeholder desaparece y
 * con el la unica pista de que la busqueda alcanza a las dos cosas.
 *
 * Los chips de lo puesto no viven aca sino en `ResumenDeConstancias`, junto
 * al conteo: es la misma fila la que dice cuantas hay y por que (S2).
 *
 * Las fechas son `type="date"` y no un selector propio: el navegador ya da
 * el calendario y sin JavaScript se escribe a mano. Ninguno es obligatorio,
 * asi que nada lleva `required`.
 */
export function FiltrosDeConstancias({ q, estado, tipo, desde, hasta }: Props) {
  return (
    <form
      method="get"
      action="/constancias"
      aria-label="Buscar constancias emitidas"
      className="flex flex-col gap-3 rounded-lg border border-caliza-divisor bg-caliza-lienzo p-4 shadow-reposo"
    >
      <div className="flex min-w-0 max-w-xl flex-col gap-1">
        <label htmlFor="q" className={CLASES_DE_ETIQUETA}>
          Buscar constancia
        </label>
        <div className="relative">
          <MagnifyingGlass
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-caliza-apagada"
          />
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            aria-describedby="q-ayuda"
            className={`${clasesDeCampo()} pl-9`}
          />
        </div>
        <p id="q-ayuda" className={CLASES_DE_ETIQUETA}>
          Por folio (VEC-2026-000018) o por el nombre del titular. No distingue
          acentos ni mayúsculas.
        </p>
      </div>
      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
        <CampoDeLista
          id="filtro-estado"
          name="estado"
          etiqueta="Estado"
          marcador="Todos"
          opcional
          defaultValue={estado ?? ""}
          opciones={opcionesEtiquetadas(
            ESTADOS_DE_CONSTANCIA,
            ETIQUETA_DE_ESTADO_DE_CONSTANCIA,
          )}
        />
        <CampoDeLista
          id="filtro-tipo"
          name="tipo"
          etiqueta="Tipo"
          marcador="Todos"
          opcional
          defaultValue={tipo ?? ""}
          opciones={opcionesEtiquetadas(
            TIPOS_DE_DOCUMENTO,
            ETIQUETA_CORTA_DE_TIPO_DE_DOCUMENTO,
          )}
        />
        <CampoDeFecha
          id="filtro-desde"
          name="desde"
          etiqueta="Emitida desde"
          valor={desde}
        />
        <CampoDeFecha
          id="filtro-hasta"
          name="hasta"
          etiqueta="Emitida hasta"
          valor={hasta}
        />
        <div className="[&>button]:w-full">
          <Boton type="submit" variante="secundaria">
            Buscar
          </Boton>
        </div>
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

import Link from "next/link";
import type { ReactNode } from "react";
import {
  fechaCivilCorta,
  fechaCivilEnMerida,
  fechaYHoraEnMerida,
  hoyEnMerida,
} from "@/shared/lib/fecha";
import {
  type BorradorDeDetalle,
  type Fragmento,
  redactarConstancia,
} from "../application/redaccionDeConstancia";
import type { TipoDeDocumento } from "../domain";

/**
 * Lo que la hoja muestra, con la forma del snapshot guardado
 * (`datos.titular`, `datos.direccion`, `datos.firmante`, `datos.detalle`)
 * mas lo que solo existe despues de emitir: `folio` y `emitidaEn`. Asi la
 * vista previa de la emision y la hoja del detalle se arman con los mismos
 * campos y no pueden divergir en la redaccion.
 */
export type DatosDeLaHojaDeConstancia = {
  tipo: TipoDeDocumento;
  /** `ayuntamientos.nombre` tal cual; la redaccion arma el membrete. */
  municipio: string;
  /** `href` solo en el detalle: alli el titular enlaza a su ficha (S8). */
  titular: { nombreCompleto: string; href?: string };
  direccion: { texto: string; desdeEn: string };
  firmante: { nombre: string; cargo: string; leyendaDePie?: string };
  /** En la vista previa puede venir a medias: lo que falta se ve como hueco. */
  detalle?: BorradorDeDetalle | undefined;
  /** Ausente en la vista previa: sin emitir todavia no hay numero. */
  folio?: string;
  /** Ausente en la vista previa: la constancia no se ha emitido. */
  emitidaEn?: Date;
};

type Props = {
  datos: DatosDeLaHojaDeConstancia;
  /** El sello del estado (S7 del detalle). La hoja solo le abre el lugar. */
  sello?: ReactNode;
};

const Dato = ({
  etiqueta,
  children,
}: {
  etiqueta: string;
  children: string;
}) => (
  <div className="flex flex-col gap-0.5">
    <dt className="text-[13px] font-medium text-caliza-apagada">{etiqueta}</dt>
    <dd className="font-mono text-[14px] tabular-nums text-caliza-tinta">
      {children}
    </dd>
  </div>
);

function Tramo({
  fragmento,
  hrefDelTitular,
}: {
  fragmento: Fragmento;
  hrefDelTitular: string | undefined;
}) {
  if (fragmento.resalte === "titular" && hrefDelTitular) {
    return (
      <Link
        href={hrefDelTitular}
        className="font-semibold text-caliza-tinta underline underline-offset-2 hover:decoration-2"
      >
        {fragmento.texto}
      </Link>
    );
  }
  if (fragmento.resalte === "pendiente") {
    return (
      <span
        data-pendiente="true"
        className="rounded-sm bg-caliza-superficie px-1 text-caliza-apagada italic"
      >
        {fragmento.texto}
      </span>
    );
  }
  if (fragmento.resalte) {
    return <span className="font-semibold">{fragmento.texto}</span>;
  }
  return <>{fragmento.texto}</>;
}

/**
 * La constancia como hoja de papel, con el orden de la hoja oficial del PDF:
 * membrete y folio, titulo, «A quien corresponda», el texto del tipo,
 * «Atentamente» y el bloque de firma.
 *
 * **Es una sola hoja para dos pantallas** (S5 de `constancias-ux`): la vista
 * previa de la emision, donde todavia no hay folio, y la hoja del detalle,
 * donde lo hay y encima va el sello de vigente o cancelada. El texto sale de
 * `redactarConstancia`, el mismo que imprime el PDF (S6 de
 * `constancias-tipos`).
 *
 * El membrete -nombre del municipio- va sobre lienzo y sin fondo de color: es
 * una de las plazas de la marca que `DESIGN.md` seccion 2 fija.
 */
export function HojaDeConstancia({ datos, sello }: Props) {
  const { titular, direccion, firmante } = datos;
  const redaccion = redactarConstancia({
    tipo: datos.tipo,
    datos: {
      titular,
      direccion,
      firmante,
      ...(datos.detalle ? { detalle: datos.detalle } : {}),
    },
    municipio: datos.municipio,
    expedidaEn: datos.emitidaEn
      ? fechaCivilEnMerida(datos.emitidaEn)
      : hoyEnMerida(),
  });

  return (
    <article className="flex flex-col gap-5 rounded-lg border border-caliza-divisor bg-caliza-lienzo p-5 text-caliza-tinta shadow-reposo sm:p-8">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <p className="text-[15px] leading-tight font-semibold tracking-[0.02em] uppercase">
              {redaccion.institucion}
            </p>
            <p className="text-[13px] text-caliza-apagada">Estado de Yucatán</p>
          </div>
          <div className="flex flex-wrap items-start gap-3">
            {sello}
            {datos.folio ? (
              <p className="rounded-md border border-caliza-tinta px-2.5 py-1 font-mono text-[14px] tabular-nums">
                Folio {datos.folio}
              </p>
            ) : null}
          </div>
        </div>
        <div className="flex flex-col gap-0.5" aria-hidden="true">
          <div className="h-0.5 bg-caliza-tinta" />
          <div className="h-px bg-caliza-tinta" />
        </div>
      </header>

      <h2 className="text-center text-[1.25rem] leading-[1.3] font-semibold tracking-[0.04em] uppercase">
        {redaccion.titulo}
      </h2>

      <div className="flex flex-col gap-3 text-[16px] leading-relaxed">
        <p className="font-semibold">A quien corresponda:</p>
        {redaccion.parrafos.map((parrafo, indice) => (
          // Los parrafos son fijos por tipo: el indice es su identidad.
          // biome-ignore lint/suspicious/noArrayIndexKey: orden fijo
          <p key={indice} className="max-w-[68ch]">
            {parrafo.map((fragmento, posicion) => (
              <Tramo
                // biome-ignore lint/suspicious/noArrayIndexKey: orden fijo
                key={posicion}
                fragmento={fragmento}
                hrefDelTitular={titular.href}
              />
            ))}
          </p>
        ))}
      </div>

      <div className="flex flex-col items-center gap-10 pt-2">
        <p className="text-[15px] font-semibold tracking-[0.3em]">
          ATENTAMENTE
        </p>
        <div className="flex w-[260px] max-w-full flex-col items-center gap-0.5 border-t border-caliza-tinta pt-2 text-center">
          <p className="text-[15px] font-semibold">{firmante.nombre}</p>
          <p className="text-[13px] text-caliza-apagada">{firmante.cargo}</p>
        </div>
      </div>

      {firmante.leyendaDePie ? (
        <p className="text-center text-[13px] text-caliza-apagada italic">
          {firmante.leyendaDePie}
        </p>
      ) : null}

      <dl className="grid grid-cols-1 gap-3 rounded-md bg-caliza-superficie px-4 py-3 sm:grid-cols-2">
        <Dato etiqueta="Reside desde">
          {fechaCivilCorta(direccion.desdeEn)}
        </Dato>
        {datos.emitidaEn ? (
          <Dato etiqueta="Emitida">{fechaYHoraEnMerida(datos.emitidaEn)}</Dato>
        ) : null}
      </dl>
    </article>
  );
}

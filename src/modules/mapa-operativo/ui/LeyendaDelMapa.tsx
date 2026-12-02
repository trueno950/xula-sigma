import { CLASES_DE_ETIQUETA } from "@/shared/ui";
import { IconoDeTipo } from "@/shared/ui/IconoDeTipo";
import type {
  EntradaDeTipo,
  LeyendaDelMapa as Leyenda,
  RecursoDeMapa,
} from "../domain";
import { PliegueDeLeyenda } from "./PliegueDeLeyenda";

/** La capa flotante sobre el mapa: 296px, como la leyenda del tablero. */
/**
 * `z-[1000]` y no el orden natural del documento: los panes de Leaflet llevan
 * `z-index` 400 y los controles 1000, y un posicionado sin `z-index` se pinta
 * debajo de los dos. Medido: sin esta clase la capa estaba en el DOM, el
 * `elementFromPoint` la encontraba y los tiles la tapaban igual. Empata con
 * los controles y gana por orden del documento -va despues del mapa-, y no se
 * cruza con ellos porque viven en esquinas distintas.
 */
const CAPA =
  "pointer-events-auto absolute bottom-3 left-3 z-[1000] w-[296px] max-w-[calc(100%-1.5rem)] max-h-[calc(100%-6rem)] overflow-y-auto rounded-lg";
const RENGLON = "flex items-center gap-1.5 text-[13px] text-caliza-tinta";
const CUENTA = "ml-auto font-mono font-semibold tabular-nums";
const GRUPO = "flex flex-col gap-1";

/**
 * El pin lleva hasta cuatro senales (`htmlDeMarcador.ts`) y dos son numeros:
 * sin esta clave, el orden de la fila y el total de hechos se leen igual, y
 * la burbuja (`htmlDeBurbuja.ts`) se confunde con un pin.
 */
const LECTURA_DEL_PIN = [
  [
    "Número negro, arriba a la derecha",
    "El número de la calle en el listado. Búsquelo ahí para ver sus reportes y obras.",
  ],
  [
    "Número blanco, abajo a la izquierda",
    "Cuántos reportes y obras hay en esa calle. Solo aparece si hay más de uno.",
  ],
  [
    "Aro de colores",
    "Se reparte con los colores de «Por estado»: cuanto más espacio ocupa un color, más hechos van en ese estado.",
  ],
  ["Casco, abajo a la derecha", "En la calle hay reportes y también obras."],
  [
    "Círculo oscuro con número",
    "Junta varias calles cercanas; el número es el total de hechos. Haga clic para acercarse y verlas por separado.",
  ],
] as const;

/**
 * «Bache» es un tipo de reporte y tambien de intervencion: sin un titulo por
 * recurso, la leyenda decia «Bache» dos veces y no habia como saber cual era
 * cual.
 */
const TIPOS_POR_RECURSO: readonly {
  recurso: RecursoDeMapa;
  titulo: string;
  nombre: string;
}[] = [
  { recurso: "REPORTE", titulo: "Reportes", nombre: "Tipos de reportes" },
  {
    recurso: "INTERVENCION",
    titulo: "Intervenciones",
    nombre: "Tipos de intervenciones",
  },
];

function ListaDeTipos({
  titulo,
  nombre,
  entradas,
}: {
  titulo: string;
  nombre: string;
  entradas: readonly EntradaDeTipo[];
}) {
  if (entradas.length === 0) return null;

  return (
    <div className="flex flex-col gap-0.5">
      <p className="text-[12px] font-medium text-caliza-apagada">{titulo}</p>
      <ul aria-label={nombre} className="grid grid-cols-2 gap-x-3">
        {entradas.map((entrada) => (
          <li key={entrada.tipo} className={RENGLON}>
            <IconoDeTipo tipo={entrada.icono} tamano={14} />
            <span>{entrada.etiqueta}</span>
            <span className={CUENTA}>{entrada.conteo}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const conteoDeHechos = (total: number) =>
  `${total} ${total === 1 ? "hecho" : "hechos"}`;

/**
 * S3: la leyenda vive dentro del mapa, como una capa compacta y plegable
 * (`PliegueDeLeyenda` decide cuando abre). Es HTML del servidor -sin JavaScript se lee igual- y
 * sus colores son los que decidio `domain/coloresDeEstado.ts`, no una paleta
 * del cliente: la muestra es el color que tiene el pin.
 *
 * El renglon de atrasados solo aparece cuando hay alguno: es la unica senal
 * de la leyenda que no es un tipo ni un estado, y un cero permanente se lee
 * como una alarma que nunca suena. Lo fija el spec de `mapa-operativo`.
 */
export function LeyendaDelMapa({ leyenda }: { leyenda: Leyenda }) {
  if (leyenda.tipos.length === 0 && leyenda.estados.length === 0) return null;

  return (
    <section aria-label="Leyenda del mapa" className={CAPA}>
      <PliegueDeLeyenda>
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 text-[15px] font-semibold text-caliza-tinta">
          Leyenda
          <span className="ml-auto font-mono text-[14px] tabular-nums text-caliza-apagada">
            {conteoDeHechos(leyenda.total)}
          </span>
        </summary>
        <div className="flex flex-col gap-2 px-4 pb-3">
          {leyenda.tipos.length > 0 ? (
            <div className={GRUPO}>
              <p className={CLASES_DE_ETIQUETA}>Por tipo</p>
              {TIPOS_POR_RECURSO.map((grupo) => (
                <ListaDeTipos
                  key={grupo.recurso}
                  titulo={grupo.titulo}
                  nombre={grupo.nombre}
                  entradas={leyenda.tipos.filter(
                    (entrada) => entrada.recurso === grupo.recurso,
                  )}
                />
              ))}
            </div>
          ) : null}
          {leyenda.estados.length > 0 ? (
            <div className={GRUPO}>
              <p className={CLASES_DE_ETIQUETA}>Por estado</p>
              <ul aria-label="Conteo por estado" className={GRUPO}>
                {leyenda.estados.map((entrada) => (
                  <li key={entrada.estado} className={RENGLON}>
                    <span
                      aria-hidden="true"
                      className="size-2.5 shrink-0 rounded-pill"
                      style={{ background: entrada.color }}
                    />
                    <span>{entrada.etiqueta}</span>
                    <span className={CUENTA}>{entrada.conteo}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {leyenda.atrasados > 0 ? (
            <div className={GRUPO}>
              <p className={CLASES_DE_ETIQUETA}>Atrasados</p>
              <ul aria-label="Conteo de atrasados" className={GRUPO}>
                <li className={RENGLON}>
                  <span
                    aria-hidden="true"
                    className="size-3 shrink-0 rounded-pill ring-2 ring-senial-error"
                  />
                  <span>Atrasados</span>
                  <span className={CUENTA}>{leyenda.atrasados}</span>
                </li>
              </ul>
            </div>
          ) : null}
          {/*
           * Plegado y cerrado: abierto, la leyenda crecia cinco renglones y
           * tapaba los pines del centro del mapa (lo encontro el E2E).
           */}
          <details className={GRUPO}>
            <summary
              className={`${CLASES_DE_ETIQUETA} flex min-h-11 cursor-pointer items-center`}
            >
              Cómo leer un pin
            </summary>
            {/* La senal en tinta y fuerte, su significado apagado debajo: se
                busca por lo que se ve en el pin y se lee lo que quiere decir. */}
            <dl
              aria-label="Cómo leer un pin"
              className="flex flex-col gap-2.5 pb-1 text-[13px] leading-snug"
            >
              {LECTURA_DEL_PIN.map(([senal, significado]) => (
                <div key={senal} className="flex flex-col gap-0.5">
                  <dt className="font-semibold text-caliza-tinta">{senal}</dt>
                  <dd className="text-caliza-apagada">{significado}</dd>
                </div>
              ))}
            </dl>
          </details>
        </div>
      </PliegueDeLeyenda>
    </section>
  );
}

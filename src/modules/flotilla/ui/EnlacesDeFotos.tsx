import { Camera } from "@phosphor-icons/react/ssr";
import type { FotoDeCaptura } from "../application";
import { ETIQUETA_DE_MOMENTO_DE_FOTO } from "../domain";

/**
 * Las fotos de un viaje o de una carga. Abren en otra pestaña para no perder
 * los filtros del listado; la ruta del servidor es la que exige la sesion.
 */
export function EnlacesDeFotos({ fotos }: { fotos: readonly FotoDeCaptura[] }) {
  if (fotos.length === 0) {
    return <span className="text-[13px] text-caliza-apagada">Sin foto</span>;
  }
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1">
      {fotos.map((foto) => {
        const momento = ETIQUETA_DE_MOMENTO_DE_FOTO[foto.momento];
        return (
          <a
            key={foto.id}
            href={`/flotilla/fotos/${foto.id}`}
            target="_blank"
            rel="noopener"
            aria-label={`Ver foto: ${momento}`}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-caliza-tinta underline underline-offset-2"
          >
            <Camera aria-hidden size={16} />
            {momento}
          </a>
        );
      })}
    </span>
  );
}

/** Las fotos y, si la capturo el chofer desde el QR, la marca (S5). */
export function EvidenciaDeCaptura({
  fotos,
  capturadoPorChofer,
}: {
  fotos: readonly FotoDeCaptura[];
  capturadoPorChofer: boolean;
}) {
  return (
    <span className="flex flex-col gap-1">
      <EnlacesDeFotos fotos={fotos} />
      {capturadoPorChofer ? (
        <span className="text-[13px] text-caliza-apagada">
          Capturado por el chofer
        </span>
      ) : null}
    </span>
  );
}

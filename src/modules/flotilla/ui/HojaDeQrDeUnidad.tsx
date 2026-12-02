import { trazoDeQr } from "./trazoDeQr";

const PASOS = [
  "Abra la cámara del celular y apunte a este código.",
  "Toque su nombre y escriba su PIN de 4 números.",
  "Elija si sale, regresa o cargó combustible, y tome la foto del tablero.",
] as const;

/**
 * La hoja que se pega dentro de la unidad (S4 de `captura-de-chofer`). Letra
 * grande y tres pasos: la lee alguien que casi no usa el celular.
 */
export function HojaDeQrDeUnidad({
  url,
  numeroEconomico,
}: {
  url: string;
  numeroEconomico: string;
}) {
  const { lado, trazo } = trazoDeQr(url);
  return (
    <article className="mx-auto flex max-w-[34rem] flex-col items-center gap-6 rounded-lg border border-caliza-divisor bg-caliza-lienzo p-8 text-center print:border-0 print:p-0">
      <p className="text-[1.25rem] font-semibold text-caliza-tinta">
        Registre su viaje o su carga
      </p>
      <p className="font-mono text-[3rem] font-bold leading-none text-caliza-tinta">
        {numeroEconomico}
      </p>
      <svg
        viewBox={`-4 -4 ${lado + 8} ${lado + 8}`}
        role="img"
        aria-label={`Código QR de la unidad ${numeroEconomico}`}
        className="h-auto w-64 bg-caliza-lienzo text-caliza-tinta print:w-[70mm]"
        shapeRendering="crispEdges"
      >
        <path d={trazo} fill="currentColor" />
      </svg>
      <ol className="flex list-decimal flex-col gap-2 pl-6 text-left text-[1.125rem] text-caliza-tinta">
        {PASOS.map((paso) => (
          <li key={paso}>{paso}</li>
        ))}
      </ol>
      <p className="break-all text-[13px] text-caliza-apagada">{url}</p>
    </article>
  );
}

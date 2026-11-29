import { CaretDown } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";

const CLASES_DE_SUMMARY =
  "flex min-h-11 w-full cursor-pointer list-none items-center gap-2 rounded-md " +
  "border bg-caliza-lienzo px-3.5 py-2.5 text-left text-[15px] font-semibold " +
  "transition-colors duration-150 ease-salida [&::-webkit-details-marker]:hidden";

/**
 * Una accion de apoyo, plegada (S13). `<details>` nativo: abre sin JavaScript,
 * y el `name` compartido lo vuelve acordeon -abrir uno cierra el otro-.
 */
export function Desplegable({
  etiqueta,
  peligro = false,
  children,
}: {
  etiqueta: string;
  peligro?: boolean;
  children: ReactNode;
}) {
  const color = peligro
    ? "border-senial-error text-senial-error hover:bg-senial-error-suave"
    : "border-caliza-borde text-caliza-tinta hover:bg-caliza-superficie";

  return (
    <details name="acciones-del-reporte" className="group">
      <summary className={`${CLASES_DE_SUMMARY} ${color}`}>
        {etiqueta}
        <CaretDown
          size={18}
          weight="bold"
          aria-hidden="true"
          className="ml-auto shrink-0 transition-transform duration-150 group-open:rotate-180"
        />
      </summary>
      <div className="mt-2 flex flex-col gap-4 rounded-md bg-caliza-superficie p-3.5">
        {children}
      </div>
    </details>
  );
}

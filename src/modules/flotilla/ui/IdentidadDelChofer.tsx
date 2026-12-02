import { Campo } from "@/shared/ui";
import type { ChoferId } from "../domain";
import { LARGO_DE_PIN } from "../domain";

export type ChoferDeLaPantalla = { id: ChoferId; nombreCorto: string };

/**
 * «¿Quién es usted?» y el PIN, al principio de cada captura del chofer (S4):
 * botones grandes con el nombre corto y el PIN oculto. Sin `required`: sin
 * nombre o con el PIN mal, el servidor contesta con su propio mensaje.
 */
export function IdentidadDelChofer({
  prefijo,
  choferes,
}: {
  prefijo: string;
  choferes: readonly ChoferDeLaPantalla[];
}) {
  return (
    <>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[15px] font-semibold text-caliza-tinta">
          ¿Quién es usted?
        </legend>
        {choferes.map((chofer) => (
          <label
            key={chofer.id}
            className="flex min-h-12 items-center gap-3 rounded-md border border-caliza-borde bg-caliza-lienzo px-4 text-[1.125rem] text-caliza-tinta has-[:checked]:border-marca has-[:checked]:bg-marca-tenue"
          >
            <input
              type="radio"
              name="choferId"
              value={chofer.id}
              className="size-5 accent-marca"
            />
            {chofer.nombreCorto}
          </label>
        ))}
      </fieldset>
      <Campo
        id={`${prefijo}-pin`}
        name="pin"
        type="password"
        etiqueta={`Su PIN de ${LARGO_DE_PIN} números`}
        inputMode="numeric"
        autoComplete="off"
        maxLength={LARGO_DE_PIN}
        tipografia="dato"
      />
    </>
  );
}

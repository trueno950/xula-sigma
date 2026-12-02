import { Boton, Campo } from "@/shared/ui";
import type { ChoferGuardado } from "../application";
import { LARGO_DE_PIN } from "../domain";
import { asignarPinAction } from "./actions/asignarPinAction";

/**
 * El PIN con el que el chofer captura desde el QR de la unidad. Sin
 * `required` ni `pattern`: el mensaje lo escribiria el navegador, en su
 * idioma; el servidor contesta con el suyo.
 */
export function FormularioDePinDeChofer({
  chofer,
}: {
  chofer: ChoferGuardado;
}) {
  return (
    <section aria-labelledby="titulo-pin" className="flex flex-col gap-3">
      <h2
        id="titulo-pin"
        className="text-[1.25rem] font-semibold leading-[1.3] text-caliza-tinta"
      >
        PIN para capturar desde el celular
      </h2>
      <p className="text-sm text-caliza-apagada">
        {chofer.tienePin
          ? "Ya tiene PIN. Uno nuevo reemplaza al anterior."
          : "Todavía no tiene PIN: no puede capturar desde el QR de la unidad."}
      </p>
      <form action={asignarPinAction} className="flex flex-col gap-4">
        <input type="hidden" name="choferId" value={chofer.id} />
        <Campo
          id="pin"
          name="pin"
          etiqueta={`PIN de ${LARGO_DE_PIN} números`}
          ayuda="Evite números iguales o seguidos, como 1111 o 1234."
          inputMode="numeric"
          autoComplete="off"
          maxLength={LARGO_DE_PIN}
          tipografia="dato"
        />
        <div>
          <Boton type="submit">
            {chofer.tienePin ? "Cambiar PIN" : "Asignar PIN"}
          </Boton>
        </div>
      </form>
    </section>
  );
}

"use client";

import { useState } from "react";
import { CLASES_DE_ETIQUETA } from "@/shared/ui";
import { ANILLO_DE_FOCO, descripcionDeCampo } from "@/shared/ui/estilos";
import { reducirFoto } from "./reduccionDeFoto";

const CLASES_DE_ARCHIVO =
  "w-full rounded-md border border-caliza-borde bg-caliza-lienzo px-3 py-2 " +
  "text-[15px] text-caliza-tinta file:mr-3 file:rounded-sm file:border-0 " +
  "file:bg-caliza-relleno file:px-3 file:py-2 file:text-[15px] " +
  `file:font-medium file:text-caliza-tinta ${ANILLO_DE_FOCO}`;

type Props = {
  id: string;
  /** El nombre del campo: `fotoDelOdometro` o `fotoDelTicket`. */
  name: string;
  etiqueta: string;
  ayuda: string;
};

/**
 * Un campo de foto que, en el celular, abre la camara trasera
 * (`capture="environment"`).
 *
 * Es una hoja cliente y **no envuelve la Server Action**: el envio sigue
 * siendo el POST nativo del `<form>`. Con JavaScript, la foto elegida se
 * reemplaza en el mismo campo por una reducida (`reducirFoto`) antes de
 * enviarse; sin JavaScript viaja la original y el servidor acepta hasta 8 MB.
 */
export function CampoDeFoto({ id, name, etiqueta, ayuda }: Props) {
  const [estado, setEstado] = useState<string | undefined>();
  const idDeAyuda = `${id}-ayuda`;

  const alElegir = async (evento: React.ChangeEvent<HTMLInputElement>) => {
    const campo = evento.currentTarget;
    const original = campo.files?.[0];
    if (!original) return setEstado(undefined);
    setEstado("Preparando la foto…");
    const reducida = await reducirFoto(original);
    if (reducida && reducida.size < original.size) {
      const transferencia = new DataTransfer();
      transferencia.items.add(reducida);
      campo.files = transferencia.files;
    }
    setEstado("Foto lista.");
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={CLASES_DE_ETIQUETA}>
        {etiqueta}
      </label>
      <input
        id={id}
        name={name}
        type="file"
        accept="image/jpeg,image/png"
        capture="environment"
        onChange={alElegir}
        aria-describedby={descripcionDeCampo(
          { ayuda },
          { idDeAyuda, idDeError: `${id}-error` },
        )}
        className={CLASES_DE_ARCHIVO}
      />
      <p id={idDeAyuda} className={CLASES_DE_ETIQUETA}>
        {ayuda}
      </p>
      <p aria-live="polite" className="text-[13px] text-caliza-apagada">
        {estado}
      </p>
    </div>
  );
}

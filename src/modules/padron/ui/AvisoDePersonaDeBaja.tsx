import { fechaEnMerida } from "@/shared/lib/fecha";
import { Aviso } from "@/shared/ui";

/**
 * S3 de `persona-de-baja-coherente`: la ficha de una persona dada de baja
 * sigue abierta -su historial se consulta- pero ya no ofrece ninguna accion, y
 * este aviso dice por que en el lugar de los botones que faltan.
 */
export function AvisoDePersonaDeBaja({ bajaEn }: { bajaEn: Date }) {
  return (
    <Aviso tono="aviso">
      {`Esta persona está dada de baja del padrón desde el ${fechaEnMerida(bajaEn)}. ` +
        "Su historial se conserva, pero ya no se le pueden emitir constancias " +
        "ni registrar cambios."}
    </Aviso>
  );
}

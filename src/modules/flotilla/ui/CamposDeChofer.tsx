import { Campo } from "@/shared/ui";
import type { DatosDeChofer } from "../application";
import { LIMITES } from "../domain";

/** Los campos que el alta y la correccion de un chofer comparten. */
export function CamposDeChofer({
  valores,
}: {
  valores?: DatosDeChofer | undefined;
}) {
  return (
    <>
      <Campo
        id="nombre"
        name="nombre"
        etiqueta="Nombre completo"
        maxLength={LIMITES.nombreDeChofer.max}
        autoComplete="off"
        defaultValue={valores?.nombre}
      />
      <Campo
        id="licenciaVence"
        name="licenciaVence"
        type="date"
        etiqueta="Vencimiento de la licencia (opcional)"
        defaultValue={valores?.licenciaVence ?? ""}
      />
    </>
  );
}

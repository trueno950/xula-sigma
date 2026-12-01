import type { TipoDeDocumento } from "../domain";

type DestinoDeEmision = {
  readonly personaId: string;
  readonly tipo?: TipoDeDocumento | undefined;
  readonly dependienteId?: string | undefined;
};

/**
 * La URL de la emision con lo ya elegido: titular, tipo y dependiente. Son
 * ids y codigos; lo capturado en el formulario nunca viaja aca. El tipo por
 * defecto no se escribe, para que el enlace del padron siga siendo el mismo.
 */
export function hrefDeEmision({
  personaId,
  tipo,
  dependienteId,
}: DestinoDeEmision): string {
  const query = new URLSearchParams({ personaId });
  if (tipo && tipo !== "VECINDAD") query.set("tipo", tipo);
  if (dependienteId) query.set("dependienteId", dependienteId);
  return `/constancias/emitir?${query.toString()}`;
}

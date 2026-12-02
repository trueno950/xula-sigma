/**
 * `{ayuntamientoId}/{carpeta}/{id}.{extension}`. El bucket es plano y RLS no
 * llega ahi: el prefijo del municipio es la unica frontera entre tenants
 * dentro del almacen, y `esClaveDelTenant` la hace cumplir en cada lectura.
 */
export function claveDeArchivo(partes: {
  ayuntamientoId: string;
  carpeta: string;
  id: string;
  extension: string;
}): string {
  const { ayuntamientoId, carpeta, id, extension } = partes;
  return `${ayuntamientoId}/${carpeta}/${id}.${extension}`;
}

/** El segmento completo del municipio, y sin `..` que lo deje atras. */
export function esClaveDelTenant(
  ayuntamientoId: string,
  clave: string,
): boolean {
  return (
    clave.startsWith(`${ayuntamientoId}/`) &&
    !clave.split("/").some((segmento) => segmento === ".." || segmento === "")
  );
}

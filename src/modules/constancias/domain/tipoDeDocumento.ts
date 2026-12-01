/**
 * Union cerrada de tipos de documento. Arranco con la constancia de vecindad
 * (proposal.md de `constancias-oficios`); los otros cuatro entraron con
 * `constancias-tipos` (S2). El orden es el del selector de la emision.
 * `PREFIJOS` es un `Record` total sobre la union: agregar un tipo nuevo sin
 * su fila obliga a TypeScript a marcar el error, y el test de dominio lo
 * confirma en tiempo de ejecucion recorriendo `TIPOS_DE_DOCUMENTO` entero.
 */
export const TIPOS_DE_DOCUMENTO = [
  "VECINDAD",
  "RESIDENCIA",
  "ORIGEN",
  "BAJOS_RECURSOS",
  "DEPENDENCIA_ECONOMICA",
] as const;

export type TipoDeDocumento = (typeof TIPOS_DE_DOCUMENTO)[number];

export const PREFIJOS: Record<TipoDeDocumento, string> = {
  VECINDAD: "VEC",
  RESIDENCIA: "RES",
  ORIGEN: "ORI",
  BAJOS_RECURSOS: "BRE",
  DEPENDENCIA_ECONOMICA: "DEP",
};

/**
 * La version de plantilla vigente por tipo de documento (design.md de
 * `constancias-oficios`, seccion 11, decision 12). `emitirConstancia` graba
 * `plantillaVersion: VERSION_ACTUAL[tipo]` y
 * `infrastructure/plantillas/registro.ts` construye `PLANTILLAS` con esta
 * misma clave: subirla de version es cambiar una linea aca, nunca en los
 * dos lugares.
 *
 * `as const satisfies` y no `Record<TipoDeDocumento, string>` como
 * `PREFIJOS`: el valor tiene que quedar literal (`"vecindad-v1"`, no
 * `string`) para que `PLANTILLAS[version]` en `registro.ts` narrowe sin
 * `noUncheckedIndexedAccess` agregando `| undefined` a una clave que sí
 * existe.
 *
 * `vecindad-v1` ya no se emite pero sigue en el registro: una constancia
 * guardada se vuelve a imprimir con la plantilla con la que salio (S4 de
 * `constancias-tipos`).
 */
export const VERSION_ACTUAL = {
  VECINDAD: "vecindad-v2",
  RESIDENCIA: "residencia-v1",
  ORIGEN: "origen-v1",
  BAJOS_RECURSOS: "bajos-recursos-v1",
  DEPENDENCIA_ECONOMICA: "dependencia-economica-v1",
} as const satisfies Record<TipoDeDocumento, string>;

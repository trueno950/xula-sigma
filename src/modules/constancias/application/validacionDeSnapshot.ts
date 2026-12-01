import { z } from "zod";
import { FINES_DE_BAJOS_RECURSOS, PARENTESCOS } from "../domain";

const fechaCivil = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/**
 * Lo que cada tipo agrega al snapshot comun (S5 de `constancias-tipos`).
 * Vecindad y residencia no agregan nada. Es opcional para que los snapshots
 * guardados antes de los tipos nuevos sigan validando sin migrar datos (S4).
 */
const esquemaDeDetalle = z.discriminatedUnion("tipo", [
  z.object({
    tipo: z.literal("ORIGEN"),
    lugarDeNacimiento: z.string().trim().min(2).max(120),
    fechaDeNacimiento: fechaCivil,
  }),
  z.object({
    tipo: z.literal("BAJOS_RECURSOS"),
    fin: z.enum(FINES_DE_BAJOS_RECURSOS),
  }),
  z.object({
    tipo: z.literal("DEPENDENCIA_ECONOMICA"),
    // Traza opaca, como `residenciaId`: el nombre que se imprime es el
    // congelado, nunca se vuelve a leer del padron.
    dependiente: z.object({
      personaId: z.string(),
      nombreCompleto: z.string().min(1).max(300),
    }),
    parentesco: z.enum(PARENTESCOS),
  }),
]);

export type DetalleDeConstancia = z.infer<typeof esquemaDeDetalle>;

/**
 * El snapshot congelado que `emitirConstancia` guarda en `constancias.datos`
 * (design.md de `constancias-oficios`, seccion 5). Se valida con Zod al
 * componerlo y al leerlo -mismo criterio que `validacionDeDocumentos.ts` y
 * el precedente `shared/marca/validacion.ts`-, aunque quien lo compone es
 * siempre este mismo modulo: no hay entrada de usuario que pase por aca.
 */
export const esquemaDeSnapshot = z.object({
  titular: z.object({ nombreCompleto: z.string().min(1).max(300) }),
  direccion: z.object({
    texto: z.string().min(1).max(600),
    // Traza opaca de que residencia lo origino (proposal.md decision 17).
    // NUNCA se dereferencia: no hay lectura en este cambio que la use para
    // volver a la fila.
    residenciaId: z.string(),
    desdeEn: z.string(), // fecha civil "YYYY-MM-DD"
  }),
  firmante: z.object({
    nombre: z.string().min(1).max(120),
    cargo: z.string().min(1).max(120),
  }),
  leyendaDePie: z.string().max(300).optional(),
  detalle: esquemaDeDetalle.optional(),
});

export type Snapshot = z.infer<typeof esquemaDeSnapshot>;

/**
 * El nombre del titular de una fila ya guardada, leido del snapshot y no del
 * padron: el documento es el registro legal y el padron cambia despues
 * (`constancias-ux`, S1). Reusa el esquema del snapshot en vez de repetir la
 * forma -unico lugar que la declara-.
 */
export const nombreDelTitularDeSnapshot = (
  datos: Record<string, unknown>,
): string =>
  esquemaDeSnapshot.shape.titular.parse(datos.titular).nombreCompleto;

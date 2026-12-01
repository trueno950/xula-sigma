import { z } from "zod";
import { NoEncontradoError, ValidacionError } from "@/shared/lib/errores";
import { fechaCivilComoDate, hoyEnMerida } from "@/shared/lib/fecha";
import {
  FINES_DE_BAJOS_RECURSOS,
  PARENTESCOS,
  TitularDadoDeBajaError,
} from "../domain";
import type { LecturaDeTitulares } from "./puertosDeLectura";
import type { DetalleDeConstancia } from "./validacionDeSnapshot";

const MENSAJES = {
  tipo: "Elija el tipo de constancia.",
  lugarDeNacimiento: "Escriba la localidad de nacimiento.",
  fechaDeNacimiento: "Escriba una fecha de nacimiento válida y pasada.",
  fin: "Elija para qué se pide la constancia.",
  dependienteId: "Elija a la persona que depende del titular.",
  parentesco: "Elija el parentesco.",
  mismaPersona: "El dependiente no puede ser el mismo titular.",
} as const;

/** Una fecha civil que existe, desde 1900 y no posterior a hoy en Merida. */
const fechaDeNacimiento = z
  .string()
  .refine(
    (fecha) =>
      fechaCivilComoDate(fecha) !== null &&
      fecha >= "1900-01-01" &&
      fecha <= hoyEnMerida(),
    MENSAJES.fechaDeNacimiento,
  );

/**
 * Lo que la operadora elige y captura para cada tipo (S5 de
 * `constancias-tipos`). Es la entrada; lo que se congela en el snapshot es
 * `DetalleDeConstancia`, que en dependencia lleva el nombre y no solo el id.
 */
const esquemaDeSolicitud = z.discriminatedUnion(
  "tipo",
  [
    z.object({ tipo: z.literal("VECINDAD") }),
    z.object({ tipo: z.literal("RESIDENCIA") }),
    z.object({
      tipo: z.literal("ORIGEN"),
      lugarDeNacimiento: z
        .string()
        .trim()
        .min(2, MENSAJES.lugarDeNacimiento)
        .max(120, MENSAJES.lugarDeNacimiento),
      fechaDeNacimiento,
    }),
    z.object({
      tipo: z.literal("BAJOS_RECURSOS"),
      fin: z.enum(FINES_DE_BAJOS_RECURSOS, { message: MENSAJES.fin }),
    }),
    z.object({
      tipo: z.literal("DEPENDENCIA_ECONOMICA"),
      dependienteId: z.string().uuid(MENSAJES.dependienteId),
      parentesco: z.enum(PARENTESCOS, { message: MENSAJES.parentesco }),
    }),
  ],
  { message: MENSAJES.tipo },
);

export type SolicitudDeEmision = z.input<typeof esquemaDeSolicitud>;
type SolicitudValida = z.output<typeof esquemaDeSolicitud>;

/** Valida la solicitud; el primer campo con error da el mensaje. */
export function validarSolicitud(
  solicitud: unknown,
  titularId: string,
): SolicitudValida {
  const analisis = esquemaDeSolicitud.safeParse(solicitud);

  if (!analisis.success) {
    const campos = Object.fromEntries(
      analisis.error.issues.map((issue) => [
        String(issue.path[0] ?? "tipo"),
        issue.message,
      ]),
    );
    throw new ValidacionError(campos, analisis.error.issues[0]?.message);
  }

  const valida = analisis.data;
  if (
    valida.tipo === "DEPENDENCIA_ECONOMICA" &&
    valida.dependienteId === titularId
  ) {
    throw new ValidacionError(
      { dependienteId: MENSAJES.mismaPersona },
      MENSAJES.mismaPersona,
    );
  }
  return valida;
}

/**
 * El detalle que se congela. El dependiente se lee por el mismo puerto que
 * el titular, asi que uno de otro municipio no existe (regla 8) y uno dado de
 * baja no se nombra en un documento nuevo.
 */
export async function detalleDeSolicitud(
  solicitud: SolicitudValida,
  titulares: LecturaDeTitulares,
): Promise<DetalleDeConstancia | undefined> {
  switch (solicitud.tipo) {
    case "VECINDAD":
    case "RESIDENCIA":
      return undefined;
    case "ORIGEN":
    case "BAJOS_RECURSOS":
      return solicitud;
    case "DEPENDENCIA_ECONOMICA": {
      const dependiente = await titulares.porId(solicitud.dependienteId);
      if (!dependiente) throw new NoEncontradoError();
      if (dependiente.bajaEn !== null) {
        throw new TitularDadoDeBajaError(
          "La persona dependiente está dada de baja del padrón.",
        );
      }
      return {
        tipo: "DEPENDENCIA_ECONOMICA",
        dependiente: {
          personaId: solicitud.dependienteId,
          nombreCompleto: dependiente.nombreCompleto,
        },
        parentesco: solicitud.parentesco,
      };
    }
  }
}

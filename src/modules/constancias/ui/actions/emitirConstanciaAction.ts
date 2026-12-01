"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { contextoActual } from "@/shared/auth";
import {
  NoAutorizadoError,
  NoEncontradoError,
  ValidacionError,
} from "@/shared/lib/errores";
import { datosSegurosDeError } from "@/shared/lib/registroDeError";
import { emitirConstancia } from "../../composicion";
import {
  DocumentosNoConfiguradosError,
  SinResidenciaVigenteError,
  TIPOS_DE_DOCUMENTO,
  TitularDadoDeBajaError,
} from "../../domain";

/**
 * Borde de sesion de la emision. Formulario nativo sin `use client`: la
 * excepcion de `AGENTS.md`, seccion Server Actions. Solo la forma del dato
 * se valida aca; las precondiciones de negocio (bloque de firma, residencia
 * vigente, titular activo) las decide `emitirConstancia`, no esta accion
 * (spec `emision-de-constancias`: "Bloqueo de emision sin bloque de firma
 * configurado" y "Bloqueo de emision sin residencia vigente").
 */

const esquemaDeEntrada = z.object({
  personaId: z.string().trim().uuid(),
  // Un formulario viejo, de antes de los tipos, no manda `tipo`: es vecindad.
  tipo: z.enum(TIPOS_DE_DOCUMENTO).catch("VECINDAD"),
});

/** Lo que el formulario manda de un campo; ausente si no lo trae. */
const texto = (formData: FormData, campo: string): string | undefined => {
  const valor = formData.get(campo);
  return typeof valor === "string" ? valor : undefined;
};

/**
 * Los campos propios del tipo tal como llegan. Su forma la valida
 * `validarSolicitud` en el caso de uso, que es el que redacta el mensaje.
 */
const camposDelTipo = (formData: FormData) => ({
  lugarDeNacimiento: texto(formData, "lugarDeNacimiento"),
  fechaDeNacimiento: texto(formData, "fechaDeNacimiento"),
  fin: texto(formData, "fin"),
  dependienteId: texto(formData, "dependienteId"),
  parentesco: texto(formData, "parentesco"),
});

const MENSAJE_FORMULARIO_INVALIDO = "No se reconoce la persona a emitir.";
const MENSAJE_GENERICO = "No se pudo emitir la constancia. Intente de nuevo.";

const redirigirAConstanciasConError = (mensaje: string): never =>
  redirect(`/constancias?error=${encodeURIComponent(mensaje)}`);

/**
 * Vuelve con el titular, el tipo y el dependiente ya elegidos: son ids y
 * codigos, nunca lo capturado -una fecha de nacimiento no va a la URL-.
 */
const redirigirAEmisionConError = (
  entrada: { personaId: string; tipo: string; dependienteId?: string },
  mensaje: string,
): never => {
  const query = new URLSearchParams({
    personaId: entrada.personaId,
    tipo: entrada.tipo,
  });
  const dependiente = z.string().uuid().safeParse(entrada.dependienteId);
  if (dependiente.success) query.set("dependienteId", dependiente.data);
  query.set("error", mensaje);
  return redirect(`/constancias/emitir?${query.toString()}`);
};

const mensajeDeError = (error: unknown): string => {
  if (error instanceof NoAutorizadoError) return error.message;
  // Persona inexistente o de otro tenant: mismo criterio que
  // `registrarMudanzaAction`, 404 y no 403.
  if (error instanceof NoEncontradoError) return "Esa persona no existe.";
  if (error instanceof TitularDadoDeBajaError) return error.message;
  if (error instanceof SinResidenciaVigenteError) return error.message;
  if (error instanceof DocumentosNoConfiguradosError) return error.message;
  if (error instanceof ValidacionError) return error.message;

  console.error("[constancias] emision fallo", datosSegurosDeError(error));

  return MENSAJE_GENERICO;
};

export async function emitirConstanciaAction(
  formData: FormData,
): Promise<void> {
  const analisis = esquemaDeEntrada.safeParse({
    personaId: formData.get("personaId"),
    tipo: formData.get("tipo"),
  });

  if (!analisis.success) {
    redirigirAConstanciasConError(MENSAJE_FORMULARIO_INVALIDO);
    return;
  }

  const { personaId, tipo } = analisis.data;
  const campos = camposDelTipo(formData);
  const contexto = await contextoActual();

  if (!contexto) redirect("/acceso");

  let id: string;

  try {
    id = await emitirConstancia(personaId, contexto, { tipo, ...campos });
  } catch (error) {
    redirigirAEmisionConError(
      {
        personaId,
        tipo,
        ...(campos.dependienteId
          ? { dependienteId: campos.dependienteId }
          : {}),
      },
      mensajeDeError(error),
    );
    return;
  }

  revalidatePath("/constancias");
  redirect(`/constancias/${id}`);
}

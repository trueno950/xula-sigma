import type { ContextoActual } from "@/shared/auth/contexto";
import { puedeAdministrarFlotilla } from "@/shared/auth/roles";
import { NoEncontradoError } from "@/shared/lib/errores";
import { withTenant } from "@/shared/tenancy/withTenant";
import type { ChoferId } from "../domain";
import { escribir } from "./escritura";
import type { DatosDeChofer, RepositorioDeChoferes } from "./puertos";

/** Mismo criterio que `crearGestionDeVehiculos`: escribir es estructura. */
export function crearGestionDeChoferes(repositorio: RepositorioDeChoferes) {
  return {
    alta: (datos: DatosDeChofer, contexto: ContextoActual) =>
      escribir(contexto, {
        permiso: puedeAdministrarFlotilla,
        accion: "ALTA_DE_CHOFER",
        entidad: "choferes",
        trabajo: (tx) =>
          repositorio.crear(tx, {
            ...datos,
            ayuntamientoId: contexto.ayuntamientoId,
          }),
      }),

    darDeBaja: (id: ChoferId, contexto: ContextoActual) =>
      escribir(contexto, {
        permiso: puedeAdministrarFlotilla,
        accion: "BAJA_DE_CHOFER",
        entidad: "choferes",
        trabajo: async (tx) => {
          if (!(await repositorio.darDeBaja(tx, id))) {
            throw new NoEncontradoError();
          }
          return id;
        },
      }),

    corregir: (id: ChoferId, datos: DatosDeChofer, contexto: ContextoActual) =>
      escribir(contexto, {
        permiso: puedeAdministrarFlotilla,
        accion: "CORRECCION_DE_CHOFER",
        entidad: "choferes",
        trabajo: async (tx) => {
          if (!(await repositorio.corregir(tx, id, datos))) {
            throw new NoEncontradoError();
          }
          return id;
        },
      }),

    /** Sin guarda de rol, como el listado. */
    porId: (id: ChoferId, contexto: ContextoActual) =>
      withTenant(contexto.ayuntamientoId, (tx) => repositorio.porId(tx, id)),

    listar: (contexto: ContextoActual) =>
      withTenant(contexto.ayuntamientoId, (tx) => repositorio.listar(tx)),
  };
}

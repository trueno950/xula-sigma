import type { ContextoActual } from "@/shared/auth/contexto";
import { puedeAdministrarFlotilla } from "@/shared/auth/roles";
import { NoAutorizadoError, NoEncontradoError } from "@/shared/lib/errores";
import { withTenant } from "@/shared/tenancy/withTenant";
import { type ChoferId, validarPin } from "../domain";
import { escribir } from "./escritura";
import type {
  DatosDeChofer,
  HasheoDePin,
  RepositorioDeChoferes,
} from "./puertos";

/** Mismo criterio que `crearGestionDeVehiculos`: escribir es estructura. */
export function crearGestionDeChoferes(
  repositorio: RepositorioDeChoferes,
  hashDePin: HasheoDePin,
) {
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

    /**
     * Asigna o reemplaza el PIN de captura (S4 de `captura-de-chofer`). El
     * permiso y la regla del PIN van antes del hash, y el hash -argon2 tarda-
     * antes de abrir la transaccion.
     */
    asignarPin: async (id: ChoferId, pin: string, contexto: ContextoActual) => {
      if (!puedeAdministrarFlotilla(contexto.usuario.rol)) {
        throw new NoAutorizadoError();
      }
      const digest = await hashDePin(validarPin(pin));
      return escribir(contexto, {
        permiso: puedeAdministrarFlotilla,
        accion: "ASIGNACION_DE_PIN",
        entidad: "choferes",
        trabajo: async (tx) => {
          if (!(await repositorio.asignarPin(tx, id, digest))) {
            throw new NoEncontradoError();
          }
          return id;
        },
      });
    },

    /** Sin guarda de rol, como el listado. */
    porId: (id: ChoferId, contexto: ContextoActual) =>
      withTenant(contexto.ayuntamientoId, (tx) => repositorio.porId(tx, id)),

    listar: (contexto: ContextoActual) =>
      withTenant(contexto.ayuntamientoId, (tx) => repositorio.listar(tx)),
  };
}

import type { ContextoActual } from "@/shared/auth/contexto";
import { puedeAdministrarFlotilla } from "@/shared/auth/roles";
import { NoEncontradoError } from "@/shared/lib/errores";
import { withTenant } from "@/shared/tenancy/withTenant";
import { type VehiculoId, ViajeAbiertoError } from "../domain";
import { escribir } from "./escritura";
import type {
  CorreccionDeVehiculo,
  DatosDeVehiculo,
  RepositorioDeVehiculos,
} from "./puertos";

/**
 * Alta, correccion y baja de las unidades. El listado no lleva guarda de rol: leer que
 * vehiculos tiene el municipio no es administrarlos, mismo criterio que
 * `listarCalles` de `territorio`.
 */
export function crearGestionDeVehiculos(repositorio: RepositorioDeVehiculos) {
  return {
    alta: (datos: DatosDeVehiculo, contexto: ContextoActual) =>
      escribir(contexto, {
        permiso: puedeAdministrarFlotilla,
        accion: "ALTA_DE_VEHICULO",
        entidad: "vehiculos",
        trabajo: (tx) =>
          repositorio.crear(tx, {
            ...datos,
            ayuntamientoId: contexto.ayuntamientoId,
          }),
      }),

    darDeBaja: (id: VehiculoId, contexto: ContextoActual) =>
      escribir(contexto, {
        permiso: puedeAdministrarFlotilla,
        accion: "BAJA_DE_VEHICULO",
        entidad: "vehiculos",
        trabajo: async (tx) => {
          const resultado = await repositorio.darDeBaja(tx, id);
          if (resultado === "en-viaje") throw new ViajeAbiertoError();
          if (resultado === "no-encontrado") throw new NoEncontradoError();
          return id;
        },
      }),

    corregir: (
      id: VehiculoId,
      datos: CorreccionDeVehiculo,
      contexto: ContextoActual,
    ) =>
      escribir(contexto, {
        permiso: puedeAdministrarFlotilla,
        accion: "CORRECCION_DE_VEHICULO",
        entidad: "vehiculos",
        trabajo: async (tx) => {
          if (!(await repositorio.corregir(tx, id, datos))) {
            throw new NoEncontradoError();
          }
          return id;
        },
      }),

    listar: (contexto: ContextoActual) =>
      withTenant(contexto.ayuntamientoId, (tx) => repositorio.listar(tx)),
  };
}

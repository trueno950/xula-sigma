import type { ContextoActual } from "@/shared/auth/contexto";
import { puedeAdministrarReportes } from "@/shared/auth/roles";
import { NoAutorizadoError, NoEncontradoError } from "@/shared/lib/errores";
import { publicarActualizacion } from "@/shared/notificaciones/notificar";
import type { TransaccionTenant } from "@/shared/tenancy/withTenant";
import { withTenant } from "@/shared/tenancy/withTenant";
import {
  DuplicadoSinOriginalError,
  type EstadoDeReporte,
  esTerminal,
  type MotivoDeRechazo,
  ReporteConObrasAbiertasError,
  type ReporteId,
  vincularDuplicado,
} from "../domain";
import type { RepositorioDeReportes } from "./puertos";
import type { RegistroDeMovimientos } from "./puertosDeMovimientos";
import type { ObrasDelReporte } from "./puertosDeObras";
import { aplicarTransicionConMovimiento } from "./transicionDeReporte";
import { validarMotivo, validarTransicion } from "./validacionDeCambioDeEstado";

/** Lo que eligio el operador; NO es lo que se guarda (design.md seccion 8). */
export type EntradaDeCambioDeEstado = {
  id: ReporteId;
  estadoNuevo: EstadoDeReporte;
  motivoDeRechazo: MotivoDeRechazo | null;
  folioDelOriginal: string | null;
};

/**
 * Resuelve el original antes de guardar (design.md seccion 8 y 12, paso
 * 2c-2d): `candidatoAOriginalPorFolio` corre **dentro** de `tx` -si se leyera
 * afuera, otra transaccion podria marcar el candidato duplicado en el medio
 * y este UPDATE guardaria un vinculo a un duplicado-.
 */
async function resolverOriginal({
  repositorio,
  tx,
  reporteId,
  motivoDeRechazo,
  folioDelOriginal,
}: {
  repositorio: Pick<RepositorioDeReportes, "candidatoAOriginalPorFolio">;
  tx: TransaccionTenant;
  reporteId: ReporteId;
  motivoDeRechazo: MotivoDeRechazo | null;
  folioDelOriginal: string | null;
}): Promise<string | null> {
  const exigeVinculo = motivoDeRechazo === "DUPLICADO";
  if (exigeVinculo !== (folioDelOriginal !== null)) {
    throw new DuplicadoSinOriginalError();
  }
  if (!exigeVinculo || folioDelOriginal === null) return null;

  const candidato = await repositorio.candidatoAOriginalPorFolio(
    tx,
    folioDelOriginal,
  );
  if (!candidato) throw new NoEncontradoError();
  return vincularDuplicado(reporteId, candidato);
}

/**
 * Aplica la transicion y dejar su rastro: `aplicarTransicion`,
 * `movimientos.agregar` y `registrar` en la misma llamada (design.md
 * seccion 12, paso 2e-2f) -separado del cuerpo de `cambiarEstadoDeReporte`
 * solo por la metrica de lineas por funcion, no por una razon de diseño-.
 *
 * El trabajo lo hace `transicionDeReporte.ts`, que es tambien el que usa el
 * cierre automatico desde una obra finalizada: dos caminos que mueven un
 * reporte tienen que dejar el mismo rastro.
 */
async function confirmarTransicion({
  repositorio,
  movimientos,
  tx,
  contexto,
  datos,
  estadoAnterior,
  duplicadoDeReporteId,
}: {
  repositorio: Pick<RepositorioDeReportes, "aplicarTransicion">;
  movimientos: Pick<RegistroDeMovimientos, "agregar">;
  tx: TransaccionTenant;
  contexto: ContextoActual;
  datos: EntradaDeCambioDeEstado;
  estadoAnterior: EstadoDeReporte;
  duplicadoDeReporteId: string | null;
}): Promise<void> {
  await aplicarTransicionConMovimiento({
    repositorio,
    movimientos,
    tx,
    contexto,
    datos: {
      id: datos.id,
      estadoAnterior,
      estadoNuevo: datos.estadoNuevo,
      motivoDeRechazo: datos.motivoDeRechazo,
      duplicadoDeReporteId,
    },
  });
}

/**
 * S3 de `reportes-y-obras-coherentes`: resolver o rechazar -tambien como
 * duplicado- exige que no quede ninguna obra abierta. La fila del reporte ya
 * esta bloqueada cuando se cuenta (S4): una obra que se programa en el medio
 * espera a esta transaccion o la hace esperar, y nunca queda abierta bajo un
 * reporte cerrado.
 */
async function exigirSinObrasAbiertas({
  obras,
  tx,
  datos,
}: {
  obras: ObrasDelReporte;
  tx: TransaccionTenant;
  datos: EntradaDeCambioDeEstado;
}): Promise<void> {
  if (!esTerminal(datos.estadoNuevo)) return;
  if ((await obras.contarAbiertas(tx, datos.id)) > 0) {
    throw new ReporteConObrasAbiertasError();
  }
}

/**
 * `cambiarEstadoDeReporte`: el orden exacto de design.md seccion 12.
 *
 * No hay caso de uso "marcar duplicado": el vinculo es un parametro mas de
 * la transicion, para que transicion, vinculo y movimiento confirmen o
 * fallen juntos.
 */
export function crearCambiarEstadoDeReporte({
  repositorio,
  movimientos,
  obras,
}: {
  repositorio: Pick<
    RepositorioDeReportes,
    "buscarPorId" | "candidatoAOriginalPorFolio" | "aplicarTransicion"
  >;
  movimientos: Pick<RegistroDeMovimientos, "agregar">;
  obras: ObrasDelReporte;
}) {
  return async function cambiarEstadoDeReporte(
    datos: EntradaDeCambioDeEstado,
    contexto: ContextoActual,
  ): Promise<void> {
    if (!puedeAdministrarReportes(contexto.usuario.rol)) {
      throw new NoAutorizadoError();
    }

    await withTenant(contexto.ayuntamientoId, async (tx) => {
      const actual = await repositorio.buscarPorId(tx, datos.id, {
        bloquear: true,
      });
      if (!actual) throw new NoEncontradoError();

      validarTransicion(actual, datos.estadoNuevo);
      validarMotivo(datos.estadoNuevo, datos.motivoDeRechazo);
      await exigirSinObrasAbiertas({ obras, tx, datos });
      const original = await resolverOriginal({
        repositorio,
        tx,
        reporteId: datos.id,
        motivoDeRechazo: datos.motivoDeRechazo,
        folioDelOriginal: datos.folioDelOriginal,
      });

      await confirmarTransicion({
        repositorio,
        movimientos,
        tx,
        contexto,
        datos,
        estadoAnterior: actual.estado,
        duplicadoDeReporteId: original,
      });

      await publicarActualizacion(tx, contexto.ayuntamientoId, {
        tipo: "reporte",
        id: datos.id,
        cambio: "estado",
      });
    });
  };
}

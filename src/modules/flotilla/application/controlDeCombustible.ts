import type { ContextoActual } from "@/shared/auth/contexto";
import { puedeAdministrarFlotilla, puedeEscribir } from "@/shared/auth/roles";
import { NoEncontradoError } from "@/shared/lib/errores";
import { withTenant } from "@/shared/tenancy/withTenant";
import {
  type CargaId,
  promedio,
  rendimientoDeCargas,
  VehiculoDeBajaError,
  type VehiculoId,
  validarCarga,
} from "../domain";
import {
  type Autoria,
  autoriaDe,
  escribir,
  escribirComo,
  exigirPermiso,
} from "./escritura";
import { revisarFotos } from "./fotos";
import type {
  CargaGuardada,
  CargaListada,
  DatosDeCarga,
  FiltrosDeCargas,
  LectorDeCargas,
  RepositorioDeCargas,
} from "./puertosDeCombustible";
import type { GuardadoDeFotos } from "./puertosDeFotos";

/** Las dos fotos de una carga, opcionales en la captura del palacio. */
type FotosDeCarga = {
  fotoDelOdometro?: Uint8Array | undefined;
  fotoDelTicket?: Uint8Array | undefined;
};

/** Cuantas cargas pinta el listado; las demas se alcanzan con los filtros. */
export const LIMITE_DE_CARGAS = 200;
const CARGAS_EN_LA_FICHA = 10;

/**
 * El rendimiento de una carga depende de la anterior de su unidad, asi que
 * se calcula sobre la serie completa de cada unidad y el rango de dias se
 * aplica despues: la primera carga del rango conserva su rendimiento.
 */
function conRendimiento(cargas: readonly CargaGuardada[]): CargaListada[] {
  const porUnidad = new Map<string, CargaGuardada[]>();
  for (const carga of cargas) {
    porUnidad.set(carga.vehiculoId, [
      ...(porUnidad.get(carga.vehiculoId) ?? []),
      carga,
    ]);
  }
  const listadas = [...porUnidad.values()].flatMap((serie) => {
    const rendimientos = rendimientoDeCargas(serie);
    return serie.map((carga, i) => ({
      ...carga,
      rendimiento: rendimientos[i]?.rendimiento ?? null,
      bajoPromedio: rendimientos[i]?.bajoPromedio ?? false,
    }));
  });
  return listadas.sort((a, b) => b.cargadaEn.getTime() - a.cargadaEn.getTime());
}

const enRango =
  ({ desde, hasta }: FiltrosDeCargas) =>
  (carga: CargaGuardada) =>
    (!desde || carga.diaDeCarga >= desde) &&
    (!hasta || carga.diaDeCarga <= hasta);

function promedioDeRendimiento(cargas: readonly CargaListada[]) {
  const valores = cargas.flatMap((c) =>
    c.rendimiento === null ? [] : [c.rendimiento],
  );
  return valores.length === 0 ? null : promedio(valores);
}

/**
 * Cargas de combustible. Las captura el mostrador (`puedeEscribir`), igual
 * que los viajes: quien entrega el vale anota la carga. La hora la pone la
 * base al guardar.
 */
export function crearControlDeCombustible({
  repositorio,
  lector,
  guardarFotos,
}: {
  repositorio: RepositorioDeCargas;
  lector: LectorDeCargas;
  guardarFotos: GuardadoDeFotos;
}) {
  async function registrarComo(
    autoria: Autoria,
    { fotoDelOdometro, fotoDelTicket, ...datos }: DatosDeCarga & FotosDeCarga,
    accion = "CARGA_DE_COMBUSTIBLE",
  ) {
    const fotos = revisarFotos({
      ODOMETRO_DE_CARGA: fotoDelOdometro,
      TICKET_DE_CARGA: fotoDelTicket,
    });
    return escribirComo(autoria, {
      accion,
      entidad: "cargas_de_combustible",
      trabajo: async (tx) => {
        const unidad = await repositorio.unidadParaCarga(tx, datos.vehiculoId);
        if (!unidad) throw new NoEncontradoError();
        if (unidad.deBaja) throw new VehiculoDeBajaError();
        validarCarga({ ultimoKm: unidad.ultimoKm, km: datos.km });
        const cargaId = await repositorio.crear(tx, {
          ...datos,
          ayuntamientoId: autoria.ayuntamientoId,
          registradoPor: autoria.registradoPor,
        });
        await guardarFotos(tx, {
          ayuntamientoId: autoria.ayuntamientoId,
          destino: { cargaId },
          fotos,
        });
        return cargaId;
      },
    });
  }

  return {
    registrar: async (
      datos: DatosDeCarga & FotosDeCarga,
      contexto: ContextoActual,
    ) => {
      exigirPermiso(contexto, puedeEscribir);
      return registrarComo(autoriaDe(contexto), datos);
    },

    registrarComo,

    /**
     * Una carga no se corrige: se anula y se captura otra. Asi queda la
     * evidencia de lo que se anoto primero, y un km mal capturado deja de
     * contar para el ultimo km de la unidad.
     */
    anular: (id: CargaId, contexto: ContextoActual) =>
      escribir(contexto, {
        permiso: puedeAdministrarFlotilla,
        accion: "ANULACION_DE_CARGA",
        entidad: "cargas_de_combustible",
        trabajo: async (tx) => {
          if (!(await repositorio.anular(tx, id, contexto.usuario.id))) {
            throw new NoEncontradoError();
          }
          return id;
        },
      }),

    listar: async (filtros: FiltrosDeCargas, contexto: ContextoActual) => {
      const cargas = await withTenant(contexto.ayuntamientoId, (tx) =>
        lector.listar(tx, { vehiculoId: filtros.vehiculoId }),
      );
      return conRendimiento(cargas)
        .filter(enRango(filtros))
        .slice(0, LIMITE_DE_CARGAS);
    },

    deVehiculo: async (vehiculoId: VehiculoId, contexto: ContextoActual) => {
      const cargas = conRendimiento(
        await withTenant(contexto.ayuntamientoId, (tx) =>
          lector.listar(tx, { vehiculoId }),
        ),
      );
      return {
        rendimientoPromedio: promedioDeRendimiento(cargas),
        cargas: cargas.slice(0, CARGAS_EN_LA_FICHA),
      };
    },
  };
}

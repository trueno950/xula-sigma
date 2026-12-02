import type { AyuntamientoId } from "@/shared/tenancy/ayuntamientoId";
import type { TransaccionTenant } from "@/shared/tenancy/withTenant";
import type {
  ChoferId,
  MotivoDeViaje,
  TipoDeVehiculo,
  VehiculoId,
  ViajeId,
} from "../domain";

export type DatosDeVehiculo = {
  numeroEconomico: string;
  placas: string;
  descripcion: string;
  tipo: TipoDeVehiculo;
  odometroInicial: number;
};

/**
 * Lo que se corrige de una unidad. El odometro inicial no: es el punto del
 * que parte cada viaje, y cambiarlo despues moveria el ultimo km conocido.
 */
export type CorreccionDeVehiculo = Omit<DatosDeVehiculo, "odometroInicial">;

export type VehiculoGuardado = DatosDeVehiculo & {
  id: VehiculoId;
  bajaEn: Date | null;
  /** El odometro inicial o la llegada mas alta de sus viajes. */
  ultimoKm: number;
  /** Si tiene un viaje sin regreso: no se puede dar de baja ni volver a salir. */
  enViaje: boolean;
};

/** Quien captura: un usuario del panel o un chofer desde el QR de la unidad. */
export type Capturista = { usuarioId: string } | { choferId: ChoferId };

export type DatosDeChofer = {
  nombre: string;
  /** Fecha civil `YYYY-MM-DD`, o `null` si no se capturo. */
  licenciaVence: string | null;
};

export type ChoferGuardado = DatosDeChofer & {
  id: ChoferId;
  bajaEn: Date | null;
  /** Si puede capturar desde el celular. El hash nunca sale del repositorio. */
  tienePin: boolean;
};

/** Lo que pasa al pedir la baja de un vehiculo activo. */
export type ResultadoDeBaja = "dado-de-baja" | "no-encontrado" | "en-viaje";

export type RepositorioDeVehiculos = {
  /** Lanza `NumeroEconomicoDuplicadoError` si choca con otro activo. */
  crear(
    tx: TransaccionTenant,
    datos: DatosDeVehiculo & { ayuntamientoId: AyuntamientoId },
  ): Promise<VehiculoId>;
  darDeBaja(tx: TransaccionTenant, id: VehiculoId): Promise<ResultadoDeBaja>;
  /**
   * `false` si no esta activo en el municipio. Lanza
   * `NumeroEconomicoDuplicadoError` si el numero nuevo choca con otro activo.
   */
  corregir(
    tx: TransaccionTenant,
    id: VehiculoId,
    datos: CorreccionDeVehiculo,
  ): Promise<boolean>;
  listar(tx: TransaccionTenant): Promise<readonly VehiculoGuardado[]>;
};

export type RepositorioDeChoferes = {
  crear(
    tx: TransaccionTenant,
    datos: DatosDeChofer & { ayuntamientoId: AyuntamientoId },
  ): Promise<ChoferId>;
  /** `false` si no existe en el municipio o ya estaba de baja. */
  darDeBaja(tx: TransaccionTenant, id: ChoferId): Promise<boolean>;
  /** `false` si no esta activo en el municipio. */
  corregir(
    tx: TransaccionTenant,
    id: ChoferId,
    datos: DatosDeChofer,
  ): Promise<boolean>;
  /** `false` si no esta activo en el municipio. */
  asignarPin(
    tx: TransaccionTenant,
    id: ChoferId,
    digest: string,
  ): Promise<boolean>;
  porId(tx: TransaccionTenant, id: ChoferId): Promise<ChoferGuardado | null>;
  listar(tx: TransaccionTenant): Promise<readonly ChoferGuardado[]>;
};

/** Hashea un PIN ya validado. Lo implementa `shared/auth`. */
export type HasheoDePin = (pin: string) => Promise<string>;

/** Lo que la salida necesita saber de la unidad, leido con la fila bloqueada. */
export type UnidadParaSalida = {
  deBaja: boolean;
  enViaje: boolean;
  ultimoKm: number;
};

export type DatosDeSalida = {
  vehiculoId: VehiculoId;
  choferId: ChoferId;
  motivo: MotivoDeViaje;
  destino: string;
  kmSalida: number;
};

export type ViajeParaRegreso = { kmSalida: number; cerrado: boolean };

export type RepositorioDeViajes = {
  /** Bloquea la fila del vehiculo: ordena la salida contra otra salida o una baja. */
  unidadParaSalida(
    tx: TransaccionTenant,
    id: VehiculoId,
  ): Promise<UnidadParaSalida | null>;
  /** `null` si el chofer no es del municipio. */
  choferEstaActivo(
    tx: TransaccionTenant,
    id: ChoferId,
  ): Promise<boolean | null>;
  crear(
    tx: TransaccionTenant,
    datos: DatosDeSalida & {
      ayuntamientoId: AyuntamientoId;
      registradoPor: Capturista;
    },
  ): Promise<ViajeId>;
  /** Bloquea la fila del viaje: dos regresos a la vez no lo cierran dos veces. */
  paraRegreso(
    tx: TransaccionTenant,
    id: ViajeId,
  ): Promise<ViajeParaRegreso | null>;
  cerrar(
    tx: TransaccionTenant,
    id: ViajeId,
    regreso: { kmLlegada: number; registradoPor: Capturista },
  ): Promise<void>;
};

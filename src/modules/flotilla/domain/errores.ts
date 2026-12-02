/** Un vehiculo no tiene dos viajes abiertos: su odometro tendria dos lecturas. */
export class ViajeAbiertoError extends Error {
  constructor() {
    super("El vehiculo ya tiene un viaje sin regreso.");
    this.name = "ViajeAbiertoError";
  }
}

export class ViajeCerradoError extends Error {
  constructor() {
    super("El viaje ya tiene registrado su regreso.");
    this.name = "ViajeCerradoError";
  }
}

export class VehiculoDeBajaError extends Error {
  constructor() {
    super("El vehiculo esta dado de baja.");
    this.name = "VehiculoDeBajaError";
  }
}

export class ChoferDeBajaError extends Error {
  constructor() {
    super("El chofer esta dado de baja.");
    this.name = "ChoferDeBajaError";
  }
}

/** Dos vehiculos activos del mismo municipio no comparten numero economico. */
export class NumeroEconomicoDuplicadoError extends Error {
  constructor() {
    super("Ya hay un vehiculo activo con ese numero economico.");
    this.name = "NumeroEconomicoDuplicadoError";
  }
}

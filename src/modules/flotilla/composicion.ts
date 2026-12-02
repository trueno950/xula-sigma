import {
  crearBitacoraDeViajes,
  crearConsultasDeViajes,
  crearControlDeCombustible,
  crearGestionDeChoferes,
  crearGestionDeVehiculos,
} from "./application";
import {
  lectorDeCargasSql,
  lectorDeViajesSql,
  repositorioDeCargasSql,
  repositorioDeChoferesSql,
  repositorioDeVehiculosSql,
  repositorioDeViajesSql,
} from "./infrastructure";

export const gestionDeVehiculos = crearGestionDeVehiculos(
  repositorioDeVehiculosSql,
);
export const gestionDeChoferes = crearGestionDeChoferes(
  repositorioDeChoferesSql,
);
export const bitacoraDeViajes = crearBitacoraDeViajes(repositorioDeViajesSql);
export const consultasDeViajes = crearConsultasDeViajes(lectorDeViajesSql);
export const controlDeCombustible = crearControlDeCombustible({
  repositorio: repositorioDeCargasSql,
  lector: lectorDeCargasSql,
});

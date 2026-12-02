import {
  crearBitacoraDeViajes,
  crearConsultasDeViajes,
  crearGestionDeChoferes,
  crearGestionDeVehiculos,
} from "./application";
import {
  lectorDeViajesSql,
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

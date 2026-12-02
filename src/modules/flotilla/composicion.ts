import { crearGestionDeChoferes, crearGestionDeVehiculos } from "./application";
import {
  repositorioDeChoferesSql,
  repositorioDeVehiculosSql,
} from "./infrastructure";

export const gestionDeVehiculos = crearGestionDeVehiculos(
  repositorioDeVehiculosSql,
);
export const gestionDeChoferes = crearGestionDeChoferes(
  repositorioDeChoferesSql,
);

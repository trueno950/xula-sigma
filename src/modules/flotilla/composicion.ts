import { almacenDeArchivos } from "@/shared/almacen";
import { hashDePin } from "@/shared/auth/pinDeChofer";
import {
  crearBitacoraDeViajes,
  crearConsultasDeViajes,
  crearControlDeCombustible,
  crearFotosDeFlotilla,
  crearGestionDeChoferes,
  crearGestionDeVehiculos,
} from "./application";
import {
  lectorDeCargasSql,
  lectorDeViajesSql,
  repositorioDeCargasSql,
  repositorioDeChoferesSql,
  repositorioDeFotosSql,
  repositorioDeVehiculosSql,
  repositorioDeViajesSql,
} from "./infrastructure";

/** El almacen se elige una vez, al cargar: R2 o, en E2E, uno en memoria. */
export const fotosDeFlotilla = crearFotosDeFlotilla({
  almacen: almacenDeArchivos(),
  repositorio: repositorioDeFotosSql,
});

export const gestionDeVehiculos = crearGestionDeVehiculos(
  repositorioDeVehiculosSql,
);
export const gestionDeChoferes = crearGestionDeChoferes(
  repositorioDeChoferesSql,
  hashDePin,
);
export const bitacoraDeViajes = crearBitacoraDeViajes(
  repositorioDeViajesSql,
  fotosDeFlotilla.guardar,
);
export const consultasDeViajes = crearConsultasDeViajes(lectorDeViajesSql);
export const controlDeCombustible = crearControlDeCombustible({
  repositorio: repositorioDeCargasSql,
  lector: lectorDeCargasSql,
  guardarFotos: fotosDeFlotilla.guardar,
});

declare const marca: unique symbol;

export type VehiculoId = string & { readonly [marca]: "VehiculoId" };
export type ChoferId = string & { readonly [marca]: "ChoferId" };
export type ViajeId = string & { readonly [marca]: "ViajeId" };
export type CargaId = string & { readonly [marca]: "CargaId" };
export type FotoId = string & { readonly [marca]: "FotoId" };

const PATRON_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const comoId =
  <T extends string>(nombre: string) =>
  (valor: string): T => {
    if (!PATRON_UUID.test(valor)) {
      throw new Error(`${nombre} invalido: se esperaba un UUID.`);
    }
    return valor as T;
  };

export const comoVehiculoId = comoId<VehiculoId>("VehiculoId");
export const comoChoferId = comoId<ChoferId>("ChoferId");
export const comoViajeId = comoId<ViajeId>("ViajeId");
export const comoCargaId = comoId<CargaId>("CargaId");
export const comoFotoId = comoId<FotoId>("FotoId");

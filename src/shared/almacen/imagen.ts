/**
 * Lo que una foto de celular tiene que cumplir para guardarse. El tipo sale
 * de la firma de los primeros bytes y no del nombre ni del `type` que manda
 * el navegador, que el cliente escribe a su gusto.
 *
 * 8 MB alcanza para la foto de una camara de celular sin reducir (3 a 6 MB
 * tipicos); el proxy de Next corta el cuerpo en 10 MB
 * (`proxyClientMaxBodySize`, 16.3.1), y por eso una captura que lleva dos
 * fotos depende de que el navegador las reduzca antes de enviarlas.
 */
export const BYTES_MAXIMOS_DE_FOTO = 8 * 1024 * 1024;

export type TipoDeFoto = "image/jpeg" | "image/png";

export type RevisionDeFoto =
  | { ok: true; tipo: TipoDeFoto; extension: "jpg" | "png" }
  | { ok: false; motivo: "VACIA" | "DEMASIADO_GRANDE" | "NO_ES_IMAGEN" };

const FIRMA_JPEG = [0xff, 0xd8, 0xff];
const FIRMA_PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const empiezaCon = (bytes: Uint8Array, firma: readonly number[]) =>
  firma.every((byte, indice) => bytes[indice] === byte);

export function revisarFoto(bytes: Uint8Array): RevisionDeFoto {
  if (bytes.length === 0) return { ok: false, motivo: "VACIA" };
  if (bytes.length > BYTES_MAXIMOS_DE_FOTO) {
    return { ok: false, motivo: "DEMASIADO_GRANDE" };
  }
  if (empiezaCon(bytes, FIRMA_JPEG)) {
    return { ok: true, tipo: "image/jpeg", extension: "jpg" };
  }
  if (empiezaCon(bytes, FIRMA_PNG)) {
    return { ok: true, tipo: "image/png", extension: "png" };
  }
  return { ok: false, motivo: "NO_ES_IMAGEN" };
}

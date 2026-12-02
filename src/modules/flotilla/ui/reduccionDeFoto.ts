/**
 * El lado mayor de la foto que sale del navegador. Un odometro y un ticket
 * se leen de sobra a 1600 px, y la foto pasa de 3-6 MB a unos 300 KB: entra
 * con señal debil y dos fotos caben en el limite del cuerpo de la peticion.
 */
export const LADO_MAYOR = 1600;
const CALIDAD_JPEG = 0.8;

type Medida = { ancho: number; alto: number };

export function medidaReducida({ ancho, alto }: Medida): Medida {
  const escala = Math.min(1, LADO_MAYOR / Math.max(ancho, alto));
  return { ancho: Math.round(ancho * escala), alto: Math.round(alto * escala) };
}

/**
 * La foto reducida a JPEG, o `null` si el navegador no pudo decodificarla:
 * entonces se envia la original y el servidor decide.
 */
export async function reducirFoto(archivo: File): Promise<File | null> {
  try {
    const imagen = await createImageBitmap(archivo);
    const { ancho, alto } = medidaReducida({
      ancho: imagen.width,
      alto: imagen.height,
    });
    const lienzo = new OffscreenCanvas(ancho, alto);
    lienzo.getContext("2d")?.drawImage(imagen, 0, 0, ancho, alto);
    imagen.close();
    const blob = await lienzo.convertToBlob({
      type: "image/jpeg",
      quality: CALIDAD_JPEG,
    });
    return new File([blob], "foto.jpg", { type: "image/jpeg" });
  } catch {
    return null;
  }
}

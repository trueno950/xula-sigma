import { create } from "qrcode";

/**
 * El QR como un solo trazo SVG, un cuadro por modulo oscuro. Asi la pagina lo
 * pinta como marcado del servidor, sin imagen ni HTML inyectado, y se
 * imprime nitido a cualquier tamaño.
 */
export function trazoDeQr(texto: string): { lado: number; trazo: string } {
  const { modules } = create(texto, { errorCorrectionLevel: "M" });
  const cuadros: string[] = [];
  for (let fila = 0; fila < modules.size; fila++) {
    for (let columna = 0; columna < modules.size; columna++) {
      if (modules.get(fila, columna))
        cuadros.push(`M${columna} ${fila}h1v1h-1z`);
    }
  }
  return { lado: modules.size, trazo: cuadros.join("") };
}

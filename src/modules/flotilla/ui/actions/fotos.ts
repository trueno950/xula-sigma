/**
 * Los bytes del campo de archivo `campo`, o `undefined` si quedo vacio: un
 * `<input type="file">` sin eleccion igual viaja, como un archivo de cero
 * bytes y sin nombre, y eso es "sin foto", no una foto rota.
 */
export async function fotoDe(
  formData: FormData,
  campo: string,
): Promise<Uint8Array | undefined> {
  const valor = formData.get(campo);
  if (!(valor instanceof File) || valor.size === 0) return undefined;
  return new Uint8Array(await valor.arrayBuffer());
}

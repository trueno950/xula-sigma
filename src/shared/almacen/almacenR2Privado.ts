import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { esClaveDelTenant } from "./claveDeArchivo";
import { clienteR2, configuracionR2 } from "./clienteR2";
import type { AlmacenDeArchivos } from "./puertos";

/**
 * Mismo bucket que el escudo. El bucket tiene dominio publico, asi que un
 * objeto se podria bajar sabiendo su clave; la clave lleva un uuid aleatorio
 * y nunca sale del servidor, que entrega los bytes por su propia ruta. Un
 * bucket aparte sin dominio publico cerraria eso del todo, a cambio de otra
 * variable de entorno por despliegue.
 */
export const almacenR2Privado: AlmacenDeArchivos = {
  async guardar(clave, bytes, tipo) {
    const config = configuracionR2();
    await clienteR2(config).send(
      new PutObjectCommand({
        Bucket: config.bucket,
        Key: clave,
        Body: bytes,
        ContentType: tipo,
      }),
    );
    return clave;
  },

  async leer(ayuntamientoId, clave) {
    if (!esClaveDelTenant(ayuntamientoId, clave)) {
      throw new Error("El archivo no pertenece a este ayuntamiento.");
    }
    const config = configuracionR2();
    const objeto = await clienteR2(config).send(
      new GetObjectCommand({ Bucket: config.bucket, Key: clave }),
    );
    const bytes = await objeto.Body?.transformToByteArray();
    if (!bytes)
      throw new Error("El almacenamiento devolvio un archivo sin bytes.");
    return bytes;
  },
};

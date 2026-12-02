import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import {
  clienteR2 as clienteDe,
  configuracionR2 as configuracion,
} from "@/shared/almacen/clienteR2";
import type { AlmacenDeAssets, LectorDeAssets } from "../application/puertos";
import { claveTenantDesdeUrl } from "../domain/claveDesdeUrl";

/**
 * Adaptador contra R2 del escudo. Comparte la conexion con los archivos
 * privados (`shared/almacen/clienteR2.ts`); `@aws-sdk/client-s3` solo se
 * importa desde aca y desde `shared/almacen`, lo confina la regla
 * `s3-solo-desde-el-almacen-de-assets` de `.dependency-cruiser.cjs`.
 *
 * Las `R2_*` se leen y se validan de forma perezosa, dentro de la primera
 * llamada, y no al importar el modulo. **Diverge a proposito** de
 * `withTenant.ts`, `ritmo.ts` e `instancia.ts`, que lanzan al tope del
 * archivo: esas tres estan en el camino de cada peticion, y un `throw` ahi
 * tumba `next build` sin remedio. `R2_*` esta en el camino de una sola
 * pantalla — sin ellas la aplicacion arranca igual, y solo el primer
 * intento de subida falla.
 */

/**
 * El PUT y el DELETE efectivos contra R2, y que `R2_PUBLIC_URL/{clave}`
 * responda 200, no tienen test unitario: necesitan credenciales reales
 * contra un bucket real, y no hay credenciales de R2 en CI — son la tarea
 * manual documentada en design.md seccion 3. La logica que decide SI un
 * DELETE procede si tiene: `claveTenantDesdeUrl` es pura y esta cubierta en
 * `domain/claveDesdeUrl.test.ts`, y este archivo la ejercita con el cliente
 * de R2 mockeado en `almacenR2.test.ts`.
 */
export const almacenR2: AlmacenDeAssets = {
  async guardar(clave, bytes) {
    const config = configuracion();

    await clienteDe(config).send(
      new PutObjectCommand({
        Bucket: config.bucket,
        Key: clave,
        Body: bytes,
        // El bucket es de un solo proposito y el dominio solo acepta PNG
        // (decision 3 de proposal.md): no hay negociacion de tipo aca.
        ContentType: "image/png",
      }),
    );

    return `${config.urlPublica}/${clave}`;
  },

  async borrar(ayuntamientoId, url) {
    const config = configuracion();
    const clave = claveTenantDesdeUrl(config.urlPublica, ayuntamientoId, url);

    if (!clave) return;

    await clienteDe(config).send(
      new DeleteObjectCommand({
        Bucket: config.bucket,
        Key: clave,
      }),
    );
  },
};

/**
 * Leer un asset ya guardado, para la exportacion de `exportacion-de-datos`
 * (S4: el escudo va dentro del ZIP).
 *
 * El GET efectivo contra R2 tampoco tiene test aqui, por la misma razon que
 * el PUT y el DELETE (`design.md` seccion 3): no hay credenciales en CI. Lo
 * que si se prueba —`almacenR2.test.ts`, con `S3Client` mockeado— es que la
 * clave sale de `claveTenantDesdeUrl` y que una URL ajena no llega al
 * almacenamiento. La lectura real sale por el E2E de la descarga.
 */
export const lectorR2: LectorDeAssets = {
  async leer(ayuntamientoId, url) {
    const config = configuracion();
    const clave = claveTenantDesdeUrl(config.urlPublica, ayuntamientoId, url);

    if (!clave) {
      throw new Error(
        "El escudo guardado no pertenece al almacenamiento de este ayuntamiento.",
      );
    }

    const objeto = await clienteDe(config).send(
      new GetObjectCommand({ Bucket: config.bucket, Key: clave }),
    );
    const bytes = await objeto.Body?.transformToByteArray();

    if (!bytes)
      throw new Error("El almacenamiento devolvio un escudo sin bytes.");

    return bytes;
  },
};

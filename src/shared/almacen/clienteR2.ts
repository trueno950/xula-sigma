import { S3Client } from "@aws-sdk/client-s3";

/**
 * La conexion a R2 que comparten el escudo de `marca` y los archivos
 * privados. Las `R2_*` se leen en la primera llamada y no al importar: el
 * porque esta en `modules/marca/infrastructure/almacenR2.ts`.
 */
export type ConfiguracionR2 = {
  endpoint: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  urlPublica: string;
};

let clienteCache: S3Client | undefined;
let configuracionCache: ConfiguracionR2 | undefined;

export function configuracionR2(): ConfiguracionR2 {
  if (configuracionCache) return configuracionCache;

  const endpoint = process.env.R2_ENDPOINT;
  const bucket = process.env.R2_BUCKET;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const urlPublica = process.env.R2_PUBLIC_URL;

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey || !urlPublica) {
    throw new Error(
      "Falta configuracion de R2 (R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, " +
        "R2_SECRET_ACCESS_KEY o R2_PUBLIC_URL). Ver .env.example.",
    );
  }

  configuracionCache = {
    endpoint,
    bucket,
    accessKeyId,
    secretAccessKey,
    urlPublica,
  };
  return configuracionCache;
}

export function clienteR2(config: ConfiguracionR2): S3Client {
  clienteCache ??= new S3Client({
    region: "auto",
    endpoint: config.endpoint,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
  return clienteCache;
}

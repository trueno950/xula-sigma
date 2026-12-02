import { beforeEach, describe, expect, it, vi } from "vitest";

const enviar = vi.fn();
vi.mock("@aws-sdk/client-s3", () => {
  class Comando {
    constructor(readonly input: unknown) {}
  }
  class S3Client {
    send = enviar;
  }
  return {
    S3Client,
    PutObjectCommand: class Put extends Comando {},
    GetObjectCommand: class Get extends Comando {},
    DeleteObjectCommand: class Delete extends Comando {},
  };
});

const MOTUL = "11111111-1111-4111-8111-111111111111";
const ENV_R2 = {
  R2_ENDPOINT: "https://cuenta.r2.cloudflarestorage.com",
  R2_BUCKET: "xula-assets",
  R2_ACCESS_KEY_ID: "clave-de-prueba",
  R2_SECRET_ACCESS_KEY: "secreto-de-prueba",
  R2_PUBLIC_URL: "https://assets.xulasigma.mx",
};

beforeEach(() => {
  vi.resetModules();
  enviar.mockReset();
  for (const [nombre, valor] of Object.entries(ENV_R2))
    vi.stubEnv(nombre, valor);
});

describe("almacenR2Privado", () => {
  it("guarda con el tipo de la foto y devuelve la clave, no una URL publica", async () => {
    const { almacenR2Privado } = await import("./almacenR2Privado");
    enviar.mockResolvedValue({});

    const clave = `${MOTUL}/flotilla/a.jpg`;
    await expect(
      almacenR2Privado.guardar(clave, new Uint8Array([1]), "image/jpeg"),
    ).resolves.toBe(clave);
    expect(enviar.mock.calls[0]?.[0].input).toMatchObject({
      Bucket: "xula-assets",
      Key: clave,
      ContentType: "image/jpeg",
    });
  });

  it("lee los bytes de una clave del propio municipio", async () => {
    const { almacenR2Privado } = await import("./almacenR2Privado");
    enviar.mockResolvedValue({
      Body: { transformToByteArray: async () => new Uint8Array([7, 8]) },
    });

    await expect(
      almacenR2Privado.leer(MOTUL, `${MOTUL}/flotilla/a.jpg`),
    ).resolves.toEqual(new Uint8Array([7, 8]));
  });

  it("no pide al almacen la clave de otro municipio", async () => {
    const { almacenR2Privado } = await import("./almacenR2Privado");

    await expect(
      almacenR2Privado.leer(
        MOTUL,
        "22222222-2222-4222-8222-222222222222/flotilla/a.jpg",
      ),
    ).rejects.toThrow();
    expect(enviar).not.toHaveBeenCalled();
  });

  it("sin configuracion de R2 falla al usarse, no al importarse", async () => {
    vi.stubEnv("R2_ENDPOINT", "");
    const { almacenR2Privado } = await import("./almacenR2Privado");

    await expect(
      almacenR2Privado.guardar(
        `${MOTUL}/flotilla/a.jpg`,
        new Uint8Array([1]),
        "image/jpeg",
      ),
    ).rejects.toThrow(/R2_ENDPOINT/);
  });
});

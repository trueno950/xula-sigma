import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  limpiar,
  motul,
  owner,
  sembrar,
  ticul,
} from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion, withTenant } from "@/shared/tenancy/withTenant";
import { intentosAcceso } from "./intentosAcceso";
import { limitarFallos } from "./limitarRitmo";
import { LIMITES, RitmoExcedidoError } from "./ritmo";

/**
 * El limite del PIN del chofer (S4 de `captura-de-chofer`): cuenta solo los
 * intentos equivocados. Un chofer que captura salida, carga y regreso en la
 * misma media hora no gasta la ventana.
 */

const CHOFER = "77777777-7777-4777-8777-777777777777";
const ventanas = [
  { tipo: "chofer" as const, valor: CHOFER },
  { tipo: "ip" as const, valor: "189.203.10.7" },
];
const fallar = () => limitarFallos(motul, ventanas, async () => false);
const acertar = vi.fn(async () => true);

beforeAll(sembrar);

afterEach(async () => {
  await withTenant(motul, (tx) => tx.delete(intentosAcceso));
  await withTenant(ticul, (tx) => tx.delete(intentosAcceso));
  acertar.mockClear();
});

afterAll(async () => {
  await limpiar();
  await owner.end();
  await cerrarConexion();
});

describe("limitarFallos", () => {
  it("los aciertos no gastan la ventana", async () => {
    for (let i = 0; i < LIMITES.chofer + 2; i += 1) {
      expect(await limitarFallos(motul, ventanas, acertar)).toBe(true);
    }
  });

  it("tras cinco fallos del chofer, ni siquiera se verifica el siguiente", async () => {
    for (let i = 0; i < LIMITES.chofer; i += 1) {
      expect(await fallar()).toBe(false);
    }

    await expect(limitarFallos(motul, ventanas, acertar)).rejects.toThrow(
      RitmoExcedidoError,
    );
    expect(acertar).not.toHaveBeenCalled();
  });

  it("los fallos de un municipio no cuentan en otro", async () => {
    for (let i = 0; i < LIMITES.chofer; i += 1) await fallar();

    expect(await limitarFallos(ticul, ventanas, acertar)).toBe(true);
  });
});

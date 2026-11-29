import { describe, expect, it } from "vitest";
import { fechaCivilEnMerida } from "./fecha";

/** El mismo corte de dia que `hoyEnMerida` (ver `fecha.test.ts`), sobre un instante dado. */
describe("fechaCivilEnMerida", () => {
  it.each([
    ["2019-03-03T00:00:00.000Z", "2019-03-02"],
    ["2019-03-03T06:00:00.000Z", "2019-03-03"],
  ])("el instante %s es el dia civil %s en Merida", (instante, dia) => {
    expect(fechaCivilEnMerida(new Date(instante))).toBe(dia);
  });
});

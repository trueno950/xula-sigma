import { describe, expect, it } from "vitest";
import { claveDeArchivo, esClaveDelTenant } from "./claveDeArchivo";

const MOTUL = "11111111-1111-4111-8111-111111111111";

describe("claveDeArchivo", () => {
  it("cuelga del municipio y de la carpeta, con la extension del tipo", () => {
    expect(
      claveDeArchivo({
        ayuntamientoId: MOTUL,
        carpeta: "flotilla",
        id: "abc",
        extension: "jpg",
      }),
    ).toBe(`${MOTUL}/flotilla/abc.jpg`);
  });
});

describe("esClaveDelTenant", () => {
  it("acepta una clave del propio municipio", () => {
    expect(esClaveDelTenant(MOTUL, `${MOTUL}/flotilla/abc.jpg`)).toBe(true);
  });

  it("rechaza la de otro municipio, aunque compartan el comienzo del texto", () => {
    expect(esClaveDelTenant(MOTUL, `${MOTUL}2/flotilla/abc.jpg`)).toBe(false);
  });

  it("rechaza una clave que sale de su carpeta con ..", () => {
    expect(esClaveDelTenant(MOTUL, `${MOTUL}/../otro/abc.jpg`)).toBe(false);
  });
});

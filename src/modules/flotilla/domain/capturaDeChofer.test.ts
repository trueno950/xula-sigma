import { describe, expect, it } from "vitest";
import { nombresCortos } from "./capturaDeChofer";

const chofer = (id: string, nombre: string) => ({ id, nombre });

describe("nombres cortos de la pantalla del chofer", () => {
  it("nombre de pila e inicial del primer apellido", () => {
    expect(
      nombresCortos([
        chofer("a", "Jorge Canché Pech"),
        chofer("b", "Wilberth Dzul May"),
      ]),
    ).toEqual([
      { id: "a", nombreCorto: "Jorge C." },
      { id: "b", nombreCorto: "Wilberth D." },
    ]);
  });

  it("si dos quedan iguales, agrega las iniciales que hagan falta", () => {
    expect(
      nombresCortos([
        chofer("a", "Jorge Canché Pech"),
        chofer("b", "Jorge Chan May"),
        chofer("c", "Ana"),
      ]).map((c) => c.nombreCorto),
    ).toEqual(["Ana", "Jorge C. M.", "Jorge C. P."]);
  });

  it("los ordena por nombre corto", () => {
    expect(
      nombresCortos([
        chofer("b", "Wilberth Dzul"),
        chofer("a", "Ángel Pech"),
      ]).map((c) => c.id),
    ).toEqual(["a", "b"]);
  });
});

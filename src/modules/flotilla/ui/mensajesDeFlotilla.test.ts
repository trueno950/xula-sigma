import { describe, expect, it, vi } from "vitest";
import { NoAutorizadoError, NoEncontradoError } from "@/shared/lib/errores";
import {
  KmDeSalidaMenorError,
  NumeroEconomicoDuplicadoError,
  VehiculoDeBajaError,
  ViajeAbiertoError,
} from "../domain";
import {
  codigoDeError,
  mensajeDeConfirmacion,
  mensajeDeError,
} from "./mensajesDeFlotilla";

describe("mensajes de flotilla", () => {
  it.each([
    [new NoAutorizadoError(), "sin-permiso"],
    [new NoEncontradoError(), "no-encontrado"],
    [new NumeroEconomicoDuplicadoError(), "numero-duplicado"],
    [new ViajeAbiertoError(), "en-viaje"],
    [new VehiculoDeBajaError(), "vehiculo-de-baja"],
    [new KmDeSalidaMenorError(1200), "km-de-salida-menor"],
  ] as const)("traduce %o al codigo %s", (error, codigo) => {
    expect(codigoDeError(error)).toBe(codigo);
  });

  it("un error inesperado es el generico y se registra sin su texto", () => {
    const registro = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(codigoDeError(new Error("conexion rota"))).toBe("generico");
    expect(registro).toHaveBeenCalled();
    registro.mockRestore();
  });

  it("solo pinta los codigos del catalogo", () => {
    expect(mensajeDeError("numero-duplicado")).toContain("número económico");
    expect(mensajeDeError("<script>")).toBeNull();
    expect(mensajeDeError(undefined)).toBeNull();
    expect(mensajeDeConfirmacion("vehiculo-registrado")).toBe(
      "Vehículo registrado.",
    );
    expect(mensajeDeConfirmacion("otra-cosa")).toBeNull();
  });
});

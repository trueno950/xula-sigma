import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ChoferGuardado } from "../application";

vi.mock("./actions/asignarPinAction", () => ({ asignarPinAction: vi.fn() }));
const { FormularioDePinDeChofer } = await import("./FormularioDePinDeChofer");

const chofer = (tienePin: boolean): ChoferGuardado =>
  ({
    id: "33333333-3333-4333-8333-333333333333",
    nombre: "Jorge Canché Pech",
    licenciaVence: null,
    bajaEn: null,
    tienePin,
  }) as ChoferGuardado;

describe("formulario del PIN", () => {
  it("pide cuatro numeros con teclado numerico y sin validacion del navegador", () => {
    const html = renderToStaticMarkup(
      <FormularioDePinDeChofer chofer={chofer(false)} />,
    );

    expect(html).toContain('name="pin"');
    expect(html).toContain('inputMode="numeric"');
    expect(html).not.toContain("required");
    expect(html).not.toContain("pattern=");
    expect(html).toContain('name="choferId"');
    expect(html).toContain("Todavía no tiene PIN");
  });

  it("con PIN, avisa que uno nuevo reemplaza al anterior", () => {
    const html = renderToStaticMarkup(
      <FormularioDePinDeChofer chofer={chofer(true)} />,
    );

    expect(html).toContain("Ya tiene PIN");
    expect(html).toContain("Cambiar PIN");
  });
});

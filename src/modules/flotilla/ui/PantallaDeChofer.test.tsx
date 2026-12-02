import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { UnidadDelChofer } from "../application";
import type { ChoferId, VehiculoId, ViajeId } from "../domain";

vi.mock("./actions/salidaDelChoferAction", () => ({
  salidaDelChoferAction: vi.fn(),
}));
vi.mock("./actions/regresoDelChoferAction", () => ({
  regresoDelChoferAction: vi.fn(),
}));
vi.mock("./actions/cargaDelChoferAction", () => ({
  cargaDelChoferAction: vi.fn(),
}));
const { PantallaDeChofer } = await import("./PantallaDeChofer");

const VEHICULO = "22222222-2222-4222-8222-222222222222" as VehiculoId;
const unidad = (
  viajeAbierto: UnidadDelChofer["viajeAbierto"],
): UnidadDelChofer => ({
  id: VEHICULO,
  numeroEconomico: "P-01",
  descripcion: "Pipa de agua",
  ultimoKm: 12480,
  viajeAbierto,
});
const choferes = [
  {
    id: "33333333-3333-4333-8333-333333333333" as ChoferId,
    nombreCorto: "Jorge C.",
  },
];

describe("pantalla del chofer", () => {
  it("sin viaje abierto ofrece la salida y la carga, con nombre y PIN en cada una", () => {
    const html = renderToStaticMarkup(
      <PantallaDeChofer unidad={unidad(null)} choferes={choferes} />,
    );

    expect(html).toContain("P-01");
    expect(html).toContain("Salgo");
    expect(html).not.toContain("Regresé");
    expect(html).toContain("Cargué gasolina");
    expect(html.match(/name="choferId"/g)).toHaveLength(2);
    expect(html.match(/name="pin"/g)).toHaveLength(2);
    expect(html).toContain("Jorge C.");
    expect(
      html.match(new RegExp(`name="vehiculoId" value="${VEHICULO}"`, "g")),
    ).toHaveLength(2);
    expect(html).toContain('type="password"');
    expect(html).not.toContain("required");
  });

  it("con viaje abierto ofrece el regreso en vez de la salida", () => {
    const html = renderToStaticMarkup(
      <PantallaDeChofer
        unidad={unidad({
          id: "44444444-4444-4444-8444-444444444444" as ViajeId,
          kmSalida: 12480,
        })}
        choferes={choferes}
      />,
    );

    expect(html).toContain("Regresé");
    expect(html).not.toContain("Salgo");
  });

  it("sin choferes con PIN no ofrece formularios y dice a quien pedirlo", () => {
    const html = renderToStaticMarkup(
      <PantallaDeChofer unidad={unidad(null)} choferes={[]} />,
    );

    expect(html).not.toContain("<form");
    expect(html).toContain("palacio");
  });
});

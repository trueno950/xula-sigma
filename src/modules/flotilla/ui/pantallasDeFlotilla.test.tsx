import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { VehiculoGuardado } from "../application";
import type { VehiculoId } from "../domain";

vi.mock("./actions/altaDeVehiculoAction", () => ({
  altaDeVehiculoAction: vi.fn(),
}));

const { BajaDeRegistro } = await import("./BajaDeRegistro");
const { FormularioDeAltaDeVehiculo } = await import(
  "./FormularioDeAltaDeVehiculo"
);
const { ListadoDeVehiculos } = await import("./ListadoDeVehiculos");

const vehiculo = (cambios: Partial<VehiculoGuardado>): VehiculoGuardado => ({
  id: crypto.randomUUID() as VehiculoId,
  numeroEconomico: "P-03",
  placas: "YUC-123",
  descripcion: "Nissan NP300",
  tipo: "CAMIONETA",
  odometroInicial: 1000,
  bajaEn: null,
  ultimoKm: 12480,
  enViaje: false,
  ...cambios,
});

describe("pantallas de flotilla", () => {
  it("cada vehiculo dice su estado con texto y su ultimo km con miles", () => {
    const html = renderToStaticMarkup(
      <ListadoDeVehiculos
        vehiculos={[
          vehiculo({}),
          vehiculo({ numeroEconomico: "P-04", enViaje: true }),
          vehiculo({ numeroEconomico: "P-05", bajaEn: new Date() }),
        ]}
      />,
    );

    expect(html).toContain("Disponible");
    expect(html).toContain("En viaje");
    expect(html).toContain("De baja");
    expect(html).toContain("12,480 km");
    expect(html).toContain("Nissan NP300 · YUC-123");
  });

  it("el alta de vehiculo no deja que el navegador valide por su cuenta", () => {
    const html = renderToStaticMarkup(<FormularioDeAltaDeVehiculo />);

    for (const campo of [
      "numeroEconomico",
      "placas",
      "descripcion",
      "tipo",
      "odometroInicial",
    ]) {
      expect(html).toContain(`name="${campo}"`);
    }
    expect(html).not.toMatch(/\srequired[\s=>]/);
  });

  it("la baja pide la casilla de confirmacion y no aparece sin opciones", () => {
    const accion = vi.fn();
    const conOpciones = renderToStaticMarkup(
      <BajaDeRegistro
        titulo="Dar de baja un vehículo"
        campo="vehiculoId"
        etiqueta="Vehículo"
        opciones={[{ valor: "a", etiqueta: "P-03" }]}
        accion={accion}
      />,
    );
    const sinOpciones = renderToStaticMarkup(
      <BajaDeRegistro
        titulo="x"
        campo="vehiculoId"
        etiqueta="x"
        opciones={[]}
        accion={accion}
      />,
    );

    const casilla = /<input[^>]*type="checkbox"[^>]*>/.exec(conOpciones)?.[0];
    expect(casilla).toContain('name="confirmar"');
    expect(casilla).toContain('value="si"');
    expect(casilla).toContain("required");
    expect(conOpciones).toContain('name="vehiculoId"');
    expect(sinOpciones).toBe("");
  });
});

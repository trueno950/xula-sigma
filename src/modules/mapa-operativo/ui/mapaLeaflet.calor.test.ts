import { describe, expect, it, vi } from "vitest";
import {
  HECHO_DE_INTERVENCION,
  HECHO_DE_REPORTE,
  marcadorDe,
} from "./mapaDePrueba";
import { CAPAS_INICIALES } from "./mapaLeaflet";
import { montarMapa } from "./mapaLeafletDePrueba";

const CALLE_CON_DOS = marcadorDe([HECHO_DE_REPORTE, HECHO_DE_INTERVENCION], {
  clave: "calle-2",
  orden: 1,
});

const conCalor = () => {
  const capaDeCalor = {
    addTo: vi.fn(),
    remove: vi.fn(),
    setLatLngs: vi.fn(),
  };
  const fabrica = vi.fn(() => capaDeCalor);
  const cargarCalor = vi.fn(async () => fabrica);
  const montaje = montarMapa({ marcadores: [CALLE_CON_DOS], cargarCalor });
  return { ...montaje, capaDeCalor, fabrica, cargarCalor };
};

const esperar = () => new Promise((listo) => setTimeout(listo, 0));

describe("prepararMapaOperativo: mapa de calor", () => {
  it("apagado no baja el complemento", () => {
    const { cargarCalor } = conCalor();

    expect(cargarCalor).not.toHaveBeenCalled();
  });

  it("prendido pinta cada calle con el peso de sus hechos", async () => {
    const { control, fabrica, capaDeCalor } = conCalor();

    control.capas({ ...CAPAS_INICIALES, calor: true });
    await esperar();

    expect(fabrica).toHaveBeenCalledWith([
      [CALLE_CON_DOS.punto.latitud, CALLE_CON_DOS.punto.longitud, 2],
    ]);
    expect(capaDeCalor.addTo).toHaveBeenCalled();
  });

  it("un dibujo nuevo actualiza el calor sin crear otra capa", async () => {
    const { control, fabrica, capaDeCalor } = conCalor();

    control.capas({ ...CAPAS_INICIALES, calor: true });
    await esperar();
    control.dibujar([]);
    await esperar();

    expect(fabrica).toHaveBeenCalledTimes(1);
    expect(capaDeCalor.setLatLngs).toHaveBeenLastCalledWith([]);
  });

  it("apagarlo quita la capa", async () => {
    const { control, capaDeCalor } = conCalor();

    control.capas({ ...CAPAS_INICIALES, calor: true });
    await esperar();
    control.capas(CAPAS_INICIALES);
    await esperar();

    expect(capaDeCalor.remove).toHaveBeenCalled();
  });

  it("si el complemento no carga lo avisa como un fallo del mapa", async () => {
    const onTileError = vi.fn();
    const montaje = montarMapa({
      onTileError,
      cargarCalor: () => Promise.reject(new Error("sin red")),
    });

    montaje.control.capas({ ...CAPAS_INICIALES, calor: true });
    await esperar();

    expect(onTileError).toHaveBeenCalled();
  });
});

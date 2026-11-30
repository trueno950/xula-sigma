import { describe, expect, it, vi } from "vitest";
import { FONDOS_DEL_MAPA } from "./fondosDelMapa";
import { montarMapa } from "./mapaLeafletDePrueba";

const enElMapa = (montaje: ReturnType<typeof montarMapa>) =>
  montaje.tiles.filter(
    (capa) => capa.addTo.mock.calls.length > capa.remove.mock.calls.length,
  );

describe("prepararMapaOperativo: el fondo del mapa", () => {
  it("arranca con el mapa de calles de OpenStreetMap", () => {
    const montaje = montarMapa();

    expect(enElMapa(montaje).map((capa) => capa.url)).toEqual([
      expect.stringContaining("tile.openstreetmap.org"),
    ]);
  });

  it.each([
    ["SATELITE", "arcgisonline.com/ArcGIS/rest/services/World_Imagery"],
    ["RELIEVE", "tile.opentopomap.org"],
  ] as const)(
    "cambiar a %s quita el fondo anterior y pone uno solo",
    (fondo, host) => {
      const montaje = montarMapa();

      montaje.control.cambiarFondo(fondo);

      expect(enElMapa(montaje).map((capa) => capa.url)).toEqual([
        expect.stringContaining(host),
      ]);
    },
  );

  it("volver a un fondo ya usado reutiliza su capa en vez de pedir otra", () => {
    const montaje = montarMapa();

    montaje.control.cambiarFondo("SATELITE");
    montaje.control.cambiarFondo("MAPA");

    expect(montaje.tiles).toHaveLength(2);
    expect(enElMapa(montaje)).toEqual([montaje.tiles[0]]);
  });

  it("cada fondo lleva su atribucion y avisa si sus tiles fallan", () => {
    const onTileError = vi.fn();
    const montaje = montarMapa({ onTileError });

    montaje.control.cambiarFondo("RELIEVE");
    const relieve = montaje.tiles.at(-1);

    expect(relieve?.opciones.attribution).toBe(
      FONDOS_DEL_MAPA.RELIEVE.atribucion,
    );
    expect(relieve?.on).toHaveBeenCalledWith("tileerror", onTileError);
  });

  it("el relieve no pide tiles mas alla del zoom que OpenTopoMap tiene", () => {
    const montaje = montarMapa();

    montaje.control.cambiarFondo("RELIEVE");

    expect(montaje.tiles.at(-1)?.opciones).toEqual(
      expect.objectContaining({ maxNativeZoom: 17, maxZoom: 19 }),
    );
  });
});

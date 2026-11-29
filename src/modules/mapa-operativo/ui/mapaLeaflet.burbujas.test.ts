import { describe, expect, it } from "vitest";
import { cajaDePuntos, comoIdDeReporteEnMapa } from "../domain";
import {
  HECHO_DE_INTERVENCION,
  HECHO_DE_REPORTE,
  marcadorDe,
} from "./mapaDePrueba";
import { ZOOM_DE_CALLE } from "./mapaLeaflet";
import { iconosDe, montarMapa } from "./mapaLeafletDePrueba";

/**
 * Dos calles a una milesima de grado -unos 110 m en Motul-: a zoom 13 quedan
 * a 6 px en pantalla y se tapan; a zoom de calle quedan a casi 100 px.
 */
const CALLE_A = marcadorDe([HECHO_DE_REPORTE], {
  clave: "calle-a",
  orden: 1,
  punto: { latitud: 20.9, longitud: -89.6 },
});
const CALLE_B = marcadorDe(
  [
    HECHO_DE_INTERVENCION,
    {
      ...HECHO_DE_REPORTE,
      id: comoIdDeReporteEnMapa("reporte-2"),
      diasDeAtraso: 9,
    },
  ],
  {
    clave: "calle-b",
    orden: 2,
    punto: { latitud: 20.9, longitud: -89.599 },
  },
);
const LEJANA = marcadorDe([HECHO_DE_REPORTE], {
  clave: "calle-lejana",
  orden: 3,
  punto: { latitud: 21.1, longitud: -89.3 },
});
const MARCADORES = [CALLE_A, CALLE_B, LEJANA];
const CAJA = cajaDePuntos(MARCADORES.map((m) => m.punto));

const montar = (zoom: number) =>
  montarMapa({ marcadores: MARCADORES, caja: CAJA, zoom });

const burbujaDe = (iconos: readonly string[]) =>
  iconos.find((html) => html.includes("data-burbuja"));

describe("S9: pines cercanos se juntan en una burbuja", () => {
  it("lejos, dos calles que se tapan son una burbuja y la otra queda sola", () => {
    const montaje = montar(13);

    expect(montaje.leaflet.marker).toHaveBeenCalledTimes(2);
    expect([...montaje.control.pines().keys()]).toEqual(["calle-lejana"]);
  });

  it("la burbuja dice cuantas calles y cuantos hechos lleva", () => {
    const burbuja = burbujaDe(iconosDe(montar(13)));

    expect(burbuja).toContain('data-burbuja="2"');
    expect(burbuja).toContain('data-hechos="3"');
    expect(burbuja).toContain(">3<");
  });

  it("la burbuja reparte el aro por estado y se marca si algo esta atrasado", () => {
    const burbuja = burbujaDe(iconosDe(montar(13)));

    expect(burbuja).toContain("conic-gradient(");
    expect(burbuja).toContain('data-atrasado="1"');
  });

  it("su titulo lo dice con palabras, para el lector de pantalla", () => {
    const { leaflet } = montar(13);

    expect(leaflet.marker).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ title: "2 calles · 3 hechos" }),
    );
  });

  it("al zoom de calle no se agrupa nada", () => {
    const montaje = montar(ZOOM_DE_CALLE);

    expect(burbujaDe(iconosDe(montaje))).toBeUndefined();
    expect([...montaje.control.pines().keys()]).toEqual([
      "calle-a",
      "calle-b",
      "calle-lejana",
    ]);
  });

  it("acercar el mapa separa la burbuja en sus calles", () => {
    const montaje = montar(13);

    montaje.mapa.setView([20.9, -89.6], ZOOM_DE_CALLE);

    expect([...montaje.control.pines().keys()]).toEqual([
      "calle-a",
      "calle-b",
      "calle-lejana",
    ]);
  });

  it("un clic en la burbuja encuadra sus calles hasta el zoom de calle", () => {
    const montaje = montar(13);
    montaje.mapa.fitBounds.mockClear();

    montaje.pines[0]?.disparar("click");

    expect(montaje.mapa.fitBounds).toHaveBeenCalledWith(
      [
        [20.9, -89.6],
        [20.9, -89.599],
      ],
      expect.objectContaining({ maxZoom: ZOOM_DE_CALLE }),
    );
    expect(montaje.onSeleccion).not.toHaveBeenCalled();
  });
});

describe("S9: el zoom redibuja solo si cambian las burbujas", () => {
  /**
   * Redibujar cierra la ventana abierta y Leaflet tarda 200 ms en quitarla:
   * con cada zoom habia un parpadeo y, por un momento, dos ventanas.
   */
  it("acercar sin separar ninguna burbuja no toca los pines", () => {
    const montaje = montar(ZOOM_DE_CALLE);
    montaje.capa.clearLayers.mockClear();

    montaje.mapa.setView([20.9, -89.6], ZOOM_DE_CALLE + 1);

    expect(montaje.capa.clearLayers).not.toHaveBeenCalled();
  });

  it("un refresco con datos nuevos redibuja aunque el zoom sea el mismo", () => {
    const montaje = montar(ZOOM_DE_CALLE);
    montaje.capa.clearLayers.mockClear();

    montaje.control.dibujar(MARCADORES);

    expect(montaje.capa.clearLayers).toHaveBeenCalledTimes(1);
  });
});

describe("S10: elegir en el panel una calle que esta en una burbuja", () => {
  it("acerca hasta que su pin queda solo y abre su ventana", () => {
    const montaje = montar(13);

    montaje.control.elegir("calle-b", { acercar: true });

    const pin = montaje.control.pines().get("calle-b");
    expect(pin).toBeDefined();
    expect(pin?.getElement()?.dataset.elegida).toBe("1");
    expect(pin?.openPopup).toHaveBeenCalled();
  });
});

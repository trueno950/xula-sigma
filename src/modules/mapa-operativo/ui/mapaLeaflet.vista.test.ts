import { describe, expect, it } from "vitest";
import { cajaDePuntos } from "../domain";
import { HECHO_DE_INTERVENCION, marcadorDe } from "./mapaDePrueba";
import { ZOOM_DE_CALLE } from "./mapaLeaflet";
import { MARCADOR, montarMapa } from "./mapaLeafletDePrueba";

const OTRA_CALLE = marcadorDe([HECHO_DE_INTERVENCION], {
  clave: "calle-2",
  orden: 2,
  punto: { latitud: 21, longitud: -89.5 },
});
const CAJA = cajaDePuntos([MARCADOR.punto, OTRA_CALLE.punto]);

describe("S1: un refresco con datos distintos conserva la vista", () => {
  it("redibuja los pines sin volver a encuadrar ni mover el mapa", () => {
    const { control, leaflet, mapa, capa } = montarMapa({ caja: CAJA });
    mapa.setView([21, -89.5], 16);
    mapa.fitBounds.mockClear();
    mapa.setView.mockClear();

    control.dibujar([MARCADOR, OTRA_CALLE]);

    expect(leaflet.map).toHaveBeenCalledTimes(1);
    expect(mapa.fitBounds).not.toHaveBeenCalled();
    expect(mapa.setView).not.toHaveBeenCalled();
    expect(mapa.getZoom()).toBe(16);
    expect(capa.clearLayers).toHaveBeenCalled();
    expect([...control.pines().keys()]).toEqual(["calle-1", "calle-2"]);
  });

  it("la calle elegida sigue elegida despues del refresco", () => {
    const montaje = montarMapa({ caja: CAJA, zoom: ZOOM_DE_CALLE });
    montaje.control.elegir("calle-2", { acercar: false });

    montaje.control.dibujar([MARCADOR, OTRA_CALLE]);

    const ultimo = montaje.pines.at(-1);
    expect(ultimo?.getElement().dataset.elegida).toBe("1");
    expect(ultimo?.openPopup).toHaveBeenCalled();
  });
});

describe("S2: elegir una calle en el panel acerca el mapa a su pin", () => {
  it("desde el panel acerca al zoom de calle y centra en el pin", () => {
    const { control, mapa } = montarMapa({
      caja: CAJA,
      marcadores: [MARCADOR, OTRA_CALLE],
    });

    control.elegir("calle-2", { acercar: true });

    expect(mapa.setView).toHaveBeenCalledWith(
      [21, -89.5],
      ZOOM_DE_CALLE,
      expect.anything(),
    );
  });

  it("si ya esta mas cerca que el zoom de calle, no lo aleja", () => {
    const { control, mapa } = montarMapa({
      caja: CAJA,
      marcadores: [MARCADOR, OTRA_CALLE],
      zoom: 19,
    });

    control.elegir("calle-2", { acercar: true });

    expect(mapa.setView).toHaveBeenCalledWith(
      [21, -89.5],
      19,
      expect.anything(),
    );
  });

  it("elegir el pin en el mapa abre su ventana sin mover la vista", () => {
    const montaje = montarMapa({
      caja: CAJA,
      marcadores: [MARCADOR, OTRA_CALLE],
    });

    montaje.control.elegir("calle-2", { acercar: false });

    expect(montaje.mapa.setView).not.toHaveBeenCalled();
    expect(montaje.pines[1]?.openPopup).toHaveBeenCalled();
  });
});

describe("S3: «Ver todo el territorio»", () => {
  it("vuelve a encuadrar la caja del territorio", () => {
    if (!CAJA) throw new Error("La caja de dos puntos no puede ser nula.");
    const { control, mapa } = montarMapa({ caja: CAJA });
    mapa.fitBounds.mockClear();

    control.verTodo();

    expect(mapa.fitBounds).toHaveBeenCalledWith(
      [
        [CAJA.sur, CAJA.oeste],
        [CAJA.norte, CAJA.este],
      ],
      expect.objectContaining({ padding: [24, 24] }),
    );
  });
});

describe("S4: la rueda no hace zoom hasta usar el mapa", () => {
  it("arranca con la rueda apagada", () => {
    const { leaflet, elemento } = montarMapa();

    expect(leaflet.map).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ scrollWheelZoom: false }),
    );
    expect(elemento.dataset.rueda).toBe("apagada");
  });

  it("un clic en el mapa la enciende y salir de el la apaga", () => {
    const { mapa, elemento } = montarMapa();

    mapa.disparar("click");
    expect(mapa.scrollWheelZoom.enable).toHaveBeenCalled();
    expect(elemento.dataset.rueda).toBe("encendida");

    mapa.disparar("mouseout");
    expect(mapa.scrollWheelZoom.disable).toHaveBeenCalled();
    expect(elemento.dataset.rueda).toBe("apagada");
  });
});

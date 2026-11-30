/**
 * Los fondos que se pueden poner debajo de los pines. Son servicios externos,
 * cada uno con sus condiciones, y la atribucion es parte de ellas:
 *
 * - `MAPA`: los tiles de OpenStreetMap, el fondo de siempre.
 * - `SATELITE`: World Imagery de Esri. Su uso comercial pide una cuenta de
 *   ArcGIS; antes de llevarlo a produccion hay que revisar esa licencia.
 * - `RELIEVE`: OpenTopoMap, CC-BY-SA y sin garantia de servicio. Sus tiles
 *   llegan al zoom 17; de ahi en adelante Leaflet amplia el ultimo nivel.
 */
export type FondoDeMapa = "MAPA" | "SATELITE" | "RELIEVE";

export type DefinicionDeFondo = {
  etiqueta: string;
  url: string;
  atribucion: string;
  zoomNativo: number;
};

const OSM =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export const FONDOS_DEL_MAPA: Readonly<Record<FondoDeMapa, DefinicionDeFondo>> =
  {
    MAPA: {
      etiqueta: "Mapa",
      url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      atribucion: OSM,
      zoomNativo: 19,
    },
    SATELITE: {
      etiqueta: "Satélite",
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      atribucion:
        "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community",
      zoomNativo: 19,
    },
    RELIEVE: {
      etiqueta: "Relieve",
      url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
      atribucion: `${OSM}, SRTM | Estilo: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)`,
      zoomNativo: 17,
    },
  };

/** El orden en que se ofrecen. */
export const ORDEN_DE_FONDOS: readonly FondoDeMapa[] = [
  "MAPA",
  "SATELITE",
  "RELIEVE",
];

/** El zoom mas cercano que permite la vista, con cualquier fondo. */
export const ZOOM_MAXIMO = 19;

import { describe, expect, it } from "vitest";
import {
  type DatosParaRedactar,
  type Redaccion,
  redactarConstancia,
} from "./redaccionDeConstancia";
import type { Snapshot } from "./validacionDeSnapshot";

const base: Snapshot = {
  titular: { nombreCompleto: "María Canché Pech" },
  direccion: {
    texto: "Calle 20 #123, Centro",
    residenciaId: "r-1",
    desdeEn: "2015-03-10",
  },
  firmante: { nombre: "José Chan Uc", cargo: "Secretario Municipal" },
};

const redactar = (
  datos: DatosParaRedactar,
  tipo: Parameters<typeof redactarConstancia>[0]["tipo"],
) =>
  redactarConstancia({
    tipo,
    datos,
    municipio: "Tepakán",
    expedidaEn: "2026-12-01",
  });

/** El texto corrido de un parrafo, sin la marca de resalte. */
const texto = (redaccion: Redaccion, parrafo: number) =>
  (redaccion.parrafos[parrafo] ?? []).map((f) => f.texto).join("");

describe("redactarConstancia", () => {
  it("abre con quien suscribe, su cargo y el municipio", () => {
    expect(texto(redactar(base, "VECINDAD"), 0)).toBe(
      "Quien suscribe, Secretario Municipal del H. Ayuntamiento de Tepakán, Yucatán, hace constar:",
    );
  });

  it("vecindad: vecino del municipio, con domicilio y antiguedad", () => {
    expect(texto(redactar(base, "VECINDAD"), 1)).toBe(
      "Que C. María Canché Pech es vecino(a) de este municipio, con domicilio en Calle 20 #123, Centro, donde reside desde el 10 de marzo de 2015.",
    );
  });

  it("residencia: dice desde cuando reside segun los registros", () => {
    expect(texto(redactar(base, "RESIDENCIA"), 1)).toBe(
      "Que C. María Canché Pech tiene su residencia en Calle 20 #123, Centro, en este municipio, desde el 10 de marzo de 2015, según los registros de este H. Ayuntamiento.",
    );
  });

  it("origen: localidad y fecha de nacimiento capturadas", () => {
    const datos: Snapshot = {
      ...base,
      detalle: {
        tipo: "ORIGEN",
        lugarDeNacimiento: "Kantirix",
        fechaDeNacimiento: "1990-07-04",
      },
    };

    expect(texto(redactar(datos, "ORIGEN"), 1)).toBe(
      "Que C. María Canché Pech es originario(a) de Kantirix, municipio de Tepakán, Yucatán, donde nació el 4 de julio de 1990, y tiene su domicilio en Calle 20 #123, Centro.",
    );
  });

  it("bajos recursos: el fin elegido aparece en el cierre", () => {
    const datos: Snapshot = {
      ...base,
      detalle: { tipo: "BAJOS_RECURSOS", fin: "BECA_ESCOLAR" },
    };
    const redaccion = redactar(datos, "BAJOS_RECURSOS");

    expect(texto(redaccion, 1)).toContain(
      "es una persona de escasos recursos económicos",
    );
    expect(texto(redaccion, 2)).toBe(
      "A solicitud de la parte interesada y para su trámite de beca escolar, se extiende la presente en Tepakán, Yucatán, el 1 de diciembre de 2026.",
    );
  });

  it("dependencia: nombra al dependiente, al titular y el parentesco", () => {
    const datos: Snapshot = {
      ...base,
      detalle: {
        tipo: "DEPENDENCIA_ECONOMICA",
        dependiente: { personaId: "p-2", nombreCompleto: "Luis Canché Pech" },
        parentesco: "HIJO",
      },
    };

    expect(texto(redactar(datos, "DEPENDENCIA_ECONOMICA"), 1)).toBe(
      "Que C. Luis Canché Pech, hijo(a) de C. María Canché Pech, depende económicamente de esa persona, con quien vive en Calle 20 #123, Centro, en este municipio.",
    );
  });

  it("los demas tipos cierran con los fines que convengan", () => {
    expect(texto(redactar(base, "RESIDENCIA"), 2)).toBe(
      "A solicitud de la parte interesada y para los fines legales que a la persona convengan, se extiende la presente en Tepakán, Yucatán, el 1 de diciembre de 2026.",
    );
  });

  // El nombre va en negritas en el PDF y como enlace a la ficha en pantalla:
  // las dos salidas lo encuentran por la marca, no buscando el texto.
  it("marca al titular para resaltarlo", () => {
    const parrafo = redactar(base, "VECINDAD").parrafos[1] ?? [];

    expect(parrafo).toContainEqual({
      texto: "María Canché Pech",
      resalte: "titular",
    });
  });

  it("un detalle que no corresponde al tipo es un error", () => {
    expect(() => redactar(base, "ORIGEN")).toThrow();
  });
});

describe("redactarConstancia en la vista previa", () => {
  // Lo que todavia no se capturo se ve como hueco marcado, no como un texto
  // inventado que la operadora podria aprobar sin notarlo.
  it("marca como pendiente lo que falta capturar", () => {
    const redaccion = redactar(
      { ...base, detalle: { tipo: "ORIGEN", lugarDeNacimiento: "Kantirix" } },
      "ORIGEN",
    );

    expect(redaccion.parrafos[1]).toContainEqual({
      texto: "[fecha de nacimiento]",
      resalte: "pendiente",
    });
    expect(texto(redaccion, 1)).toContain("originario(a) de Kantirix");
  });

  it("el fin de bajos recursos sin elegir queda pendiente en el cierre", () => {
    const redaccion = redactar(
      { ...base, detalle: { tipo: "BAJOS_RECURSOS" } },
      "BAJOS_RECURSOS",
    );

    expect(redaccion.parrafos[2]).toContainEqual({
      texto: "[para qué se pide]",
      resalte: "pendiente",
    });
  });
});

describe("redactarConstancia con el nombre oficial del ayuntamiento", () => {
  it("no repite «H. Ayuntamiento de» ni el estado", () => {
    const redaccion = redactarConstancia({
      tipo: "VECINDAD",
      datos: base,
      municipio: "H. Ayuntamiento de Motul, Yucatán",
      expedidaEn: "2026-12-01",
    });

    expect(redaccion.institucion).toBe("H. Ayuntamiento de Motul");
    expect(texto(redaccion, 0)).toBe(
      "Quien suscribe, Secretario Municipal del H. Ayuntamiento de Motul, Yucatán, hace constar:",
    );
  });
});

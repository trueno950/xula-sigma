import { fechaCivilLarga } from "@/shared/lib/fecha";
import type { FinDeBajosRecursos, TipoDeDocumento } from "../domain";
import {
  ETIQUETA_DE_PARENTESCO,
  ETIQUETA_DE_TIPO_DE_DOCUMENTO,
} from "../domain";
import type { DetalleDeConstancia, Snapshot } from "./validacionDeSnapshot";

/**
 * Un tramo de texto. `resalte` marca los nombres de personas: el PDF los pone
 * en negritas y la pantalla enlaza al titular con su ficha, y las dos los
 * encuentran por la marca y no buscando el texto.
 */
export type Fragmento = {
  readonly texto: string;
  readonly resalte?: "titular" | "persona";
};

export type Redaccion = {
  readonly titulo: string;
  /** Apertura, cuerpo propio del tipo y cierre, en ese orden. */
  readonly parrafos: readonly (readonly Fragmento[])[];
};

type Entrada = {
  readonly tipo: TipoDeDocumento;
  readonly datos: Snapshot;
  readonly municipio: string;
  /** Fecha civil de expedicion; en la vista previa, la de hoy. */
  readonly expedidaEn: string;
};

/** Todos los municipios del producto son de Yucatan (`PRODUCT.md`). */
const ESTADO = "Yucatán";

const FINES_LEGALES = "los fines legales que a la persona convengan";

const REDACCION_DE_FIN: Record<FinDeBajosRecursos, string> = {
  BECA_ESCOLAR: "su trámite de beca escolar",
  APOYO_SOCIAL: "su solicitud a un programa de apoyo social",
  SERVICIOS_DE_SALUD: "sus trámites de servicios de salud",
  TRAMITE_ESCOLAR: "sus trámites escolares",
  FINES_LEGALES,
};

const tramo = (texto: string): Fragmento => ({ texto });
const nombre = (
  texto: string,
  resalte: Fragmento["resalte"] = "persona",
): Fragmento => ({ texto: `C. ${texto}`, resalte });

/**
 * El detalle tiene que ser del tipo que se redacta. Un snapshot sin el suyo
 * es un dato roto, no una constancia que se pueda imprimir a medias.
 */
function detalleDe<T extends DetalleDeConstancia["tipo"]>(
  datos: Snapshot,
  tipo: T,
): Extract<DetalleDeConstancia, { tipo: T }> {
  const detalle = datos.detalle;
  if (detalle?.tipo !== tipo) {
    throw new Error(`La constancia ${tipo} no trae su detalle.`);
  }
  return detalle as Extract<DetalleDeConstancia, { tipo: T }>;
}

function cuerpo({ tipo, datos, municipio }: Entrada): Fragmento[] {
  const titular = nombre(datos.titular.nombreCompleto, "titular");
  const domicilio = datos.direccion.texto;
  const desde = fechaCivilLarga(datos.direccion.desdeEn);

  switch (tipo) {
    case "VECINDAD":
      return [
        tramo("Que "),
        titular,
        tramo(
          ` es vecino(a) de este municipio, con domicilio en ${domicilio}, donde reside desde el ${desde}.`,
        ),
      ];
    case "RESIDENCIA":
      return [
        tramo("Que "),
        titular,
        tramo(
          ` tiene su residencia en ${domicilio}, en este municipio, desde el ${desde}, según los registros de este H. Ayuntamiento.`,
        ),
      ];
    case "ORIGEN": {
      const origen = detalleDe(datos, "ORIGEN");
      return [
        tramo("Que "),
        titular,
        tramo(
          ` es originario(a) de ${origen.lugarDeNacimiento}, municipio de ${municipio}, ${ESTADO}, donde nació el ${fechaCivilLarga(origen.fechaDeNacimiento)}, y tiene su domicilio en ${domicilio}.`,
        ),
      ];
    }
    case "BAJOS_RECURSOS":
      detalleDe(datos, "BAJOS_RECURSOS");
      return [
        tramo("Que "),
        titular,
        tramo(
          `, con domicilio en ${domicilio}, es una persona de escasos recursos económicos, según lo que es del conocimiento de esta autoridad y lo manifestado por la persona interesada.`,
        ),
      ];
    case "DEPENDENCIA_ECONOMICA": {
      const dependencia = detalleDe(datos, "DEPENDENCIA_ECONOMICA");
      return [
        tramo("Que "),
        nombre(dependencia.dependiente.nombreCompleto),
        tramo(`, ${ETIQUETA_DE_PARENTESCO[dependencia.parentesco]} de `),
        titular,
        tramo(
          `, depende económicamente de esa persona, con quien vive en ${domicilio}, en este municipio.`,
        ),
      ];
    }
  }
}

const finDe = (datos: Snapshot): string =>
  datos.detalle?.tipo === "BAJOS_RECURSOS"
    ? REDACCION_DE_FIN[datos.detalle.fin]
    : FINES_LEGALES;

/**
 * El texto de la constancia, uno solo para el PDF y para la hoja en pantalla
 * (S6 de `constancias-tipos`): si cada salida redactara por su cuenta, la
 * operadora aprobaria una hoja y se imprimiria otra.
 */
export function redactarConstancia(entrada: Entrada): Redaccion {
  const { datos, municipio } = entrada;

  return {
    titulo: ETIQUETA_DE_TIPO_DE_DOCUMENTO[entrada.tipo],
    parrafos: [
      [
        tramo(
          `Quien suscribe, ${datos.firmante.cargo} del H. Ayuntamiento de ${municipio}, ${ESTADO}, hace constar:`,
        ),
      ],
      cuerpo(entrada),
      [
        tramo(
          `A solicitud de la parte interesada y para ${finDe(datos)}, se extiende la presente en ${municipio}, ${ESTADO}, el ${fechaCivilLarga(entrada.expedidaEn)}.`,
        ),
      ],
    ],
  };
}

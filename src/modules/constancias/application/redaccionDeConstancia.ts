import { fechaCivilLarga } from "@/shared/lib/fecha";
import type {
  FinDeBajosRecursos,
  Parentesco,
  TipoDeDocumento,
} from "../domain";
import {
  ETIQUETA_DE_PARENTESCO,
  ETIQUETA_DE_TIPO_DE_DOCUMENTO,
} from "../domain";
import { nombresDelMunicipio } from "./nombreDelMunicipio";
import { FINES_LEGALES, REDACCION_DE_FIN } from "./redaccionDeFin";

/**
 * Un tramo de texto. `resalte` marca los nombres de personas -el PDF los
 * pone en negritas y la pantalla enlaza al titular con su ficha- y lo que la
 * vista previa todavia no sabe (`pendiente`). Las dos salidas los encuentran
 * por la marca y no buscando el texto.
 */
export type Fragmento = {
  readonly texto: string;
  readonly resalte?: "titular" | "persona" | "pendiente";
};

export type Redaccion = {
  /** «H. Ayuntamiento de …», para el membrete. */
  readonly institucion: string;
  readonly titulo: string;
  /** Apertura, cuerpo propio del tipo y cierre, en ese orden. */
  readonly parrafos: readonly (readonly Fragmento[])[];
};

/**
 * El detalle con sus campos todavia opcionales: la vista previa redacta
 * antes de que la operadora los capture. Un snapshot guardado siempre los
 * trae completos, y es asignable a esta forma tal cual.
 */
export type BorradorDeDetalle =
  | {
      readonly tipo: "ORIGEN";
      readonly lugarDeNacimiento?: string;
      readonly fechaDeNacimiento?: string;
    }
  | { readonly tipo: "BAJOS_RECURSOS"; readonly fin?: FinDeBajosRecursos }
  | {
      readonly tipo: "DEPENDENCIA_ECONOMICA";
      readonly dependiente?: { readonly nombreCompleto: string };
      readonly parentesco?: Parentesco;
    };

/** Lo que la redaccion lee del snapshot, y nada mas. */
export type DatosParaRedactar = {
  readonly titular: { readonly nombreCompleto: string };
  readonly direccion: { readonly texto: string; readonly desdeEn: string };
  readonly firmante: { readonly cargo: string };
  readonly detalle?: BorradorDeDetalle | undefined;
};

type Entrada = {
  readonly tipo: TipoDeDocumento;
  readonly datos: DatosParaRedactar;
  /** `ayuntamientos.nombre` tal cual; `nombresDelMunicipio` lo separa. */
  readonly municipio: string;
  /** Fecha civil de expedicion; en la vista previa, la de hoy. */
  readonly expedidaEn: string;
};

/** Todos los municipios del producto son de Yucatan (`PRODUCT.md`). */
const ESTADO = "Yucatán";

const tramo = (texto: string): Fragmento => ({ texto });
/** «C. » y el nombre; solo el nombre lleva la marca (enlace, negritas). */
const nombre = (
  texto: string,
  resalte: Fragmento["resalte"] = "persona",
): Fragmento[] => [tramo("C. "), { texto, resalte }];
/** El valor capturado, o su hueco marcado mientras falte. */
const valor = (texto: string | undefined, hueco: string): Fragmento =>
  texto ? tramo(texto) : { texto: `[${hueco}]`, resalte: "pendiente" };

/**
 * El detalle tiene que ser del tipo que se redacta: uno de otro tipo es un
 * dato roto, no una constancia que se pueda imprimir a medias.
 */
function detalleDe<T extends BorradorDeDetalle["tipo"]>(
  datos: DatosParaRedactar,
  tipo: T,
): Extract<BorradorDeDetalle, { tipo: T }> {
  const detalle = datos.detalle;
  if (detalle?.tipo !== tipo) {
    throw new Error(`La constancia ${tipo} no trae su detalle.`);
  }
  return detalle as Extract<BorradorDeDetalle, { tipo: T }>;
}

function cuerpo({ tipo, datos, municipio }: Entrada): Fragmento[] {
  const titular = nombre(datos.titular.nombreCompleto, "titular");
  const sinDependiente = [valor(undefined, "persona dependiente")];
  const domicilio = datos.direccion.texto;
  const desde = fechaCivilLarga(datos.direccion.desdeEn);

  switch (tipo) {
    case "VECINDAD":
      return [
        tramo("Que "),
        ...titular,
        tramo(
          ` es vecino(a) de este municipio, con domicilio en ${domicilio}, donde reside desde el ${desde}.`,
        ),
      ];
    case "RESIDENCIA":
      return [
        tramo("Que "),
        ...titular,
        tramo(
          ` tiene su residencia en ${domicilio}, en este municipio, desde el ${desde}, según los registros de este H. Ayuntamiento.`,
        ),
      ];
    case "ORIGEN": {
      const origen = detalleDe(datos, "ORIGEN");
      const nacio = origen.fechaDeNacimiento;
      return [
        tramo("Que "),
        ...titular,
        tramo(" es originario(a) de "),
        valor(origen.lugarDeNacimiento, "localidad de nacimiento"),
        tramo(`, municipio de ${municipio}, ${ESTADO}, donde nació el `),
        valor(nacio && fechaCivilLarga(nacio), "fecha de nacimiento"),
        tramo(`, y tiene su domicilio en ${domicilio}.`),
      ];
    }
    case "BAJOS_RECURSOS":
      detalleDe(datos, "BAJOS_RECURSOS");
      return [
        tramo("Que "),
        ...titular,
        tramo(
          `, con domicilio en ${domicilio}, es una persona de escasos recursos económicos, según lo que es del conocimiento de esta autoridad y lo manifestado por la persona interesada.`,
        ),
      ];
    case "DEPENDENCIA_ECONOMICA": {
      const { dependiente, parentesco } = detalleDe(
        datos,
        "DEPENDENCIA_ECONOMICA",
      );
      return [
        tramo("Que "),
        ...(dependiente ? nombre(dependiente.nombreCompleto) : sinDependiente),
        tramo(", "),
        valor(parentesco && ETIQUETA_DE_PARENTESCO[parentesco], "parentesco"),
        tramo(" de "),
        ...titular,
        tramo(
          `, depende económicamente de esa persona, con quien vive en ${domicilio}, en este municipio.`,
        ),
      ];
    }
  }
}

const finDe = (datos: DatosParaRedactar): Fragmento => {
  if (datos.detalle?.tipo !== "BAJOS_RECURSOS") return tramo(FINES_LEGALES);
  const { fin } = datos.detalle;
  return valor(fin && REDACCION_DE_FIN[fin], "para qué se pide");
};

/**
 * El texto de la constancia, uno solo para el PDF y para la hoja en pantalla
 * (S6 de `constancias-tipos`): si cada salida redactara por su cuenta, la
 * operadora aprobaria una hoja y se imprimiria otra.
 */
export function redactarConstancia(original: Entrada): Redaccion {
  const { institucion, municipio } = nombresDelMunicipio(original.municipio);
  const entrada = { ...original, municipio };
  const { datos } = entrada;

  return {
    institucion,
    titulo: ETIQUETA_DE_TIPO_DE_DOCUMENTO[entrada.tipo],
    parrafos: [
      [
        tramo(
          `Quien suscribe, ${datos.firmante.cargo} del ${institucion}, ${ESTADO}, hace constar:`,
        ),
      ],
      cuerpo(entrada),
      [
        tramo("A solicitud de la parte interesada y para "),
        finDe(datos),
        tramo(
          `, se extiende la presente en ${municipio}, ${ESTADO}, el ${fechaCivilLarga(entrada.expedidaEn)}.`,
        ),
      ],
    ],
  };
}

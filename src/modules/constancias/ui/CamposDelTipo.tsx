import Link from "next/link";
import {
  Campo,
  CampoDeLista,
  CLASES_DE_ETIQUETA,
  opcionesEtiquetadas,
} from "@/shared/ui";
import {
  ETIQUETA_DE_FIN_DE_BAJOS_RECURSOS,
  ETIQUETA_DE_PARENTESCO,
  FINES_DE_BAJOS_RECURSOS,
  PARENTESCOS,
  type TipoDeDocumento,
} from "../domain";

export type DependienteElegido = { id: string; nombreCompleto: string };

type Props = {
  tipo: TipoDeDocumento;
  /** Solo en dependencia economica, cuando ya se eligio a la persona. */
  dependiente?: DependienteElegido | undefined;
  /** Vuelve a la busqueda del dependiente conservando titular y tipo. */
  hrefCambiarDependiente: string;
};

/**
 * Los campos propios de cada tipo (S5 de `constancias-tipos`). Ninguno lleva
 * `required`: el navegador contestaria con su propio mensaje y en su idioma,
 * y la regla la hace cumplir `validarSolicitud` en el servidor -mismo
 * criterio que el alta de usuarios en `AGENTS.md`-.
 */
export function CamposDelTipo({
  tipo,
  dependiente,
  hrefCambiarDependiente,
}: Props) {
  switch (tipo) {
    case "VECINDAD":
    case "RESIDENCIA":
      return null;
    case "ORIGEN":
      return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo
            id="lugarDeNacimiento"
            name="lugarDeNacimiento"
            etiqueta="Localidad de nacimiento"
            ayuda="Como se escribe en el acta: Tepakán, Kantirix…"
            maxLength={120}
          />
          <Campo
            id="fechaDeNacimiento"
            name="fechaDeNacimiento"
            type="date"
            etiqueta="Fecha de nacimiento"
            tipografia="dato"
          />
        </div>
      );
    case "BAJOS_RECURSOS":
      return (
        <CampoDeLista
          id="fin"
          name="fin"
          required={false}
          etiqueta="¿Para qué se pide?"
          marcador="Elija una opción"
          ayuda="La constancia no lleva montos ni el motivo de la necesidad."
          defaultValue=""
          opciones={opcionesEtiquetadas(
            FINES_DE_BAJOS_RECURSOS,
            ETIQUETA_DE_FIN_DE_BAJOS_RECURSOS,
          )}
        />
      );
    case "DEPENDENCIA_ECONOMICA":
      return dependiente ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <p className={CLASES_DE_ETIQUETA}>Persona dependiente</p>
            <input type="hidden" name="dependienteId" value={dependiente.id} />
            <p className="text-[15px] font-semibold text-caliza-tinta">
              {dependiente.nombreCompleto}
            </p>
            <Link
              href={hrefCambiarDependiente}
              className="text-[13px] text-caliza-tinta underline underline-offset-2"
            >
              Elegir a otra persona
            </Link>
          </div>
          <CampoDeLista
            id="parentesco"
            name="parentesco"
            required={false}
            etiqueta="Parentesco con el titular"
            marcador="Elija el parentesco"
            ayuda="Lo que la persona dependiente es del titular: hijo(a), cónyuge…"
            defaultValue=""
            opciones={opcionesEtiquetadas(PARENTESCOS, ETIQUETA_DE_PARENTESCO)}
          />
        </div>
      ) : null;
  }
}

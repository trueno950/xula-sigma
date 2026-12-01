import { Aviso } from "@/shared/ui";
import type { ResultadoDeBusquedaDeTitulares } from "../application/buscarTitulares";
import type { VistaPreviaDeConstancia } from "../application/vistaPreviaDeConstancia";
import type { TipoDeDocumento } from "../domain";
import { BuscadorDeTitular } from "./BuscadorDeTitular";
import { FormularioDeEmision } from "./FormularioDeEmision";
import { hrefDeEmision } from "./hrefsDeEmision";
import { SelectorDeTipo } from "./SelectorDeTipo";

type Props = {
  personaId: string;
  vista: VistaPreviaDeConstancia;
  tipo: TipoDeDocumento;
  /** `?qDependiente=`: la busqueda del dependiente, si la hubo. */
  cadenaDeDependiente?: string | undefined;
  resultadoDeDependiente?: ResultadoDeBusquedaDeTitulares | undefined;
};

const Paso = ({
  titulo,
  children,
}: {
  titulo: string;
  children: React.ReactNode;
}) => (
  <section aria-label={titulo} className="flex flex-col gap-3">
    <h2 className="text-[15px] font-semibold text-caliza-tinta">{titulo}</h2>
    {children}
  </section>
);

/**
 * La emision con persona elegida (S2 y S5 de `constancias-tipos`): primero el
 * tipo, despues -solo en dependencia- quien depende del titular, y al final
 * los campos del tipo con la hoja que se va a imprimir. Cada eleccion es un
 * enlace o un GET, asi que todo anda sin JavaScript (S8).
 */
export function EmisionPorTipo({
  personaId,
  vista,
  tipo,
  cadenaDeDependiente,
  resultadoDeDependiente,
}: Props) {
  const esDependencia = tipo === "DEPENDENCIA_ECONOMICA";
  const dependiente = vista.dependiente ?? undefined;
  const sinDependiente = hrefDeEmision({ personaId, tipo });

  return (
    <div className="flex flex-col gap-6">
      <Paso titulo="Tipo de constancia">
        <SelectorDeTipo
          actual={tipo}
          hrefDe={(otro) => hrefDeEmision({ personaId, tipo: otro })}
        />
      </Paso>

      {esDependencia && !dependiente ? (
        <Paso titulo="Persona dependiente">
          {vista.dependiente === null ? (
            <Aviso tono="error">
              Esa persona no está en el padrón de este municipio o está dada de
              baja. Elija a otra.
            </Aviso>
          ) : null}
          <BuscadorDeTitular
            {...(cadenaDeDependiente ? { cadena: cadenaDeDependiente } : {})}
            {...(resultadoDeDependiente
              ? { resultado: resultadoDeDependiente }
              : {})}
            eleccion={{
              campo: "qDependiente",
              etiqueta: "Buscar a la persona que depende del titular",
              hrefDe: (encontrada) =>
                hrefDeEmision({
                  personaId,
                  tipo,
                  dependienteId: encontrada.id,
                }),
              accion: "Elegir como dependiente a",
              ocultos: { personaId, tipo },
              hrefSinFiltro: sinDependiente,
            }}
          />
        </Paso>
      ) : null}

      <Paso titulo="Datos y vista previa">
        <FormularioDeEmision
          personaId={personaId}
          vista={vista}
          tipo={tipo}
          dependiente={dependiente}
          hrefCambiarDependiente={sinDependiente}
        />
      </Paso>
    </div>
  );
}

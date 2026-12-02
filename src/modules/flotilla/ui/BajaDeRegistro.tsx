import {
  ANILLO_DE_FOCO,
  Boton,
  CampoDeLista,
  GrupoDeCampos,
} from "@/shared/ui";

type Props = {
  titulo: string;
  /** El nombre del campo que lee la accion: `vehiculoId` o `choferId`. */
  campo: string;
  etiqueta: string;
  opciones: readonly { valor: string; etiqueta: string }[];
  accion: (formData: FormData) => Promise<void>;
};

/**
 * La baja va fuera del listado: las filas de `Tabla` tienen alto fijo y no
 * caben un formulario. Se elige el registro, se marca la casilla -la unica
 * confirmacion que existe sin JavaScript, que la accion vuelve a exigir- y se
 * envia por el POST nativo.
 */
export function BajaDeRegistro({
  titulo,
  campo,
  etiqueta,
  opciones,
  accion,
}: Props) {
  if (opciones.length === 0) return null;

  return (
    <form
      action={accion}
      className="flex flex-col gap-3 rounded-lg border border-caliza-divisor bg-caliza-lienzo p-4 shadow-reposo"
    >
      <GrupoDeCampos titulo={titulo} nivel="subseccion">
        <CampoDeLista
          id={`baja-${campo}`}
          name={campo}
          etiqueta={etiqueta}
          marcador="Elija uno"
          opciones={opciones}
        />
        <label className="flex min-h-11 items-center gap-2.5 text-[15px] text-caliza-tinta">
          <input
            type="checkbox"
            name="confirmar"
            value="si"
            required
            className={`size-5 shrink-0 accent-senial-error ${ANILLO_DE_FOCO}`}
          />
          Confirmo la baja. Deja de aparecer para nuevos viajes.
        </label>
      </GrupoDeCampos>
      <div>
        <Boton type="submit" variante="secundaria">
          Dar de baja
        </Boton>
      </div>
    </form>
  );
}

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
  /** Lo que dice la casilla; por omision, la de una baja. */
  confirmacion?: string;
  boton?: string;
  /** Campos fijos que la accion necesita, como la ficha a la que vuelve. */
  ocultos?: Readonly<Record<string, string>>;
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
  confirmacion = "Confirmo la baja. Deja de aparecer para nuevos viajes.",
  boton = "Dar de baja",
  ocultos = {},
}: Props) {
  if (opciones.length === 0) return null;

  return (
    <form
      action={accion}
      className="flex flex-col gap-3 rounded-lg border border-caliza-divisor bg-caliza-lienzo p-4 shadow-reposo"
    >
      {Object.entries(ocultos).map(([nombre, valor]) => (
        <input key={nombre} type="hidden" name={nombre} value={valor} />
      ))}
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
          {confirmacion}
        </label>
      </GrupoDeCampos>
      <div>
        <Boton type="submit" variante="secundaria">
          {boton}
        </Boton>
      </div>
    </form>
  );
}

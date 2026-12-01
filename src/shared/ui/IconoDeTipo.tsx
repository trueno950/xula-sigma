import { type TipoConIcono, TRAZOS_DE_TIPO } from "./iconosDeTipo";

type Props = { tipo: TipoConIcono; tamano?: number };

/**
 * El icono del tipo con los mismos trazos que el pin de Leaflet
 * (`iconosDeTipo.ts`). `aria-hidden` porque el tipo ya va escrito al lado: el
 * icono acompaña, no informa solo.
 *
 * No fija color: lo hereda del texto que lo rodea, que es lo que permite
 * pintarlo en tinta en una fila y en lienzo sobre el color del estado.
 */
export function IconoDeTipo({ tipo, tamano = 18 }: Props) {
  return (
    <svg
      viewBox="0 0 256 256"
      width={tamano}
      height={tamano}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      {TRAZOS_DE_TIPO[tipo].map((trazo) => (
        <path key={trazo} d={trazo} />
      ))}
    </svg>
  );
}

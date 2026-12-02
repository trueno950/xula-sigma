import { CLASES_DE_ETIQUETA, clasesDeCampo } from "@/shared/ui";

/** Un `type="date"` opcional de los filtros por GET de `flotilla`. */
export function CampoDeFecha({
  id,
  name,
  etiqueta,
  valor,
}: {
  id: string;
  name: string;
  etiqueta: string;
  valor: string | undefined;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className={CLASES_DE_ETIQUETA}>
        {etiqueta}
      </label>
      <input
        id={id}
        name={name}
        type="date"
        defaultValue={valor}
        className={clasesDeCampo()}
      />
    </div>
  );
}

import { Pestanas } from "@/shared/ui";

const SECCIONES = [
  { clave: "viajes", etiqueta: "Viajes", href: "/flotilla" },
  { clave: "vehiculos", etiqueta: "Vehículos", href: "/flotilla/vehiculos" },
  { clave: "choferes", etiqueta: "Choferes", href: "/flotilla/choferes" },
] as const;

export type SeccionDeFlotilla = (typeof SECCIONES)[number]["clave"];

/** Las tres vistas de `flotilla`, como enlaces: anda sin JavaScript. */
export function PestanasDeFlotilla({ actual }: { actual: SeccionDeFlotilla }) {
  return (
    <Pestanas
      etiqueta="Secciones de flotilla"
      pestanas={SECCIONES.map((seccion) => ({
        ...seccion,
        activa: seccion.clave === actual,
      }))}
    />
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import {
  comoVehiculoId,
  consultasDeViajes,
  FichaDeVehiculo,
} from "@/modules/flotilla";
import { contextoActual } from "@/shared/auth";
import { Migaja, PaginaDePanel, PantallaDeMensaje } from "@/shared/ui";

export const metadata: Metadata = { title: "Vehículo" };

type Props = { params: Promise<{ id: string }> };

export default async function PaginaDeVehiculo({ params }: Props) {
  const contexto = await contextoActual();
  if (!contexto) {
    return <PantallaDeMensaje mensaje="No se pudo determinar su sesión." />;
  }

  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  // Una unidad de otro municipio no se lee bajo RLS: responde 404 (regla 8).
  const ficha = await consultasDeViajes.ficha(
    comoVehiculoId(id.data),
    contexto,
  );
  if (!ficha) notFound();

  return (
    <PaginaDePanel
      titulo={ficha.vehiculo.numeroEconomico}
      ancho="detalle"
      migaja={
        <Migaja
          etiqueta="Ruta"
          pasos={[
            { etiqueta: "Flotilla", href: "/flotilla" },
            { etiqueta: "Vehículos", href: "/flotilla/vehiculos" },
            { etiqueta: ficha.vehiculo.numeroEconomico },
          ]}
        />
      }
    >
      <FichaDeVehiculo ficha={ficha} />
    </PaginaDePanel>
  );
}

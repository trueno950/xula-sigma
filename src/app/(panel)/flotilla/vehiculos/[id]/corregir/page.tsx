import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import {
  AvisosDeFlotilla,
  comoVehiculoId,
  consultasDeViajes,
  FormularioDeCorreccionDeVehiculo,
} from "@/modules/flotilla";
import { contextoActual } from "@/shared/auth";
import { puedeAdministrarFlotilla } from "@/shared/auth/roles";
import { Migaja, PaginaDePanel, PantallaDeMensaje } from "@/shared/ui";
import { avisosDe } from "../../../avisos";

export const metadata: Metadata = { title: "Corregir vehículo" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, unknown>>;
};

export default async function PaginaDeCorreccionDeVehiculo({
  params,
  searchParams,
}: Props) {
  const contexto = await contextoActual();
  if (!contexto) {
    return <PantallaDeMensaje mensaje="No se pudo determinar su sesión." />;
  }
  if (!puedeAdministrarFlotilla(contexto.usuario.rol)) {
    return (
      <PantallaDeMensaje mensaje="Su rol no tiene permiso para corregir vehículos." />
    );
  }

  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  // Otro municipio no se lee bajo RLS; una unidad de baja ya no se corrige.
  const ficha = await consultasDeViajes.ficha(
    comoVehiculoId(id.data),
    contexto,
  );
  if (!ficha || ficha.vehiculo.bajaEn) notFound();
  const { vehiculo } = ficha;
  const { error } = avisosDe(await searchParams);

  return (
    <PaginaDePanel
      titulo={`Corregir ${vehiculo.numeroEconomico}`}
      ancho="formulario"
      migaja={
        <Migaja
          etiqueta="Ruta"
          pasos={[
            { etiqueta: "Vehículos", href: "/flotilla/vehiculos" },
            {
              etiqueta: vehiculo.numeroEconomico,
              href: `/flotilla/vehiculos/${vehiculo.id}`,
            },
            { etiqueta: "Corregir" },
          ]}
        />
      }
    >
      <AvisosDeFlotilla error={error} />
      <FormularioDeCorreccionDeVehiculo vehiculo={vehiculo} />
    </PaginaDePanel>
  );
}

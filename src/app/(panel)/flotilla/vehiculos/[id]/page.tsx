import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import {
  AvisosDeFlotilla,
  CombustibleDeVehiculo,
  comoVehiculoId,
  consultasDeViajes,
  controlDeCombustible,
  FichaDeVehiculo,
} from "@/modules/flotilla";
import { contextoActual } from "@/shared/auth";
import { puedeAdministrarFlotilla } from "@/shared/auth/roles";
import {
  EnlaceDeAccion,
  Migaja,
  PaginaDePanel,
  PantallaDeMensaje,
} from "@/shared/ui";
import { avisosDe } from "../../avisos";

export const metadata: Metadata = { title: "Vehículo" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, unknown>>;
};

export default async function PaginaDeVehiculo({
  params,
  searchParams,
}: Props) {
  const contexto = await contextoActual();
  if (!contexto) {
    return <PantallaDeMensaje mensaje="No se pudo determinar su sesión." />;
  }

  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  // Una unidad de otro municipio no se lee bajo RLS: responde 404 (regla 8).
  const vehiculoId = comoVehiculoId(id.data);
  const ficha = await consultasDeViajes.ficha(vehiculoId, contexto);
  if (!ficha) notFound();
  const combustible = await controlDeCombustible.deVehiculo(
    vehiculoId,
    contexto,
  );
  const administra = puedeAdministrarFlotilla(contexto.usuario.rol);
  const corrige = administra && !ficha.vehiculo.bajaEn;
  const avisos = avisosDe(await searchParams);

  return (
    <PaginaDePanel
      titulo={ficha.vehiculo.numeroEconomico}
      ancho="detalle"
      accion={
        corrige ? (
          <div className="flex flex-wrap gap-2">
            <EnlaceDeAccion
              href={`/flotilla/vehiculos/${ficha.vehiculo.id}/qr`}
            >
              QR para el chofer
            </EnlaceDeAccion>
            <EnlaceDeAccion
              href={`/flotilla/vehiculos/${ficha.vehiculo.id}/corregir`}
            >
              Corregir datos
            </EnlaceDeAccion>
          </div>
        ) : undefined
      }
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
      <AvisosDeFlotilla {...avisos} />
      <FichaDeVehiculo ficha={ficha} />
      <CombustibleDeVehiculo
        vehiculoId={ficha.vehiculo.id}
        {...combustible}
        puedeAnular={administra}
      />
    </PaginaDePanel>
  );
}

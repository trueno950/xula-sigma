import type { Metadata } from "next";
import {
  AvisosDeFlotilla,
  FormularioDeAltaDeVehiculo,
} from "@/modules/flotilla";
import { contextoActual } from "@/shared/auth";
import { puedeAdministrarFlotilla } from "@/shared/auth/roles";
import { Migaja, PaginaDePanel, PantallaDeMensaje } from "@/shared/ui";
import { avisosDe } from "../../avisos";

export const metadata: Metadata = { title: "Registrar vehículo" };

type Props = { searchParams: Promise<Record<string, unknown>> };

export default async function PaginaDeAltaDeVehiculo({ searchParams }: Props) {
  const contexto = await contextoActual();
  if (!contexto) {
    return <PantallaDeMensaje mensaje="No se pudo determinar su sesión." />;
  }
  if (!puedeAdministrarFlotilla(contexto.usuario.rol)) {
    return (
      <PantallaDeMensaje mensaje="Su rol no tiene permiso para registrar vehículos." />
    );
  }
  const { error } = avisosDe(await searchParams);

  return (
    <PaginaDePanel
      titulo="Registrar vehículo"
      ancho="formulario"
      migaja={
        <Migaja
          etiqueta="Ruta"
          pasos={[
            { etiqueta: "Vehículos", href: "/flotilla/vehiculos" },
            { etiqueta: "Registrar vehículo" },
          ]}
        />
      }
    >
      <AvisosDeFlotilla error={error} />
      <FormularioDeAltaDeVehiculo />
    </PaginaDePanel>
  );
}

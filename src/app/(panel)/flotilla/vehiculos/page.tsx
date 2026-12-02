import type { Metadata } from "next";
import {
  AvisosDeFlotilla,
  BajaDeRegistro,
  darDeBajaVehiculoAction,
  gestionDeVehiculos,
  ListadoDeVehiculos,
  PestanasDeFlotilla,
} from "@/modules/flotilla";
import { contextoActual } from "@/shared/auth";
import { puedeAdministrarFlotilla } from "@/shared/auth/roles";
import {
  EnlaceDeAccion,
  Migaja,
  PaginaDePanel,
  PantallaDeMensaje,
} from "@/shared/ui";
import { avisosDe } from "../avisos";

export const metadata: Metadata = { title: "Vehículos" };

type Props = { searchParams: Promise<Record<string, unknown>> };

export default async function PaginaDeVehiculos({ searchParams }: Props) {
  const contexto = await contextoActual();
  if (!contexto) {
    return <PantallaDeMensaje mensaje="No se pudo determinar su sesión." />;
  }

  const [vehiculos, avisos] = await Promise.all([
    gestionDeVehiculos.listar(contexto),
    searchParams.then(avisosDe),
  ]);
  const administra = puedeAdministrarFlotilla(contexto.usuario.rol);
  const disponibles = vehiculos
    .filter((vehiculo) => !vehiculo.bajaEn && !vehiculo.enViaje)
    .map((vehiculo) => ({
      valor: vehiculo.id,
      etiqueta: `${vehiculo.numeroEconomico} · ${vehiculo.descripcion}`,
    }));

  return (
    <PaginaDePanel
      titulo="Vehículos"
      migaja={
        <Migaja
          etiqueta="Ruta"
          pasos={[
            { etiqueta: "Flotilla", href: "/flotilla" },
            { etiqueta: "Vehículos" },
          ]}
        />
      }
      accion={
        administra ? (
          <EnlaceDeAccion href="/flotilla/vehiculos/alta" variante="primaria">
            Registrar vehículo
          </EnlaceDeAccion>
        ) : undefined
      }
    >
      <PestanasDeFlotilla actual="vehiculos" />
      <AvisosDeFlotilla {...avisos} />
      {vehiculos.length === 0 ? (
        <p className="text-[15px] text-caliza-apagada">
          Todavía no hay vehículos registrados.
        </p>
      ) : (
        <ListadoDeVehiculos vehiculos={vehiculos} />
      )}
      {administra ? (
        <BajaDeRegistro
          titulo="Dar de baja un vehículo"
          campo="vehiculoId"
          etiqueta="Vehículo"
          opciones={disponibles}
          accion={darDeBajaVehiculoAction}
        />
      ) : null}
    </PaginaDePanel>
  );
}

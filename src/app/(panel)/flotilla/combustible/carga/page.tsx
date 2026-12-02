import type { Metadata } from "next";
import {
  AvisosDeFlotilla,
  FormularioDeCarga,
  gestionDeVehiculos,
} from "@/modules/flotilla";
import { contextoActual } from "@/shared/auth";
import { puedeEscribir } from "@/shared/auth/roles";
import { Migaja, PaginaDePanel, PantallaDeMensaje } from "@/shared/ui";
import { avisosDe } from "../../avisos";

export const metadata: Metadata = { title: "Registrar carga" };

type Props = { searchParams: Promise<Record<string, unknown>> };

export default async function PaginaDeCarga({ searchParams }: Props) {
  const contexto = await contextoActual();
  if (!contexto) {
    return <PantallaDeMensaje mensaje="No se pudo determinar su sesión." />;
  }
  if (!puedeEscribir(contexto.usuario.rol)) {
    return (
      <PantallaDeMensaje mensaje="Su rol no tiene permiso para registrar cargas." />
    );
  }

  const [vehiculos, { error }] = await Promise.all([
    gestionDeVehiculos.listar(contexto),
    searchParams.then(avisosDe),
  ]);
  const activos = vehiculos.filter((vehiculo) => !vehiculo.bajaEn);

  return (
    <PaginaDePanel
      titulo="Registrar carga"
      ancho="formulario"
      migaja={
        <Migaja
          etiqueta="Ruta"
          pasos={[
            { etiqueta: "Combustible", href: "/flotilla/combustible" },
            { etiqueta: "Registrar carga" },
          ]}
        />
      }
    >
      <AvisosDeFlotilla error={error} />
      {activos.length === 0 ? (
        <p className="text-[15px] text-caliza-apagada">
          No hay unidades activas a las cuales cargar.
        </p>
      ) : (
        <FormularioDeCarga vehiculos={activos} />
      )}
    </PaginaDePanel>
  );
}

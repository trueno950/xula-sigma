import type { Metadata } from "next";
import {
  AvisosDeFlotilla,
  FormularioDeSalida,
  gestionDeChoferes,
  gestionDeVehiculos,
} from "@/modules/flotilla";
import { contextoActual } from "@/shared/auth";
import { puedeEscribir } from "@/shared/auth/roles";
import { Migaja, PaginaDePanel, PantallaDeMensaje } from "@/shared/ui";
import { avisosDe } from "../avisos";

export const metadata: Metadata = { title: "Registrar salida" };

type Props = { searchParams: Promise<Record<string, unknown>> };

export default async function PaginaDeSalida({ searchParams }: Props) {
  const contexto = await contextoActual();
  if (!contexto) {
    return <PantallaDeMensaje mensaje="No se pudo determinar su sesión." />;
  }
  if (!puedeEscribir(contexto.usuario.rol)) {
    return (
      <PantallaDeMensaje mensaje="Su rol no tiene permiso para registrar viajes." />
    );
  }

  const [vehiculos, choferes, { error }] = await Promise.all([
    gestionDeVehiculos.listar(contexto),
    gestionDeChoferes.listar(contexto),
    searchParams.then(avisosDe),
  ]);
  const disponibles = vehiculos.filter((v) => !v.bajaEn && !v.enViaje);
  const activos = choferes.filter((c) => !c.bajaEn);

  return (
    <PaginaDePanel
      titulo="Registrar salida"
      ancho="formulario"
      migaja={
        <Migaja
          etiqueta="Ruta"
          pasos={[
            { etiqueta: "Flotilla", href: "/flotilla" },
            { etiqueta: "Registrar salida" },
          ]}
        />
      }
    >
      <AvisosDeFlotilla error={error} />
      {disponibles.length === 0 || activos.length === 0 ? (
        <p className="text-[15px] text-caliza-apagada">
          {disponibles.length === 0
            ? "No hay unidades disponibles: todas están en camino o de baja."
            : "No hay choferes activos registrados."}
        </p>
      ) : (
        <FormularioDeSalida vehiculos={disponibles} choferes={activos} />
      )}
    </PaginaDePanel>
  );
}

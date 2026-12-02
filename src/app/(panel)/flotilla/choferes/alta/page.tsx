import type { Metadata } from "next";
import { AvisosDeFlotilla, FormularioDeAltaDeChofer } from "@/modules/flotilla";
import { contextoActual } from "@/shared/auth";
import { puedeAdministrarFlotilla } from "@/shared/auth/roles";
import { Migaja, PaginaDePanel, PantallaDeMensaje } from "@/shared/ui";
import { avisosDe } from "../../avisos";

export const metadata: Metadata = { title: "Registrar chofer" };

type Props = { searchParams: Promise<Record<string, unknown>> };

export default async function PaginaDeAltaDeChofer({ searchParams }: Props) {
  const contexto = await contextoActual();
  if (!contexto) {
    return <PantallaDeMensaje mensaje="No se pudo determinar su sesión." />;
  }
  if (!puedeAdministrarFlotilla(contexto.usuario.rol)) {
    return (
      <PantallaDeMensaje mensaje="Su rol no tiene permiso para registrar choferes." />
    );
  }
  const { error } = avisosDe(await searchParams);

  return (
    <PaginaDePanel
      titulo="Registrar chofer"
      ancho="formulario"
      migaja={
        <Migaja
          etiqueta="Ruta"
          pasos={[
            { etiqueta: "Choferes", href: "/flotilla/choferes" },
            { etiqueta: "Registrar chofer" },
          ]}
        />
      }
    >
      <AvisosDeFlotilla error={error} />
      <FormularioDeAltaDeChofer />
    </PaginaDePanel>
  );
}

import type { Metadata } from "next";
import {
  AvisosDeFlotilla,
  BajaDeRegistro,
  darDeBajaChoferAction,
  gestionDeChoferes,
  ListadoDeChoferes,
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

export const metadata: Metadata = { title: "Choferes" };

type Props = { searchParams: Promise<Record<string, unknown>> };

export default async function PaginaDeChoferes({ searchParams }: Props) {
  const contexto = await contextoActual();
  if (!contexto) {
    return <PantallaDeMensaje mensaje="No se pudo determinar su sesión." />;
  }

  const [choferes, avisos] = await Promise.all([
    gestionDeChoferes.listar(contexto),
    searchParams.then(avisosDe),
  ]);
  const administra = puedeAdministrarFlotilla(contexto.usuario.rol);
  const activos = choferes
    .filter((chofer) => !chofer.bajaEn)
    .map((chofer) => ({ valor: chofer.id, etiqueta: chofer.nombre }));

  return (
    <PaginaDePanel
      titulo="Choferes"
      migaja={
        <Migaja
          etiqueta="Ruta"
          pasos={[
            { etiqueta: "Flotilla", href: "/flotilla" },
            { etiqueta: "Choferes" },
          ]}
        />
      }
      accion={
        administra ? (
          <EnlaceDeAccion href="/flotilla/choferes/alta" variante="primaria">
            Registrar chofer
          </EnlaceDeAccion>
        ) : undefined
      }
    >
      <PestanasDeFlotilla actual="choferes" />
      <AvisosDeFlotilla {...avisos} />
      {choferes.length === 0 ? (
        <p className="text-[15px] text-caliza-apagada">
          Todavía no hay choferes registrados.
        </p>
      ) : (
        <ListadoDeChoferes choferes={choferes} puedeCorregir={administra} />
      )}
      {administra ? (
        <BajaDeRegistro
          titulo="Dar de baja un chofer"
          campo="choferId"
          etiqueta="Chofer"
          opciones={activos}
          accion={darDeBajaChoferAction}
        />
      ) : null}
    </PaginaDePanel>
  );
}

import type { Metadata } from "next";
import {
  AvisosDeFlotilla,
  controlDeCombustible,
  FiltrosDeCargas,
  gestionDeVehiculos,
  LIMITE_DE_CARGAS,
  ListadoDeCargas,
  PestanasDeFlotilla,
} from "@/modules/flotilla";
import { contextoActual } from "@/shared/auth";
import { puedeEscribir } from "@/shared/auth/roles";
import {
  EnlaceDeAccion,
  Migaja,
  PaginaDePanel,
  PantallaDeMensaje,
} from "@/shared/ui";
import { avisosDe } from "../avisos";
import { filtrosDeCargasDe } from "./parametros";

export const metadata: Metadata = { title: "Combustible" };

type Props = { searchParams: Promise<Record<string, unknown>> };

export default async function PaginaDeCombustible({ searchParams }: Props) {
  const contexto = await contextoActual();
  if (!contexto) {
    return <PantallaDeMensaje mensaje="No se pudo determinar su sesión." />;
  }

  const parametros = await searchParams;
  const filtros = filtrosDeCargasDe(parametros);
  const [cargas, vehiculos] = await Promise.all([
    controlDeCombustible.listar(filtros, contexto),
    gestionDeVehiculos.listar(contexto),
  ]);

  return (
    <PaginaDePanel
      titulo="Combustible"
      descripcion="Cada carga con sus litros y su kilometraje, y lo que rinde cada unidad."
      migaja={
        <Migaja
          etiqueta="Ruta"
          pasos={[
            { etiqueta: "Flotilla", href: "/flotilla" },
            { etiqueta: "Combustible" },
          ]}
        />
      }
      accion={
        puedeEscribir(contexto.usuario.rol) ? (
          <EnlaceDeAccion
            href="/flotilla/combustible/carga"
            variante="primaria"
          >
            Registrar carga
          </EnlaceDeAccion>
        ) : undefined
      }
    >
      <PestanasDeFlotilla actual="combustible" />
      <AvisosDeFlotilla {...avisosDe(parametros)} />
      <FiltrosDeCargas filtros={filtros} vehiculos={vehiculos} />
      {cargas.length === 0 ? (
        <p className="text-[15px] text-caliza-apagada">
          No hay cargas con esos filtros.
        </p>
      ) : (
        <>
          <ListadoDeCargas cargas={cargas} />
          {cargas.length === LIMITE_DE_CARGAS ? (
            <p className="text-[13px] text-caliza-apagada">
              Se muestran las {LIMITE_DE_CARGAS} más recientes. Acote con los
              filtros para ver más atrás.
            </p>
          ) : null}
        </>
      )}
    </PaginaDePanel>
  );
}

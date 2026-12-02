import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { z } from "zod";
import {
  comoVehiculoId,
  consultasDeViajes,
  HojaDeQrDeUnidad,
} from "@/modules/flotilla";
import { contextoActual } from "@/shared/auth";
import { origenDelRequest } from "@/shared/auth/origen";
import { puedeAdministrarFlotilla } from "@/shared/auth/roles";
import { Migaja, PaginaDePanel, PantallaDeMensaje } from "@/shared/ui";

export const metadata: Metadata = { title: "QR de la unidad" };

type Props = { params: Promise<{ id: string }> };

/**
 * La hoja imprimible con el QR que abre la captura del chofer de esta unidad
 * (S4 de `captura-de-chofer`). Al imprimir, el layout esconde la navegacion.
 */
export default async function PaginaDeQrDeUnidad({ params }: Props) {
  const contexto = await contextoActual();
  if (!contexto) {
    return <PantallaDeMensaje mensaje="No se pudo determinar su sesión." />;
  }
  if (!puedeAdministrarFlotilla(contexto.usuario.rol)) {
    return (
      <PantallaDeMensaje mensaje="Su rol no tiene permiso para imprimir el QR de las unidades." />
    );
  }

  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  // Otro municipio no se lee bajo RLS; una unidad de baja ya no se captura.
  const ficha = await consultasDeViajes.ficha(
    comoVehiculoId(id.data),
    contexto,
  );
  if (!ficha || ficha.vehiculo.bajaEn) notFound();
  const url = `${origenDelRequest(await headers())}/chofer/${ficha.vehiculo.id}`;

  return (
    <PaginaDePanel
      titulo={`QR de ${ficha.vehiculo.numeroEconomico}`}
      ancho="detalle"
      migaja={
        <Migaja
          etiqueta="Ruta"
          pasos={[
            { etiqueta: "Vehículos", href: "/flotilla/vehiculos" },
            {
              etiqueta: ficha.vehiculo.numeroEconomico,
              href: `/flotilla/vehiculos/${ficha.vehiculo.id}`,
            },
            { etiqueta: "QR" },
          ]}
        />
      }
    >
      <p className="text-[15px] text-caliza-apagada print:hidden">
        Imprima esta hoja con la opción Imprimir del navegador y péguela dentro
        de la unidad, donde el chofer la vea.
      </p>
      <HojaDeQrDeUnidad
        url={url}
        numeroEconomico={ficha.vehiculo.numeroEconomico}
      />
    </PaginaDePanel>
  );
}

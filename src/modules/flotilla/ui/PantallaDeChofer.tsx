import { Boton, Campo, CampoDeLista, opcionesEtiquetadas } from "@/shared/ui";
import type { UnidadDelChofer } from "../application";
import { ETIQUETA_DE_MOTIVO_DE_VIAJE, MOTIVOS_DE_VIAJE } from "../domain";
import { cargaDelChoferAction } from "./actions/cargaDelChoferAction";
import { regresoDelChoferAction } from "./actions/regresoDelChoferAction";
import { salidaDelChoferAction } from "./actions/salidaDelChoferAction";
import { CampoDeFoto } from "./CampoDeFoto";
import { kilometros } from "./formatos";
import {
  type ChoferDeLaPantalla,
  IdentidadDelChofer,
} from "./IdentidadDelChofer";

const TITULO = "text-[1.25rem] font-semibold leading-[1.3] text-caliza-tinta";
const FOTO_DEL_TABLERO = "Obligatoria. Que se lea el kilometraje del tablero.";

type Props = {
  unidad: UnidadDelChofer;
  choferes: readonly ChoferDeLaPantalla[];
};

/**
 * La pantalla que abre el QR de la unidad (S5 de `captura-de-chofer`). Lo
 * que toca hacer va primero: «Salgo» si la unidad esta disponible y
 * «Regresé» si esta en viaje; la carga va plegada abajo. Cada formulario
 * es un POST nativo y lleva su propio nombre y PIN.
 */
export function PantallaDeChofer({ unidad, choferes }: Props) {
  const encabezado = (
    <header className="flex flex-col gap-1">
      <h1 className="font-mono text-[2.25rem] font-bold leading-none text-caliza-tinta">
        {unidad.numeroEconomico}
      </h1>
      <p className="text-[15px] text-caliza-apagada">{unidad.descripcion}</p>
    </header>
  );
  if (choferes.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        {encabezado}
        <p className="text-[1.125rem] text-caliza-tinta">
          Ningún chofer tiene PIN todavía. Pida en el palacio que le asignen
          uno.
        </p>
      </div>
    );
  }
  const unidadOculta = (
    <input type="hidden" name="vehiculoId" value={unidad.id} />
  );

  return (
    <div className="flex flex-col gap-8">
      {encabezado}
      {unidad.viajeAbierto ? (
        <section
          aria-labelledby="titulo-regreso"
          className="flex flex-col gap-4"
        >
          <h2 id="titulo-regreso" className={TITULO}>
            Regresé
          </h2>
          <form action={regresoDelChoferAction} className="flex flex-col gap-4">
            {unidadOculta}
            <IdentidadDelChofer prefijo="regreso" choferes={choferes} />
            <Campo
              id="regreso-km"
              name="kmLlegada"
              etiqueta="Km del tablero al regresar"
              ayuda={`Salió con ${kilometros(unidad.viajeAbierto.kmSalida)}.`}
              inputMode="numeric"
              tipografia="dato"
            />
            <CampoDeFoto
              id="regreso-foto"
              name="fotoDelOdometro"
              etiqueta="Foto del tablero"
              ayuda={FOTO_DEL_TABLERO}
            />
            <Boton type="submit" variante="primaria">
              Guardar regreso
            </Boton>
          </form>
        </section>
      ) : (
        <section
          aria-labelledby="titulo-salida"
          className="flex flex-col gap-4"
        >
          <h2 id="titulo-salida" className={TITULO}>
            Salgo
          </h2>
          <form action={salidaDelChoferAction} className="flex flex-col gap-4">
            {unidadOculta}
            <IdentidadDelChofer prefijo="salida" choferes={choferes} />
            <CampoDeLista
              id="salida-motivo"
              name="motivo"
              etiqueta="Motivo"
              marcador="Elija el motivo"
              required={false}
              opciones={opcionesEtiquetadas(
                MOTIVOS_DE_VIAJE,
                ETIQUETA_DE_MOTIVO_DE_VIAJE,
              )}
            />
            <Campo
              id="salida-destino"
              name="destino"
              etiqueta="¿A dónde va?"
              ayuda="Lugar o comisaría. Sin nombres de personas ni motivos de salud."
            />
            <Campo
              id="salida-km"
              name="kmSalida"
              etiqueta="Km del tablero al salir"
              ayuda={`El último registrado es ${kilometros(unidad.ultimoKm)}.`}
              inputMode="numeric"
              tipografia="dato"
            />
            <CampoDeFoto
              id="salida-foto"
              name="fotoDelOdometro"
              etiqueta="Foto del tablero"
              ayuda={FOTO_DEL_TABLERO}
            />
            <Boton type="submit" variante="primaria">
              Guardar salida
            </Boton>
          </form>
        </section>
      )}

      <details className="flex flex-col gap-4 border-t border-caliza-divisor pt-6">
        <summary className={`${TITULO} cursor-pointer`}>
          Cargué gasolina
        </summary>
        <form
          action={cargaDelChoferAction}
          className="mt-4 flex flex-col gap-4"
        >
          {unidadOculta}
          <IdentidadDelChofer prefijo="carga" choferes={choferes} />
          <Campo
            id="carga-litros"
            name="litros"
            etiqueta="Litros cargados"
            ayuda="Como dice el ticket, por ejemplo 40,5."
            inputMode="decimal"
            tipografia="dato"
          />
          <Campo
            id="carga-km"
            name="km"
            etiqueta="Km del tablero"
            inputMode="numeric"
            tipografia="dato"
          />
          <Campo
            id="carga-folio"
            name="folio"
            etiqueta="Folio del vale o ticket"
          />
          <CampoDeFoto
            id="carga-foto-odometro"
            name="fotoDelOdometro"
            etiqueta="Foto del tablero"
            ayuda={FOTO_DEL_TABLERO}
          />
          <CampoDeFoto
            id="carga-foto-ticket"
            name="fotoDelTicket"
            etiqueta="Foto del ticket o vale"
            ayuda="Obligatoria. Que se lean los litros y el folio."
          />
          <Boton type="submit" variante="primaria">
            Guardar carga
          </Boton>
        </form>
      </details>
    </div>
  );
}

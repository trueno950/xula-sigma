import type { Icon } from "@phosphor-icons/react";
import {
  HandHeart,
  HouseLine,
  MapPin,
  Plant,
  UsersThree,
} from "@phosphor-icons/react/ssr";
import type { TipoDeDocumento } from "../domain";

const ICONO_DE_TIPO: Record<TipoDeDocumento, Icon> = {
  VECINDAD: HouseLine,
  RESIDENCIA: MapPin,
  ORIGEN: Plant,
  BAJOS_RECURSOS: HandHeart,
  DEPENDENCIA_ECONOMICA: UsersThree,
};

/** El icono del tipo, decorativo: el nombre del tipo siempre va al lado. */
export function IconoDeConstancia({
  tipo,
  tamano = 18,
}: {
  tipo: TipoDeDocumento;
  tamano?: number;
}) {
  const Icono = ICONO_DE_TIPO[tipo];
  return (
    <Icono
      size={tamano}
      weight="duotone"
      aria-hidden="true"
      className="shrink-0"
    />
  );
}

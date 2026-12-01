import type { IconType } from 'react-icons';
import {
  LuBatteryFull,
  LuCable,
  LuCamera,
  LuCircuitBoard,
  LuMicrochip,
  LuPackage,
  LuPower,
  LuRectangleVertical,
  LuSmartphone,
  LuSmartphoneCharging,
  LuSpeaker,
  LuUsb,
  LuWrench,
} from 'react-icons/lu';
import type { CategoriaId } from '../catalog/categorias';

const ICONES: Record<CategoriaId, IconType> = {
  telas: LuSmartphone,
  baterias: LuBatteryFull,
  'placas-de-carga': LuCircuitBoard,
  tampas: LuRectangleVertical,
  flex: LuCable,
  conectores: LuUsb,
  cameras: LuCamera,
  gavetas: LuMicrochip,
  audio: LuSpeaker,
  botoes: LuPower,
  acessorios: LuSmartphoneCharging,
  ferramentas: LuWrench,
  outros: LuPackage,
};

export function IconeCategoria({ categoria, className }: { categoria: CategoriaId; className?: string }) {
  const Icone = ICONES[categoria] ?? LuPackage;
  return <Icone className={className} aria-hidden="true" />;
}

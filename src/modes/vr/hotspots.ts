import type { PointConnection } from '../../core/types';
import { HOTSPOT_DISTANCE, HOTSPOT_HEIGHT } from './constants';
import { facingCenterRotationY, yawToPosition } from './geometry';

/** Posicao e rotulo de uma seta da cena, prontos para desenhar. */
export interface HotspotLayout {
  targetSlug: string;
  label: string;
  position: [number, number, number];
  rotationY: number;
}

/** Converte as conexoes do ponto (plano 019) em setas posicionadas pelo `yaw`. */
export function layoutHotspots(connections: PointConnection[]): HotspotLayout[] {
  return connections.map((c) => ({
    targetSlug: c.target_slug,
    // o rotulo cadastrado pelo administrador vence; vazio usa o nome do destino
    label: c.label.trim() !== '' ? c.label : c.target_name,
    position: yawToPosition(c.yaw_degrees, HOTSPOT_DISTANCE, HOTSPOT_HEIGHT),
    rotationY: facingCenterRotationY(c.yaw_degrees),
  }));
}

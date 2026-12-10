import { Text } from '@react-three/drei';
import { useState } from 'react';
import {
  HOTSPOT_HOVER_SCALE,
  HOTSPOT_IDLE_OPACITY,
  HOTSPOT_LABEL_SIZE,
  HOTSPOT_RADIUS,
  HOTSPOT_SEGMENTS,
} from '../constants';
import type { HotspotLayout } from '../hotspots';

interface HotspotProps {
  layout: HotspotLayout;
  onSelect: (targetSlug: string) => void;
}

/**
 * Seta para um ponto vizinho. O `onClick` fica no `mesh`: a @react-three/xr converte o raio
 * do controle do Quest e o toque em eventos de ponteiro, entao mouse, toque e controle usam
 * o mesmo codigo.
 */
export function Hotspot({ layout, onSelect }: HotspotProps) {
  const [hovered, setHovered] = useState(false);
  return (
    <group position={layout.position} rotation-y={layout.rotationY}>
      <mesh
        onClick={() => {
          onSelect(layout.targetSlug);
        }}
        onPointerOver={() => {
          setHovered(true);
        }}
        onPointerOut={() => {
          setHovered(false);
        }}
        scale={hovered ? HOTSPOT_HOVER_SCALE : 1}
      >
        <circleGeometry args={[HOTSPOT_RADIUS, HOTSPOT_SEGMENTS]} />
        <meshBasicMaterial transparent opacity={hovered ? 1 : HOTSPOT_IDLE_OPACITY} />
      </mesh>
      <Text position={[0, HOTSPOT_RADIUS * 2, 0]} fontSize={HOTSPOT_LABEL_SIZE} anchorX="center">
        {layout.label}
      </Text>
    </group>
  );
}

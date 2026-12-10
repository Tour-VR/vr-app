import { OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { XR, createXRStore, useXR } from '@react-three/xr';
import { Suspense } from 'react';
import type { Texture } from 'three';
import { CAMERA_FOV, CAMERA_START, ORBIT_ROTATE_SPEED } from '../constants';
import type { HotspotLayout } from '../hotspots';
import { Hotspot } from './Hotspot';
import { InfoPanel3D } from './InfoPanel3D';
import { PanoramaSphere } from './PanoramaSphere';

/**
 * Sessao WebXR da cena. `emulate: false` desliga o emulador de Quest que a biblioteca
 * injeta em localhost: sem ele, o botao "Entrar em VR" so aparece com WebXR de verdade.
 */
export const xrStore = createXRStore({ emulate: false });

interface VrCanvasProps {
  texture: Texture;
  name: string;
  summary: string;
  navigationError: string | null;
  hotspots: HotspotLayout[];
  onNavigate: (targetSlug: string) => void;
}

/** Arrastar para olhar em volta, so fora do VR: dentro dele, a cabeca controla a camera. */
function LookAroundControls() {
  const session = useXR((state) => state.session);
  if (session) return null;
  return <OrbitControls enableZoom={false} enablePan={false} rotateSpeed={ORBIT_ROTATE_SPEED} />;
}

export function VrCanvas(props: VrCanvasProps) {
  const { texture, name, summary, navigationError, hotspots, onNavigate } = props;
  return (
    <Canvas camera={{ position: CAMERA_START, fov: CAMERA_FOV }} data-testid="vr-canvas">
      <XR store={xrStore}>
        <PanoramaSphere texture={texture} />
        {/*
          O `Text` do drei suspende enquanto carrega a fonte. Sem este Suspense local, a
          suspensao sobe ate o Suspense da rota e troca a cena por "Carregando…".
        */}
        <Suspense fallback={null}>
          <InfoPanel3D name={name} summary={summary} navigationError={navigationError} />
          {hotspots.map((layout) => (
            <Hotspot key={layout.targetSlug} layout={layout} onSelect={onNavigate} />
          ))}
        </Suspense>
        <LookAroundControls />
      </XR>
    </Canvas>
  );
}

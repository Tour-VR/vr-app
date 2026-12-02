import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PointHeader } from '../../core/components/PointHeader';
import { ROUTES } from '../../core/constants/routes';
import type { PointDetail } from '../../core/types';
import { useImmersiveVrSupport } from './hooks/useImmersiveVrSupport';
import { xrStore } from './scene/VrCanvas';

interface SceneOverlayProps {
  point: PointDetail;
  navigationError: string | null;
}

/** Painel HTML recolhivel sobre a cena: nome, resumo, entrada em VR e aviso de navegacao. */
export function SceneOverlay({ point, navigationError }: SceneOverlayProps) {
  const vrSupported = useImmersiveVrSupport();
  const [infoOpen, setInfoOpen] = useState(true);

  return (
    <div className="absolute inset-x-3 top-3 mx-auto flex max-w-prose flex-col gap-3 rounded-lg bg-white/90 p-4 text-base">
      {infoOpen ? <PointHeader name={point.name} summary={point.summary} /> : null}
      {navigationError !== null ? (
        <p role="alert" className="font-medium text-red-800">
          {navigationError}
        </p>
      ) : null}
      <p className="text-gray-700">Arraste para olhar em volta.</p>
      <div className="flex flex-wrap items-center gap-3">
        {vrSupported ? (
          <button
            type="button"
            onClick={() => void xrStore.enterVR()}
            className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white"
          >
            Entrar em VR
          </button>
        ) : null}
        <button
          type="button"
          aria-expanded={infoOpen}
          onClick={() => {
            setInfoOpen((open) => !open);
          }}
          className="text-blue-700 underline"
        >
          {infoOpen ? 'Ocultar informações' : 'Mostrar informações'}
        </button>
        <Link to={ROUTES.vr} className="text-blue-700 underline">
          Voltar à lista
        </Link>
      </div>
    </div>
  );
}

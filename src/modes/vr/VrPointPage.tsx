import { useCallback, useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorState } from '../../core/components/ErrorState';
import { LoadingState } from '../../core/components/LoadingState';
import { ROUTES } from '../../core/constants/routes';
import { useRegisterVisit } from '../../core/hooks/useRegisterVisit';
import { PointNotFound } from '../ar/PointNotFound';
import { type VrTour, type VrTourView, useVrTour } from './hooks/useVrTour';
import { layoutHotspots } from './hotspots';
import { VrCanvas } from './scene/VrCanvas';
import { SceneOverlay } from './SceneOverlay';

function NoPanorama({ slug }: { slug: string }) {
  return (
    <main className="mx-auto flex max-w-prose flex-col gap-4 px-4 py-10 text-base">
      <p className="text-gray-800">Este ponto ainda não tem visita 360°.</p>
      <Link to={ROUTES.point(slug)} className="text-blue-700 underline">
        Ver a página do ponto
      </Link>
    </main>
  );
}

interface PanoramaSceneProps {
  view: VrTourView;
  navigationError: string | null;
  onNavigate: (targetSlug: string) => void;
}

function PanoramaScene({ view, navigationError, onNavigate }: PanoramaSceneProps) {
  const { point, texture } = view;
  const hotspots = useMemo(() => layoutHotspots(point.connections), [point.connections]);
  return (
    <div className="relative h-dvh w-full bg-black">
      <VrCanvas
        texture={texture}
        name={point.name}
        summary={point.summary}
        navigationError={navigationError}
        hotspots={hotspots}
        onNavigate={onNavigate}
      />
      <SceneOverlay
        point={point}
        navigationError={navigationError}
        hotspots={hotspots}
        onNavigate={onNavigate}
      />
    </div>
  );
}

/**
 * Navegacao entre pontos: a URL acompanha o ponto (voltar do navegador funciona). Se o
 * vizinho falhar, a URL volta ao ponto que continua na tela, para que um novo clique no
 * mesmo vizinho tente de novo.
 */
function useTourNavigation(slug: string, tour: VrTour): (targetSlug: string) => void {
  const navigate = useNavigate();
  const shownSlug = tour.current?.point.slug;
  const failed = tour.navigationError !== null;
  useEffect(() => {
    if (failed && shownSlug !== undefined && shownSlug !== slug) {
      void navigate(ROUTES.vrPoint(shownSlug), { replace: true });
    }
  }, [failed, shownSlug, slug, navigate]);
  return useCallback(
    (targetSlug: string) => {
      void navigate(ROUTES.vrPoint(targetSlug));
    },
    [navigate],
  );
}

/**
 * Cena 360 do ponto (modo VR remoto), rota `/vr/:slug`. Carregamento e erro de pagina
 * inteira so aparecem na primeira carga: depois, a cena fica montada entre um ponto e
 * outro, para nao encerrar a sessao VR (plano 021).
 */
export function VrPointPage() {
  const { slug = '' } = useParams();
  const tour = useVrTour(slug);
  const onNavigate = useTourNavigation(slug, tour);
  useRegisterVisit(tour.current?.point.slug, 'vr', tour.status === 'ready');

  switch (tour.status) {
    case 'loading':
      return <LoadingState />;
    case 'not-found':
      return (
        <main className="mx-auto max-w-prose px-4">
          <PointNotFound />
        </main>
      );
    case 'no-panorama':
      return <NoPanorama slug={slug} />;
    case 'error':
      return (
        <main className="mx-auto max-w-prose px-4">
          <ErrorState onRetry={tour.retry} />
        </main>
      );
    case 'ready':
      return (
        <PanoramaScene
          view={tour.current}
          navigationError={tour.navigationError}
          onNavigate={onNavigate}
        />
      );
  }
}

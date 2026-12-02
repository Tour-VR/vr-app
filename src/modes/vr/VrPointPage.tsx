import { Link, useParams } from 'react-router-dom';
import { ErrorState } from '../../core/components/ErrorState';
import { LoadingState } from '../../core/components/LoadingState';
import { ROUTES } from '../../core/constants/routes';
import { useRegisterVisit } from '../../core/hooks/useRegisterVisit';
import { PointNotFound } from '../ar/PointNotFound';
import { type VrTourView, useVrTour } from './hooks/useVrTour';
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
}

function PanoramaScene({ view, navigationError }: PanoramaSceneProps) {
  const { point, texture } = view;
  return (
    <div className="relative h-dvh w-full bg-black">
      <VrCanvas
        texture={texture}
        name={point.name}
        summary={point.summary}
        navigationError={navigationError}
      />
      <SceneOverlay point={point} navigationError={navigationError} />
    </div>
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
      return <PanoramaScene view={tour.current} navigationError={tour.navigationError} />;
  }
}

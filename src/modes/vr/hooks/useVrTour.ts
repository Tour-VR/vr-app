import { useCallback, useEffect, useState } from 'react';
import type { Texture } from 'three';
import { isNotFound } from '../../../core/api/errors';
import { fetchPublicPoint } from '../../../core/api/points';
import type { PointDetail } from '../../../core/types';
import { NAVIGATION_ERROR_MS } from '../constants';
import { loadPanoramaTexture } from '../panoramaTexture';

/** Ponto na tela com o panorama ja carregado. */
export interface VrTourView {
  point: PointDetail;
  texture: Texture;
}

type FailureStatus = 'not-found' | 'no-panorama' | 'error';

export type VrTour =
  | { status: 'ready'; current: VrTourView; navigationError: string | null; retry: () => void }
  | { status: 'loading' | FailureStatus; current: null; navigationError: null; retry: () => void };

type Outcome = { status: 'ready'; view: VrTourView } | { status: FailureStatus };

/** Busca o ponto e carrega o panorama; so devolve `ready` com os dois prontos. */
async function loadView(slug: string): Promise<Outcome> {
  let point: PointDetail;
  try {
    point = await fetchPublicPoint(slug);
  } catch (error: unknown) {
    return { status: isNotFound(error) ? 'not-found' : 'error' };
  }
  if (point.panorama_url === null) return { status: 'no-panorama' };
  try {
    return {
      status: 'ready',
      view: { point, texture: await loadPanoramaTexture(point.panorama_url) },
    };
  } catch {
    return { status: 'error' };
  }
}

/** Nome do vizinho para o aviso: o cadastrado na conexao ou, sem ela, o proprio slug. */
function targetName(shown: VrTourView, slug: string): string {
  const connection = shown.point.connections.find((c) => c.target_slug === slug);
  return connection?.target_name ?? slug;
}

interface FirstLoadFailure {
  slug: string;
  attempt: number;
  status: FailureStatus;
}

/**
 * Visita 360 entre pontos (plano 021). Depois da primeira carga, trocar de `slug` mantem o
 * ponto atual na tela e carrega o proximo em segundo plano: a cena nunca desmonta, e a
 * sessao VR continua. Falha na troca mantem o atual e expoe `navigationError` por
 * `NAVIGATION_ERROR_MS`. Respostas de um slug abandonado sao descartadas.
 */
export function useVrTour(slug: string): VrTour {
  const [current, setCurrent] = useState<VrTourView | null>(null);
  const [failure, setFailure] = useState<FirstLoadFailure | null>(null);
  const [navigationError, setNavigationError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [requested, setRequested] = useState(slug);

  // Nova troca de ponto apaga o aviso da falha anterior (ajuste de estado durante o render).
  if (requested !== slug) {
    setRequested(slug);
    if (current?.point.slug !== slug) setNavigationError(null);
  }

  useEffect(() => {
    if (current?.point.slug === slug) return;
    let cancelled = false;
    void loadView(slug).then((outcome) => {
      if (cancelled) {
        if (outcome.status === 'ready') outcome.view.texture.dispose();
        return;
      }
      if (outcome.status === 'ready') {
        setCurrent(outcome.view);
        setNavigationError(null);
      } else if (current) {
        setNavigationError(`Não foi possível abrir ${targetName(current, slug)}.`);
      } else {
        setFailure({ slug, attempt, status: outcome.status });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [slug, attempt, current]);

  // Descarta a textura que saiu da tela (troca de ponto) e a ultima, ao desmontar.
  const texture = current?.texture;
  useEffect(() => () => texture?.dispose(), [texture]);

  useEffect(() => {
    if (navigationError === null) return;
    const timer = setTimeout(() => {
      setNavigationError(null);
    }, NAVIGATION_ERROR_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [navigationError]);

  const retry = useCallback(() => {
    setAttempt((value) => value + 1);
  }, []);

  if (current) return { status: 'ready', current, navigationError, retry };
  const failed = failure?.slug === slug && failure.attempt === attempt;
  return {
    status: failed ? failure.status : 'loading',
    current: null,
    navigationError: null,
    retry,
  };
}

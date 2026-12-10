import { act, renderHook, waitFor } from '@testing-library/react';
import { AxiosError, type AxiosResponse } from 'axios';
import type { Texture } from 'three';
import { fetchPublicPoint } from '../../../core/api/points';
import type { PointDetail } from '../../../core/types';
import { loadPanoramaTexture } from '../panoramaTexture';
import { useVrTour } from './useVrTour';

vi.mock('../../../core/api/points');
vi.mock('../panoramaTexture');

interface FakeTexture {
  dispose: ReturnType<typeof vi.fn>;
}

function point(slug: string, overrides: Partial<PointDetail> = {}): PointDetail {
  return {
    slug,
    name: `Nome ${slug}`,
    summary: '',
    history: '',
    media: [],
    panorama_url: `/media/${slug}.jpg`,
    connections: [],
    ...overrides,
  };
}

const A = point('a', {
  connections: [{ target_slug: 'b', target_name: 'Cantina', label: '', yaw_degrees: 90 }],
});
const B = point('b');

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function notFound(): AxiosError {
  return new AxiosError('404', undefined, undefined, undefined, { status: 404 } as AxiosResponse);
}

let textures: Record<string, FakeTexture> = {};

function renderTour(slug = 'a') {
  return renderHook(({ s }) => useVrTour(s), { initialProps: { s: slug } });
}

async function renderReady() {
  const rendered = renderTour();
  await waitFor(() => {
    expect(rendered.result.current.status).toBe('ready');
  });
  return rendered;
}

describe('useVrTour', () => {
  beforeEach(() => {
    textures = { '/media/a.jpg': { dispose: vi.fn() }, '/media/b.jpg': { dispose: vi.fn() } };
    vi.mocked(fetchPublicPoint).mockImplementation((slug) => Promise.resolve(slug === 'a' ? A : B));
    vi.mocked(loadPanoramaTexture).mockImplementation((url) =>
      Promise.resolve(textures[url] as unknown as Texture),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('primeira carga vai de loading a ready com ponto e textura', async () => {
    const { result } = renderTour();

    expect(result.current.status).toBe('loading');
    await waitFor(() => {
      expect(result.current.status).toBe('ready');
    });
    expect(result.current.current).toEqual({ point: A, texture: textures['/media/a.jpg'] });
    expect(loadPanoramaTexture).toHaveBeenCalledWith('/media/a.jpg');
  });

  it('ponto sem panorama vira no-panorama sem carregar textura', async () => {
    vi.mocked(fetchPublicPoint).mockResolvedValue(point('a', { panorama_url: null }));
    const { result } = renderTour();

    await waitFor(() => {
      expect(result.current.status).toBe('no-panorama');
    });
    expect(loadPanoramaTexture).not.toHaveBeenCalled();
  });

  it('404 vira not-found', async () => {
    vi.mocked(fetchPublicPoint).mockRejectedValue(notFound());
    const { result } = renderTour();

    await waitFor(() => {
      expect(result.current.status).toBe('not-found');
    });
  });

  it('falha do panorama vira error, e retry tenta de novo', async () => {
    vi.mocked(loadPanoramaTexture).mockRejectedValueOnce(new Error('rede'));
    const { result } = renderTour();

    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });
    act(() => {
      result.current.retry();
    });
    expect(result.current.status).toBe('loading');
    await waitFor(() => {
      expect(result.current.status).toBe('ready');
    });
  });

  it('troca de ponto mantem o atual ate o proximo carregar e descarta a textura antiga', async () => {
    const { result, rerender } = await renderReady();
    const pending = deferred<PointDetail>();
    vi.mocked(fetchPublicPoint).mockReturnValueOnce(pending.promise);

    rerender({ s: 'b' });
    expect(result.current.status).toBe('ready');
    expect(result.current.current?.point).toBe(A);

    await act(async () => {
      pending.resolve(B);
      await pending.promise;
    });
    await waitFor(() => {
      expect(result.current.current?.point).toBe(B);
    });
    expect(textures['/media/a.jpg'].dispose).toHaveBeenCalledTimes(1);
    expect(textures['/media/b.jpg'].dispose).not.toHaveBeenCalled();
  });

  it('descarta a textura atual ao desmontar', async () => {
    const { unmount } = await renderReady();

    unmount();
    expect(textures['/media/a.jpg'].dispose).toHaveBeenCalledTimes(1);
  });

  it('falha na troca mantem o atual e mostra o aviso com o nome por 4 s', async () => {
    const { result, rerender } = await renderReady();
    vi.useFakeTimers();
    vi.mocked(fetchPublicPoint).mockRejectedValueOnce(new Error('rede'));

    rerender({ s: 'b' });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(result.current.current?.point).toBe(A);
    expect(result.current.navigationError).toBe('Não foi possível abrir Cantina.');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3999);
    });
    expect(result.current.navigationError).not.toBeNull();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(result.current.navigationError).toBeNull();
    expect(result.current.current?.point).toBe(A);
  });

  it('nova troca apaga o aviso anterior; voltar ao ponto atual o mantem', async () => {
    const { result, rerender } = await renderReady();
    vi.mocked(fetchPublicPoint).mockRejectedValueOnce(new Error('rede'));
    rerender({ s: 'b' });
    await waitFor(() => {
      expect(result.current.navigationError).toBe('Não foi possível abrir Cantina.');
    });

    rerender({ s: 'a' });
    expect(result.current.navigationError).toBe('Não foi possível abrir Cantina.');

    vi.mocked(fetchPublicPoint).mockReturnValueOnce(new Promise(() => undefined));
    rerender({ s: 'b' });
    expect(result.current.navigationError).toBeNull();
    expect(result.current.current?.point).toBe(A);
  });

  it('vizinho sem conexao cadastrada usa o slug no aviso', async () => {
    const { result, rerender } = await renderReady();
    vi.mocked(fetchPublicPoint).mockResolvedValueOnce(point('z', { panorama_url: null }));

    rerender({ s: 'z' });
    await waitFor(() => {
      expect(result.current.navigationError).toBe('Não foi possível abrir z.');
    });
  });

  it('ignora a resposta atrasada de um slug abandonado e descarta a textura dela', async () => {
    const { result, rerender } = await renderReady();
    const slow = deferred<PointDetail>();
    vi.mocked(fetchPublicPoint).mockReturnValueOnce(slow.promise);

    rerender({ s: 'b' });
    rerender({ s: 'a' });
    await act(async () => {
      slow.resolve(B);
      await slow.promise;
    });

    await waitFor(() => {
      expect(textures['/media/b.jpg'].dispose).toHaveBeenCalledTimes(1);
    });
    expect(result.current.current?.point).toBe(A);
    expect(result.current.navigationError).toBeNull();
  });
});

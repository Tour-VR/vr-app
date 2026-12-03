import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Texture } from 'three';
import { fetchPublicPoint } from '../../core/api/points';
import { registerVisit } from '../../core/api/visits';
import type { PointDetail } from '../../core/types';
import { useImmersiveVrSupport } from './hooks/useImmersiveVrSupport';
import { loadPanoramaTexture } from './panoramaTexture';
import { VrPointPage } from './VrPointPage';

vi.mock('../../core/api/points');
vi.mock('../../core/api/visits');
vi.mock('./panoramaTexture');
vi.mock('./hooks/useImmersiveVrSupport');

// Conta montagens do canvas: desmontar encerraria a sessao VR no Quest (plano 021).
const canvasLife = vi.hoisted(() => ({ mounts: 0, unmounts: 0 }));
vi.mock('./scene/VrCanvas', async () => {
  const { useEffect } = await import('react');
  return {
    VrCanvas: () => {
      useEffect(() => {
        canvasLife.mounts += 1;
        return () => {
          canvasLife.unmounts += 1;
        };
      }, []);
      return <div data-testid="vr-canvas" />;
    },
    xrStore: { enterVR: vi.fn() },
  };
});

const BIBLIOTECA: PointDetail = {
  slug: 'biblioteca',
  name: 'Biblioteca Central',
  summary: 'Livros e estudo',
  history: '',
  media: [],
  panorama_url: '/media/biblioteca.jpg',
  connections: [{ target_slug: 'cantina', target_name: 'Cantina', label: '', yaw_degrees: 90 }],
};
const CANTINA: PointDetail = {
  ...BIBLIOTECA,
  slug: 'cantina',
  name: 'Cantina',
  panorama_url: '/media/cantina.jpg',
  connections: [],
};

function LocationProbe() {
  return <p data-testid="location">{useLocation().pathname}</p>;
}

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/vr/biblioteca']}>
      <Routes>
        <Route path="/vr/:slug" element={<VrPointPage />} />
      </Routes>
      <LocationProbe />
    </MemoryRouter>,
  );
}

describe('VrPointPage — navegacao entre pontos', () => {
  beforeEach(() => {
    canvasLife.mounts = 0;
    canvasLife.unmounts = 0;
    vi.mocked(registerVisit).mockReset().mockResolvedValue(undefined);
    vi.mocked(useImmersiveVrSupport).mockReturnValue(false);
    vi.mocked(loadPanoramaTexture).mockReset().mockResolvedValue(new Texture());
    vi.mocked(fetchPublicPoint)
      .mockReset()
      .mockImplementation((slug) => Promise.resolve(slug === 'cantina' ? CANTINA : BIBLIOTECA));
  });

  it('"Ir para" muda a URL, troca o ponto sem desmontar a cena e registra as duas visitas', async () => {
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Cantina' }));

    expect(await screen.findByRole('heading', { name: 'Cantina' })).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/vr/cantina');
    expect(screen.queryByRole('navigation', { name: 'Ir para:' })).not.toBeInTheDocument();
    expect(canvasLife).toEqual({ mounts: 1, unmounts: 0 });
    expect(registerVisit).toHaveBeenNthCalledWith(1, 'biblioteca', 'vr');
    expect(registerVisit).toHaveBeenNthCalledWith(2, 'cantina', 'vr');
  });

  it('enquanto o vizinho carrega, o ponto atual continua na tela', async () => {
    renderPage();
    const button = await screen.findByRole('button', { name: 'Cantina' });
    vi.mocked(fetchPublicPoint).mockReturnValueOnce(new Promise(() => undefined));

    await userEvent.click(button);
    expect(screen.getByTestId('location')).toHaveTextContent('/vr/cantina');
    expect(screen.getByRole('heading', { name: 'Biblioteca Central' })).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(canvasLife.unmounts).toBe(0);
  });

  it('falha ao abrir o vizinho mantem o ponto, mostra o aviso e devolve a URL', async () => {
    renderPage();
    const button = await screen.findByRole('button', { name: 'Cantina' });
    vi.mocked(fetchPublicPoint).mockRejectedValueOnce(new Error('rede'));

    await userEvent.click(button);
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível abrir Cantina.');
    expect(screen.getByRole('heading', { name: 'Biblioteca Central' })).toBeInTheDocument();
    expect(await screen.findByTestId('location')).toHaveTextContent('/vr/biblioteca');
    expect(canvasLife.unmounts).toBe(0);
    expect(registerVisit).toHaveBeenCalledTimes(1);
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConnectionsList } from './ConnectionsList';
import type { HotspotLayout } from './hotspots';

function hotspot(targetSlug: string, label: string): HotspotLayout {
  return { targetSlug, label, position: [0, 0, 0], rotationY: 0 };
}

const HOTSPOTS = [hotspot('cantina', 'Cantina'), hotspot('reitoria', 'Reitoria')];

describe('ConnectionsList', () => {
  it('mostra o titulo e um botao por conexao', () => {
    render(<ConnectionsList hotspots={HOTSPOTS} onNavigate={vi.fn()} />);

    expect(screen.getByRole('navigation', { name: 'Ir para:' })).toBeInTheDocument();
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Cantina',
      'Reitoria',
    ]);
  });

  it('clique chama onNavigate com o slug do destino', async () => {
    const onNavigate = vi.fn();
    render(<ConnectionsList hotspots={HOTSPOTS} onNavigate={onNavigate} />);

    await userEvent.click(screen.getByRole('button', { name: 'Reitoria' }));
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith('reitoria');
  });

  it('funciona pelo teclado (Tab e Enter)', async () => {
    const onNavigate = vi.fn();
    render(<ConnectionsList hotspots={HOTSPOTS} onNavigate={onNavigate} />);

    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Cantina' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith('cantina');
  });

  it('sem conexoes nao renderiza nada', () => {
    const { container } = render(<ConnectionsList hotspots={[]} onNavigate={vi.fn()} />);

    expect(container).toBeEmptyDOMElement();
  });
});

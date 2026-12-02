import type { PointConnection } from '../../core/types';
import { facingCenterRotationY, yawToPosition } from './geometry';
import { layoutHotspots } from './hotspots';

function connection(overrides: Partial<PointConnection> = {}): PointConnection {
  return {
    target_slug: 'cantina',
    target_name: 'Cantina',
    label: '',
    yaw_degrees: 90,
    ...overrides,
  };
}

describe('layoutHotspots', () => {
  it('posiciona a seta pelo yaw, a 8 m e 1,2 m abaixo dos olhos, virada para o centro', () => {
    const [layout] = layoutHotspots([connection({ yaw_degrees: 90 })]);

    expect(layout.targetSlug).toBe('cantina');
    expect(layout.position).toEqual(yawToPosition(90, 8, -1.2));
    expect(layout.position[0]).toBeCloseTo(8);
    expect(layout.rotationY).toBe(facingCenterRotationY(90));
  });

  it('-90 fica a esquerda e 180 atras', () => {
    const [left, behind] = layoutHotspots([
      connection({ yaw_degrees: -90 }),
      connection({ yaw_degrees: 180 }),
    ]);

    expect(left.position[0]).toBeCloseTo(-8);
    expect(behind.position[2]).toBeCloseTo(8);
  });

  it('rotulo personalizado vence o nome do destino', () => {
    const [layout] = layoutHotspots([connection({ label: 'Ir para a cantina' })]);

    expect(layout.label).toBe('Ir para a cantina');
  });

  it('rotulo vazio ou so com espacos usa o nome do destino', () => {
    const layouts = layoutHotspots([connection({ label: '' }), connection({ label: '   ' })]);

    expect(layouts.map((l) => l.label)).toEqual(['Cantina', 'Cantina']);
  });

  it('lista vazia vira lista vazia', () => {
    expect(layoutHotspots([])).toEqual([]);
  });
});

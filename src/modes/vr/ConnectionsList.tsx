import type { HotspotLayout } from './hotspots';

interface ConnectionsListProps {
  hotspots: HotspotLayout[];
  onNavigate: (targetSlug: string) => void;
}

/**
 * As mesmas setas da cena como botoes HTML ("Ir para:"): acessivel por teclado e leitor de
 * tela. Sem conexoes, nao renderiza nada.
 */
export function ConnectionsList({ hotspots, onNavigate }: ConnectionsListProps) {
  if (hotspots.length === 0) return null;
  return (
    <nav aria-labelledby="vr-connections-title" className="flex flex-col gap-2">
      <h2 id="vr-connections-title" className="font-semibold text-gray-900">
        Ir para:
      </h2>
      <ul className="flex flex-wrap gap-2">
        {hotspots.map((hotspot) => (
          <li key={hotspot.targetSlug}>
            <button
              type="button"
              onClick={() => {
                onNavigate(hotspot.targetSlug);
              }}
              className="rounded-lg border border-blue-700 px-3 py-1 text-blue-700 hover:bg-blue-50"
            >
              {hotspot.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

import { formatPrice, type BuildLine, type PhysicsResult } from '../api';

export function encodeBuildToUrl(name: string, items: BuildLine[]): string {
  const payload = {
    n: name,
    i: items.map((x) => [x.product.id, x.quantity]),
  };
  const json = JSON.stringify(payload);
  const b64 = btoa(unescape(encodeURIComponent(json)));
  const url = new URL(window.location.href);
  url.pathname = '/checker';
  url.search = `?b=${encodeURIComponent(b64)}`;
  return url.toString();
}

export function decodeBuildFromSearch(search: string): { name: string; items: { productId: number; quantity: number }[] } | null {
  const params = new URLSearchParams(search);
  const raw = params.get('b');
  if (!raw) return null;
  try {
    const json = decodeURIComponent(escape(atob(raw)));
    const parsed = JSON.parse(json) as { n?: string; i?: [number, number][] };
    if (!Array.isArray(parsed.i)) return null;
    return {
      name: typeof parsed.n === 'string' && parsed.n.trim() ? parsed.n : 'Спільна збірка',
      items: parsed.i
        .filter((pair) => Array.isArray(pair) && Number.isInteger(pair[0]) && Number.isInteger(pair[1]))
        .map(([productId, quantity]) => ({ productId, quantity })),
    };
  } catch {
    return null;
  }
}

export function downloadBuildCsv(name: string, items: BuildLine[], physics?: PhysicsResult) {
  const rows = [
    ['Категорія', 'Назва компонента', 'Бренд', 'SKU', 'Кількість', 'Ціна за од. (USD)', 'Сума (USD)'],
    ...items.map((it) => [
      it.product.categorySlug,
      it.product.name,
      it.product.brand ?? '',
      it.product.sku,
      String(it.quantity),
      (it.product.priceCents / 100).toFixed(2),
      ((it.product.priceCents * it.quantity) / 100).toFixed(2),
    ]),
  ];
  if (physics) {
    rows.push([]);
    rows.push(['Злітна вага (г)', String(physics.takeoffWeightG), 'Час польоту (хв)', String(physics.mixedFlightTimeMin), 'Тягоозброєність', `${physics.thrustToWeightRatio}:1`]);
  }
  const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${name.replace(/[^\p{L}\p{N}_-]+/gu, '_') || 'technokit-build'}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

export function printBuildSpecSheet() {
  window.print();
}

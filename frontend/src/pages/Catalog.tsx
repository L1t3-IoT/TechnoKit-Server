import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, formatPrice, type Annotation, type Category, type Product, type ProductsPage } from '../api';
import { Icon } from '../icons';
import ProductThumb from '../components/ProductThumb';
import { useBuild } from '../state/build';

const SORTS = [
  ['recommended', 'Рекомендовані'], ['price_asc', 'Ціна: від низької'],
  ['price_desc', 'Ціна: від високої'], ['name', 'За назвою'],
] as const;
const VOLTS = [[4, '4S / 14.8 В'], [6, '6S / 22.2 В'], [8, '8S / 29.6 В']] as const;
const PAGE_SIZE = 9;

const SPEC_NAMES: Record<string, string> = {
  wheelbase_mm: 'Колісна база, мм',
  max_prop_inch: 'Макс. пропелер, ″',
  stack_mounts: 'Кріплення стеку',
  stack_mount: 'Кріплення стеку',
  motor_mounts: 'Кріплення моторів',
  motor_mount: 'Кріплення моторів',
  arm_mm: 'Товщина променів, мм',
  weight_g: 'Вага, г',
  class: 'Клас рами, ″',
  stator: 'Статор',
  kv: 'Оберти (KV)',
  cells: 'Живлення (S)',
  peak_a: 'Піковий струм, А',
  continuous_a: 'Номінальний струм, А',
  burst_a: 'Імпульсний струм, А',
  shaft_mm: 'Діаметр валу, мм',
  prop_inch_range: 'Діапазон пропелерів, ″',
  firmware: 'Прошивка',
  protocols: 'Протоколи',
  protocol: 'Протокол',
  cpu: 'Процесор',
  gyro: 'Гіроскоп',
  betaflight_target: 'Betaflight target',
  aio: 'Формат AIO',
  diameter_inch: 'Діаметр, ″',
  pitch_inch: 'Крок, ″',
  blades: 'Кількість лопатей',
  bore_mm: 'Отвір валу, мм',
  pack_qty: 'У комплекті, шт.',
  capacity_mah: 'Ємність, мА·год',
  c_rating: 'Струмовіддача, C',
  nominal_v: 'Номінальна напруга, В',
  connector: 'Роз’єм',
  chemistry: 'Хімія',
  dimensions_mm: 'Розміри, мм',
  freq_ghz: 'Частота, ГГц',
  freq_mhz: 'Частота, МГц',
  power_mw: 'Потужність, мВт',
  system: 'Відеосистема',
  mount_size: 'Формат камери',
  resolution: 'Роздільна здатність',
  chip: 'Чіпсет',
  compass: 'Компас',
};

function formatSpecValue(key: string, val: Product['specs'][string]): string {
  if (typeof val === 'boolean') return val ? 'Так' : 'Ні';
  if (Array.isArray(val)) {
    if (key === 'cells') return val.map((v) => `${v}S`).join(', ');
    if (key === 'prop_inch_range' && val.length === 2) return `${val[0]}–${val[1]}″`;
    return val.join(', ');
  }
  return String(val);
}

function Card({
  p,
  category,
  note,
  onAdd,
  onInspect,
}: {
  p: Product;
  category: string;
  note: Annotation | undefined;
  onAdd: () => void;
  onInspect: () => void;
}) {
  return (
    <article className={`pcard${note?.status === 'fail' ? ' pcard--fail' : ''}`}>
      <button type="button" className="pcard__photo pcard__photo-btn" onClick={onInspect} aria-label={`Детальніше про ${p.name}`}>
        <ProductThumb p={p} />
      </button>
      <div className="pcard__body">
        <div className="pcard__id">
          <span className="muted">{category}{p.brand ? ` · ${p.brand}` : ''}</span>
          <h3>
            <button type="button" className="pcard__title-btn" onClick={onInspect}>
              {p.name}
            </button>
          </h3>
        </div>
        {note && <p className={`pcard__status pcard__status--${note.status}`}>{note.text}</p>}
        {note?.note && <p className="muted">{note.note}</p>}
        <div className="specs">
          {p.cardSpecs.map((s) => (
            <div key={s.label}>
              <span className="muted">{s.label}</span>
              <span>{s.value}</span>
            </div>
          ))}
        </div>
        <div className="pcard__foot">
          <div className="price">
            <strong>{formatPrice(p.priceCents)}</strong>
          </div>
          <button className="btn btn--secondary btn--sm" onClick={onAdd}>
            Додати до збірки <Icon name="plus" size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}

function ProductModal({
  p,
  category,
  note,
  onClose,
  onAdd,
}: {
  p: Product;
  category: string;
  note: Annotation | undefined;
  onClose: () => void;
  onAdd: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const specRows = Object.entries(p.specs).filter(([k]) => k !== 'stack_family');

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal__close" onClick={onClose} aria-label="Закрити вікно">
          <Icon name="x" size={18} />
        </button>

        <div className="modal__grid">
          <div className="modal__photo">
            <ProductThumb p={p} />
          </div>
          <div className="modal__head">
            <span className="muted">{category}{p.brand ? ` · ${p.brand}` : ''} · {p.sku}</span>
            <h2 id="modal-title">{p.name}</h2>
            {p.description && <p className="modal__desc">{p.description}</p>}
            {note && (
              <div className={`modal__status pcard__status--${note.status}`}>
                <b>{note.text}</b>
                {note.note && <span className="muted"> — {note.note}</span>}
              </div>
            )}
            <div className="modal__buy">
              <strong className="modal__price">{formatPrice(p.priceCents)}</strong>
              <button className="btn btn--primary" onClick={() => { onAdd(); onClose(); }}>
                Додати до збірки <Icon name="plus" size={16} />
              </button>
            </div>
          </div>
        </div>

        <div className="modal__specs">
          <h3>Технічні характеристики</h3>
          <div className="modal__specs-grid">
            {specRows.map(([k, v]) => (
              <div key={k} className="modal__spec-row">
                <span className="muted">{SPEC_NAMES[k] ?? k}</span>
                <span>{formatSpecValue(k, v)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="modal__foot">
          {p.verified ? (
            <span className="t-ok">Дані звірено з виробником</span>
          ) : (
            <span className="muted">Орієнтовні дані — звірте з виробником</span>
          )}
          {p.sourceUrl && (
            <a href={p.sourceUrl} target="_blank" rel="noreferrer noopener" className="link-btn">
              Джерело <Icon name="arrowUpRight" size={14} />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

function pageList(page: number, pages: number): (number | '…')[] {
  const set = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const out: (number | '…')[] = [];
  [...set].sort((a, b) => a - b).forEach((n, i, a) => { if (i && n - a[i - 1] > 1) out.push('…'); out.push(n); });
  return out;
}

type FilterChipProps = {
  label: string;
  options: [string, string][];
  value: string;
  onChange: (val: string) => void;
};

function FilterChips({ label, options, value, onChange }: FilterChipProps) {
  return (
    <div className="copt-drawer__group">
      <span className="copt-drawer__label">{label}</span>
      <div className="copt-drawer__chips">
        {options.map(([v, text]) => (
          <button
            key={v}
            type="button"
            className={`chip${value === v ? ' is-active' : ''}`}
            onClick={() => onChange(value === v ? '' : v)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Catalog() {
  const [params, setParams] = useSearchParams();
  const [cats, setCats] = useState<Category[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [data, setData] = useState<ProductsPage | null>(null);
  const [error, setError] = useState('');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const { parts, totalCents, items, add } = useBuild();
  const navigate = useNavigate();
  const [notes, setNotes] = useState<Record<number, Annotation>>({});
  const replace = params.get('replace') === '1';

  const category = params.get('category') ?? '';
  const q = params.get('q') ?? '';
  const brand = params.get('brand') ?? '';
  const propInch = params.get('propInch') ?? '';
  const stackMount = params.get('stackMount') ?? '';
  const motorMount = params.get('motorMount') ?? '';
  const cpu = params.get('cpu') ?? '';
  const blades = params.get('blades') ?? '';
  const connector = params.get('connector') ?? '';
  const protocol = params.get('protocol') ?? '';
  const system = params.get('system') ?? '';
  const cells = (params.get('cells') ?? '').split(',').filter(Boolean);
  const inStock = params.get('inStock') === 'true';
  const sort = params.get('sort') ?? 'recommended';
  const maxPrice = params.get('maxPrice') ?? '';
  const minPrice = params.get('minPrice') ?? '';
  const page = Number(params.get('page') ?? 1);

  const set = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k));
    if (!('page' in patch)) next.delete('page');
    setParams(next);
  };

  const selectCategory = (slug: string) => {
    // При зміні категорії скидаємо специфічні для попередньої категорії параметри
    const next = new URLSearchParams(params);
    if (slug && slug !== category) next.set('category', slug);
    else next.delete('category');
    for (const k of ['brand', 'propInch', 'stackMount', 'motorMount', 'cpu', 'blades', 'connector', 'protocol', 'system', 'page']) {
      next.delete(k);
    }
    setParams(next);
  };

  const toggleCell = (n: number) => {
    const s = new Set(cells); const k = String(n);
    s.has(k) ? s.delete(k) : s.add(k);
    set({ cells: [...s].sort().join(',') });
  };

  useEffect(() => { api.categories().then((r) => setCats(r.items)).catch((e) => setError(e.message)); }, []);
  useEffect(() => {
    api.brands(category || undefined).then((r) => setBrands(r.items)).catch(() => setBrands([]));
  }, [category]);

  useEffect(() => {
    setError('');
    api.products({
      category, q, brand, propInch, stackMount, motorMount, cpu, blades, connector, protocol, system,
      cells: cells.join(','), inStock: inStock ? 'true' : '', sort, minPrice, maxPrice, page, limit: PAGE_SIZE,
    })
      .then(setData).catch((e) => setError(e.message));
  }, [category, q, brand, propInch, stackMount, motorMount, cpu, blades, connector, protocol, system, cells.join(','), inStock, sort, minPrice, maxPrice, page]); // eslint-disable-line react-hooks/exhaustive-deps

  // Статус сумісності кожної картки щодо поточної збірки
  const buildKey = items.map((i) => `${i.product.id}x${i.quantity}`).join(',');
  useEffect(() => {
    if (!data?.items.length || !items.length) { setNotes({}); return; }
    let alive = true;
    api.annotate(items.map((i) => ({ productId: i.product.id, quantity: i.quantity })), data.items.map((p) => p.id))
      .then((r) => alive && setNotes(r.items)).catch(() => alive && setNotes({}));
    return () => { alive = false; };
  }, [data, buildKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const totalAll = cats.reduce((s, c) => s + c.count, 0);
  const catName = (id: number) => cats.find((c) => c.id === id)?.name ?? '';
  const from = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const to = (page - 1) * PAGE_SIZE + (data?.items.length ?? 0);

  const activeFilterCount = [
    category, brand, propInch, stackMount, motorMount, cpu, blades, connector, protocol, system,
    cells.length ? '1' : '', minPrice, maxPrice, inStock ? '1' : '',
  ].filter(Boolean).length;

  const renderCategoryDrawer = (slug: string) => (
    <div className="copt-drawer">
      {brands.length > 0 && (
        <div className="copt-drawer__group">
          <span className="copt-drawer__label">Бренд</span>
          <label className="copt-drawer__select">
            <select value={brand} onChange={(e) => set({ brand: e.target.value })}>
              <option value="">Усі бренди</option>
              {brands.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
            <Icon name="chevronDown" size={12} />
          </label>
        </div>
      )}

      {slug === 'frames' && (
        <>
          <FilterChips label="Розмір пропелера" value={propInch} onChange={(v) => set({ propInch: v })}
            options={[['3', '3″'], ['4', '4″'], ['5', '5″'], ['7', '7″']]} />
          <FilterChips label="Кріплення стеку" value={stackMount} onChange={(v) => set({ stackMount: v })}
            options={[['30.5x30.5', '30.5×30.5'], ['20x20', '20×20'], ['16x16', '16×16']]} />
          <FilterChips label="Кріплення моторів" value={motorMount} onChange={(v) => set({ motorMount: v })}
            options={[['16x16', '16×16'], ['19x19', '19×19']]} />
        </>
      )}

      {slug === 'motors' && (
        <>
          <FilterChips label="Під пропелери" value={propInch} onChange={(v) => set({ propInch: v })}
            options={[['3', '3″'], ['5', '5″'], ['7', '7″']]} />
          <FilterChips label="Кріплення" value={motorMount} onChange={(v) => set({ motorMount: v })}
            options={[['16x16', '16×16'], ['19x19', '19×19'], ['12x12', '12×12']]} />
        </>
      )}

      {slug === 'esc' && (
        <FilterChips label="Кріплення стеку" value={stackMount} onChange={(v) => set({ stackMount: v })}
          options={[['30.5x30.5', '30.5×30.5'], ['20x20', '20×20']]} />
      )}

      {slug === 'flight-controllers' && (
        <>
          <FilterChips label="Процесор" value={cpu} onChange={(v) => set({ cpu: v })}
            options={[['F405', 'F405'], ['F7', 'F7'], ['H7', 'H7']]} />
          <FilterChips label="Кріплення стеку" value={stackMount} onChange={(v) => set({ stackMount: v })}
            options={[['30.5x30.5', '30.5×30.5'], ['20x20', '20×20']]} />
        </>
      )}

      {slug === 'props' && (
        <>
          <FilterChips label="Діаметр" value={propInch} onChange={(v) => set({ propInch: v })}
            options={[['3', '3″'], ['5', '5″'], ['6', '6″'], ['7', '7″']]} />
          <FilterChips label="Лопатей" value={blades} onChange={(v) => set({ blades: v })}
            options={[['2', '2'], ['3', '3'], ['4', '4']]} />
        </>
      )}

      {slug === 'batteries' && (
        <FilterChips label="Роз’єм" value={connector} onChange={(v) => set({ connector: v })}
          options={[['XT60', 'XT60'], ['XT30', 'XT30']]} />
      )}

      {(slug === 'vtx' || slug === 'cameras') && (
        <FilterChips label="Відеосистема" value={system} onChange={(v) => set({ system: v })}
          options={[['Analog', 'Analog'], ['DJI', 'DJI'], ['Walksnail', 'Walksnail'], ['HDZero', 'HDZero']]} />
      )}

      {slug === 'receivers' && (
        <FilterChips label="Протокол" value={protocol} onChange={(v) => set({ protocol: v })}
          options={[['ELRS', 'ELRS'], ['Crossfire', 'Crossfire']]} />
      )}

      {slug === 'antennas' && (
        <FilterChips label="Роз’єм" value={connector} onChange={(v) => set({ connector: v })}
          options={[['SMA', 'SMA'], ['U.FL', 'U.FL'], ['MMCX', 'MMCX']]} />
      )}
    </div>
  );

  return (
    <div className="page page--catalog">
      <div className="cat-head">
        <h1 className="h-page">Каталог</h1>
        <label className="search">
          <Icon name="search" size={17} />
          <input key={q} type="search" placeholder="Пошук за назвою, параметрами чи SKU…" defaultValue={q}
            onKeyDown={(e) => e.key === 'Enter' && set({ q: e.currentTarget.value.trim() })} />
        </label>
      </div>

      <div className="guide-strip">
        <span className="muted">{replace ? 'Режим заміни: обрана деталь замінить поточну у збірці й поверне вас до перевірки.' : 'Вперше збираєте FPV? Дізнайтеся, як обрати сумісні деталі.'}</span>
        {replace ? <Link to="/checker"><b>← До перевірки збірки</b></Link> : <Link to="/learn"><b>Посібник для початківців →</b></Link>}
      </div>

      <button
        type="button"
        className="btn btn--secondary btn--block mobile-filter-toggle"
        onClick={() => setMobileFiltersOpen((v) => !v)}
        aria-expanded={mobileFiltersOpen}
      >
        <span><Icon name="sliders" size={15} /> {mobileFiltersOpen ? 'Сховати фільтри' : 'Фільтри'}{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
        <Icon name={mobileFiltersOpen ? 'minus' : 'chevronDown'} size={14} />
      </button>

      <div className="cat-layout">
        <aside className={`filters${mobileFiltersOpen ? ' is-open' : ''}`}>
          <div className="buildpanel">
            <h2>Моя збірка</h2>
            <p className="muted">Обрано {parts} {parts === 1 ? 'деталь' : 'деталей'}</p>
            <strong className="buildpanel__total">{formatPrice(totalCents)}</strong>
            <Link to="/checker" className="btn btn--primary btn--block">Перевірити збірку</Link>
          </div>

          <div className="fhead">
            <span><Icon name="sliders" size={15} /> <b>Фільтри</b></span>
            <button className="link-btn" onClick={() => setParams(new URLSearchParams())}>Скинути</button>
          </div>

          <div className="fgroup">
            <div className="fgroup__title"><span>Категорія</span><Icon name="minus" size={12} /></div>
            <button className={`copt${!category ? ' is-selected' : ''}`} onClick={() => selectCategory('')}>
              <span>Усі компоненти</span><span>{totalAll}</span>
            </button>
            {cats.map((c) => {
              const active = category === c.slug;
              return (
                <div key={c.id} className="copt-wrap">
                  <button
                    className={`copt${active ? ' is-selected' : ''}`}
                    aria-expanded={active}
                    onClick={() => selectCategory(c.slug)}
                  >
                    <span>{c.name}</span><span>{c.count}</span>
                  </button>
                  {active && renderCategoryDrawer(c.slug)}
                </div>
              );
            })}
          </div>

          <hr />
          <div className="fgroup">
            <div className="fgroup__title"><span>Напруга</span><Icon name="minus" size={12} /></div>
            {VOLTS.map(([n, label]) => (
              <label key={n} className="check">
                <input type="checkbox" checked={cells.includes(String(n))} onChange={() => toggleCell(n)} />
                <span className="check__box"><Icon name="check" size={10} /></span>
                <span>{label}</span>
              </label>
            ))}
          </div>

          <hr />
          <div className="fgroup">
            <div className="fgroup__title"><span>Ціна</span><Icon name="minus" size={12} /></div>
            <input type="range" className="range" min={0} max={150} value={maxPrice || 150} onChange={(e) => set({ maxPrice: e.target.value === '150' ? '' : e.target.value })} aria-label="Максимальна ціна" />
            <div className="prices">
              <label className="pbound">$<input type="number" min={0} placeholder="0" defaultValue={minPrice} key={`min${minPrice}`}
                onBlur={(e) => set({ minPrice: e.target.value })} /></label>
              <label className="pbound">$<input type="number" min={0} placeholder="150" defaultValue={maxPrice} key={`max${maxPrice}`}
                onBlur={(e) => set({ maxPrice: e.target.value })} /></label>
            </div>
          </div>

          <hr />
          <label className="check">
            <input type="checkbox" checked={inStock} onChange={(e) => set({ inStock: e.target.checked ? 'true' : '' })} />
            <span className="check__box"><Icon name="check" size={10} /></span>
            <span>У наявності</span>
          </label>
        </aside>

        <section className="results">
          <div className="toolbar">
            <span className="muted">{data ? (total ? `Показано ${(page - 1) * PAGE_SIZE + 1}–${(page - 1) * PAGE_SIZE + data.items.length} із ${total} деталей` : 'Нічого не знайдено') : 'Завантаження…'}</span>
            <div className="sort">
              <span className="muted">Сортування</span>
              <label className="select">
                <select value={sort} onChange={(e) => set({ sort: e.target.value === 'recommended' ? '' : e.target.value })}>
                  {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <Icon name="chevronDown" size={12} />
              </label>
              <span className="sort__div" />
              <Icon name="layoutGrid" size={17} />
            </div>
          </div>

          {error && <p className="error">{error}</p>}
          {data && !data.items.length && <p className="muted">Нічого не знайдено. Спробуйте змінити фільтри.</p>}
          <div className="pgrid">
            {data?.items.map((p) => (
              <Card
                key={p.id}
                p={p}
                category={catName(p.categoryId)}
                note={notes[p.id]}
                onAdd={() => { add(p); if (replace) navigate('/checker'); }}
                onInspect={() => setActiveProduct(p)}
              />
            ))}
          </div>

          <div className="pagination">
            <span className="muted">{from}–{to} із {total}</span>
            <div className="pagination__ctrl">
              {pageList(page, pages).map((n, i) => n === '…'
                ? <span key={`e${i}`} className="muted">…</span>
                : <button key={n} className={`pg${n === page ? ' is-active' : ''}`} onClick={() => set({ page: String(n) })}>{n}</button>)}
              <button className="btn btn--secondary btn--sm" disabled={page >= pages} onClick={() => set({ page: String(page + 1) })}>Далі <Icon name="arrowRight" size={15} /></button>
            </div>
          </div>
        </section>
      </div>

      {activeProduct && (
        <ProductModal
          p={activeProduct}
          category={catName(activeProduct.categoryId)}
          note={notes[activeProduct.id]}
          onClose={() => setActiveProduct(null)}
          onAdd={() => { add(activeProduct); if (replace) navigate('/checker'); }}
        />
      )}
    </div>
  );
}

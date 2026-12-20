import { useEffect, useState } from 'react';
import { Icon } from '../icons';

const ESSENTIALS = [
  { id: 'straps', label: 'Ремінці для батареї (Battery Straps, 2 шт.)', note: 'Кевларові або силіконові 20×250 мм' },
  { id: 'xt60', label: 'Роз’єм живлення XT60 / XT30 + конденсатор', note: 'Для підключення LiPo та фільтрації живлення' },
  { id: 'solder', label: 'Флюс та припій 63/37 з каніфоллю', note: 'Для надійної пайки силових контактів' },
  { id: 'charger', label: 'Балансувальний зарядний пристрій LiPo', note: 'Наприклад, ToolkitRC / ISDT + блок живлення' },
  { id: 'proptool', label: 'Ключ для гайок пропелерів (M5 / 8 мм)', note: 'Для швидкої заміни пропелерів у полі' },
  { id: 'spareprops', label: 'Запасні пропелери (мінімум 2–3 комплекти)', note: 'Пропелери — розхідник при перших тренуваннях' },
];

const KEY = 'technokit:ready-checklist:v1';

export default function ReadyChecklistDrawer({ onClose }: { onClose: () => void }) {
  const [checked, setChecked] = useState<string[]>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(checked)); } catch { /* ignore */ }
  }, [checked]);

  const toggle = (id: string) =>
    setChecked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  const done = ESSENTIALS.filter((e) => checked.includes(e.id)).length;

  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Чеклист готовності до польоту">
      <aside className="ready-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="ready-drawer__head">
          <div>
            <h3>100% Готовий до польоту</h3>
            <p className="muted">Необхідні витратні матеріали та інструменти ({done}/{ESSENTIALS.length})</p>
          </div>
          <button type="button" className="modal__close" onClick={onClose} aria-label="Закрити чеклист" style={{ position: 'static' }}>
            <Icon name="x" size={18} />
          </button>
        </div>

        <div className="track"><i style={{ width: `${(done / ESSENTIALS.length) * 100}%` }} /></div>

        <div className="ready-drawer__list">
          {ESSENTIALS.map((item) => {
            const ok = checked.includes(item.id);
            return (
              <label key={item.id} className={`ready-item${ok ? ' is-done' : ''}`}>
                <input type="checkbox" checked={ok} onChange={() => toggle(item.id)} />
                <span className="check__box"><Icon name="check" size={10} /></span>
                <div>
                  <b>{item.label}</b>
                  <span className="muted">{item.note}</span>
                </div>
              </label>
            );
          })}
        </div>

        <p className="muted ready-drawer__note">
          Позначки зберігаються автоматично у вашому браузері. Перевірте цей список перед замовленням деталей.
        </p>
      </aside>
    </div>
  );
}

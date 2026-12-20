import { useState } from 'react';
import type { DifficultyBadge, PhysicsResult } from '../api';
import { Icon } from '../icons';

const EDU_TOPICS = [
  {
    key: 'twr',
    title: 'Тягоозброєність (TWR)',
    text: 'Відношення максимальної тяги всіх моторів до ваги дрона. 2:1 — мінімум для зависання, 5–8:1 — ідеально для фристайлу, >10:1 — гоночна ракета.',
  },
  {
    key: 'kv',
    title: 'KV мотора та Вольти (S)',
    text: 'KV — це кількість обертів мотора на 1 Вольт без пропелера. Більше банок (6S ≈ 25.2В) потребує нижчого KV (1750–1950KV), а 4S (16.8В) — вищого (2400–2750KV).',
  },
  {
    key: 'esc',
    title: 'Струм ESC (+20% запас)',
    text: 'ESC працює як «кран» для струму. Якщо 1 мотор на піку бере 40А, краще ставити ESC на 50–55А на канал, щоб транзистори не перегрівались.',
  },
  {
    key: 'wh',
    title: 'Ват-години (Wh) і час польоту',
    text: 'Ємність батареї в енергії (Wh = А·год × Вольти). Ми беремо 80% корисної ємності, щоб не розряджати LiPo нижче безпечних 3.5В на банку.',
  },
];

export default function PhysicsDashboard({
  physics,
  difficulty,
  rulesCount,
}: {
  physics: PhysicsResult;
  difficulty: DifficultyBadge;
  rulesCount?: number;
}) {
  const [openTopic, setOpenTopic] = useState<string | null>(null);

  const twrPct = Math.min(100, Math.round((physics.thrustToWeightRatio / 12) * 100));
  const hoverBarPct = Math.min(100, Math.round((physics.hoverFlightTimeMin / 25) * 100));
  const mixedBarPct = Math.min(100, Math.round((physics.mixedFlightTimeMin / 25) * 100));

  const twrLabel =
    physics.twrZone === 'red'
      ? 'Недостатня тяга (< 2:1)'
      : physics.twrZone === 'yellow'
      ? 'Спокійний / Навчальний (2–5:1)'
      : physics.twrZone === 'green'
      ? 'Оптимальний Фристайл (6–9:1)'
      : 'Екстремальна тяга (> 10:1)';

  return (
    <section className="physics-dash">
      <div className="physics-dash__head">
        <div>
          <h3>Фізика польоту та телеметрія збірки</h3>
          <p className="muted">
            Розрахунок у реальному часі · перевірено {rulesCount ?? 54} правил сумісності
          </p>
        </div>
        <div className="physics-dash__badges">
          <span className={`badge badge--${physics.weightZone === 'under_250' ? 'ok' : 'warn'}`}>
            {physics.weightZone === 'under_250' ? '🟢 < 250 г' : '🟡 ≥ 250 г'} · {physics.takeoffWeightG} г
          </span>
          <span className={`badge badge--diff-${difficulty.level}`} title={difficulty.detail}>
            {difficulty.label}
          </span>
        </div>
      </div>

      {physics.legalAlert250g && (
        <div className="legal-alert" role="alert">
          <Icon name="triangleAlert" size={18} />
          <div>
            <b>Увага: категорія ≥ 250 г (A1/A3)</b>
            <p>{physics.legalMessage}</p>
          </div>
        </div>
      )}

      <div className="gauges-grid">
        {/* 1. Thrust-to-Weight Ratio Gauge */}
        <div className="gauge-card">
          <div className="gauge-card__top">
            <span className="muted">Тягоозброєність (TWR)</span>
            <strong className={`t-zone-${physics.twrZone}`}>
              {physics.thrustToWeightRatio > 0 ? `${physics.thrustToWeightRatio}:1` : '—'}
            </strong>
          </div>
          <div className="gauge-track">
            <div className="gauge-zones">
              <i className="z-red" style={{ width: '16%' }} />
              <i className="z-yellow" style={{ width: '28%' }} />
              <i className="z-green" style={{ width: '38%' }} />
              <i className="z-orange" style={{ width: '18%' }} />
            </div>
            <div className={`gauge-needle gauge-needle--${physics.twrZone}`} style={{ left: `${twrPct}%` }} />
          </div>
          <div className="gauge-card__meta">
            <span>{physics.thrustToWeightRatio > 0 ? twrLabel : 'Додайте мотори та батарею'}</span>
            <span className="muted">Макс. тяга: {physics.maxThrustG} г · Газ зависання: {physics.hoverThrottlePct}%</span>
          </div>
        </div>

        {/* 2. Flight Time Bar */}
        <div className="gauge-card">
          <div className="gauge-card__top">
            <span className="muted">Орієнтовний час польоту</span>
            <strong>{physics.mixedFlightTimeMin > 0 ? `~${physics.mixedFlightTimeMin}–${physics.hoverFlightTimeMin} хв` : '—'}</strong>
          </div>
          <div className="ftime-bars">
            <div className="ftime-row">
              <span className="muted">Змішаний (фристайл)</span>
              <div className="track"><i style={{ width: `${mixedBarPct}%` }} /></div>
              <b>{physics.mixedFlightTimeMin} хв</b>
            </div>
            <div className="ftime-row">
              <span className="muted">Спокійне зависання</span>
              <div className="track"><i className="track__ok" style={{ width: `${hoverBarPct}%` }} /></div>
              <b>{physics.hoverFlightTimeMin} хв</b>
            </div>
          </div>
          <div className="gauge-card__meta">
            <span>Енергія АКБ: {physics.batteryWh} Wh</span>
            <span className="muted">Споживання на висінні: ~{physics.hoverPowerW + physics.electronicsDrawW} Вт</span>
          </div>
        </div>

        {/* 3. Weight Breakdown */}
        <div className="gauge-card">
          <div className="gauge-card__top">
            <span className="muted">Злітна вага (AUW)</span>
            <strong>{physics.takeoffWeightG} г</strong>
          </div>
          <div className="weight-breakdown">
            <div><span className="muted">Обрані деталі</span><b>{physics.partsWeightG} г</b></div>
            <div><span className="muted">Кріплення / дроти / ремінь</span><b>~18 г</b></div>
            <div><span className="muted">Поріг реєстрації БПЛА</span><b>250 г</b></div>
          </div>
          <div className="gauge-card__meta">
            <span>{physics.legalAlert250g ? 'Понад 250 г (A1/A3)' : 'Суб-250г клас'}</span>
            <span className="muted">{physics.isEstimated ? 'Оцінка за каталогом' : 'Точний розрахунок'}</span>
          </div>
        </div>
      </div>

      {/* Educational Tooltips ("Learn While Building") */}
      <div className="edu-bar">
        <span className="edu-bar__title"><Icon name="bookOpen" size={16} /> Навчайся під час збірки:</span>
        <div className="edu-bar__pills">
          {EDU_TOPICS.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`chip${openTopic === t.key ? ' is-active' : ''}`}
              onClick={() => setOpenTopic((cur) => (cur === t.key ? null : t.key))}
            >
              {t.title}
            </button>
          ))}
        </div>
      </div>
      {openTopic && (
        <div className="edu-tooltip-box">
          <Icon name="info" size={16} />
          <p>{EDU_TOPICS.find((x) => x.key === openTopic)?.text}</p>
        </div>
      )}
    </section>
  );
}

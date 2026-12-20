import { useState } from 'react';
import { api, formatPrice, type BuildLine, type Product, type WizardBuildOption, type WizardGoal } from '../api';
import { Icon } from '../icons';

const GOALS: { id: WizardGoal; title: string; desc: string }[] = [
  { id: 'school', title: 'Шкільний / Навчальний проєкт', desc: 'Безпечна та передбачувана збірка для навчання пайці й основам БПЛА.' },
  { id: 'freestyle5', title: 'Перший 5-дюймовий Фристайл', desc: 'Класичний маневровий квадрокоптер із високою тягою.' },
  { id: 'cinematic', title: 'Кінематографічна зйомка', desc: 'Плавний політ, стабілізація та цифрове HD-відео або Long Range.' },
  { id: 'whoop', title: 'Компактний / Indoor Whoop', desc: 'Легкий 3.5″ дрон із захистом пропелерів для приміщень і парків.' },
];

export default function BuildWizardModal({
  onClose,
  onSelectBuild,
}: {
  onClose: () => void;
  onSelectBuild: (items: BuildLine[], name: string) => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [goal, setGoal] = useState<WizardGoal>('freestyle5');
  const [budget, setBudget] = useState<number>(350);
  const [soldering, setSoldering] = useState<boolean>(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<WizardBuildOption[]>([]);

  const generate = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.wizard({ goal, budgetUsd: budget, solderingExperience: soldering });
      setResults(res.builds);
      setStep(4);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const applyBuild = (b: WizardBuildOption) => {
    const lines: BuildLine[] = b.parts.map((p) => ({
      quantity: p.quantity,
      product: { ...p, categorySlug: p.category } as Product,
    }));
    onSelectBuild(lines, b.title);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="wiz-title">
      <div className="modal modal--wizard" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal__close" onClick={onClose} aria-label="Закрити майстер">
          <Icon name="x" size={18} />
        </button>

        <div className="wiz-head">
          <span className="lesson-modal__badge">Майстер підбору (Wizard Mode) · Крок {Math.min(step, 3)} із 3</span>
          <h2 id="wiz-title">
            {step === 1 && 'Яка ваша мета збірки?'}
            {step === 2 && 'Який орієнтовний бюджет?'}
            {step === 3 && 'Чи маєте досвід пайки?'}
            {step === 4 && 'Підібрані перевірені збірки'}
          </h2>
        </div>

        {step === 1 && (
          <div className="wiz-grid">
            {GOALS.map((g) => (
              <button
                key={g.id}
                type="button"
                className={`wiz-opt${goal === g.id ? ' is-active' : ''}`}
                onClick={() => setGoal(g.id)}
              >
                <b>{g.title}</b>
                <span className="muted">{g.desc}</span>
              </button>
            ))}
          </div>
        )}

        {step === 2 && (
          <div className="wiz-budget">
            <div className="wiz-budget__val">
              <span className="muted">Цільовий бюджет деталей:</span>
              <strong>${budget}</strong>
            </div>
            <input
              type="range"
              className="range"
              min={180}
              max={750}
              step={10}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
            />
            <div className="wiz-tiers">
              {[220, 320, 450, 650].map((v) => (
                <button key={v} type="button" className={`chip${budget === v ? ' is-active' : ''}`} onClick={() => setBudget(v)}>
                  ~${v}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="wiz-grid">
            <button type="button" className={`wiz-opt${!soldering ? ' is-active' : ''}`} onClick={() => setSoldering(false)}>
              <b>Ні, я новачок у пайці</b>
              <span className="muted">Підберемо стеки зі шлейфами (Plug & Play / мінімальна пайка моторів).</span>
            </button>
            <button type="button" className={`wiz-opt${soldering ? ' is-active' : ''}`} onClick={() => setSoldering(true)}>
              <b>Так, вмію паяти</b>
              <span className="muted">Можемо пропонувати розширені збірки з окремими модулями VTX, RX і GPS.</span>
            </button>
          </div>
        )}

        {step === 4 && (
          <div className="wiz-results">
            {results.map((b) => (
              <div key={b.title} className="wiz-card">
                <div className="wiz-card__info">
                  <div className="wiz-card__top">
                    <b>{b.title}</b>
                    <span className="badge badge--ok">{b.difficulty.label}</span>
                  </div>
                  <p className="muted">{b.subtitle}</p>
                  <div className="wiz-card__stats">
                    <span>Вага: <b>{b.weightG} г</b></span>
                    <span>Політ: <b>~{b.flightTimeMin} хв</b></span>
                    <span>TWR: <b>{b.twr}:1</b></span>
                    <span>Деталей: <b>{b.parts.length} позицій</b></span>
                  </div>
                </div>
                <div className="wiz-card__act">
                  <strong>{formatPrice(b.totalCents)}</strong>
                  <button type="button" className="btn btn--primary btn--sm" onClick={() => applyBuild(b)}>
                    Завантажити <Icon name="arrowRight" size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {error && <p className="error">{error}</p>}

        <div className="wiz-foot">
          {step > 1 && step < 4 && (
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}>
              <Icon name="arrowLeft" size={14} /> Назад
            </button>
          )}
          {step === 4 && (
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => setStep(1)}>
              Змінити параметри
            </button>
          )}
          <div style={{ marginLeft: 'auto' }}>
            {step < 3 && (
              <button type="button" className="btn btn--primary btn--sm" onClick={() => setStep((s) => (s + 1) as 2 | 3)}>
                Далі <Icon name="arrowRight" size={14} />
              </button>
            )}
            {step === 3 && (
              <button type="button" className="btn btn--primary btn--sm" onClick={generate} disabled={loading}>
                {loading ? 'Підбираємо…' : 'Підібрати збірки'} <Icon name="arrowRight" size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

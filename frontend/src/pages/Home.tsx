import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Icon } from '../icons';
import Drone3D, { ASSEMBLY_STEPS } from '../components/Drone3D';

export default function Home() {
  const [stats, setStats] = useState<{ products: number; categories: number; drones: number } | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    api.stats().then(setStats).catch(() => undefined);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const totalTravel = Math.max(1, el.offsetHeight - window.innerHeight);
      const scrolled = Math.max(0, -rect.top);
      setScrollProgress(Math.min(1, scrolled / totalTravel));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Phase 2: Exploded View caption (0.18 .. 0.42)
  const inExplodedPhase = scrollProgress >= 0.18 && scrollProgress < 0.45;
  const explodedLabelOpacity = inExplodedPhase
    ? Math.min(1, (scrollProgress - 0.18) / 0.1) * Math.min(1, (0.45 - scrollProgress) / 0.06)
    : 0;

  // Phase 3: Step-by-step Assembly (0.45 .. 1.00)
  const inAssemblyPhase = scrollProgress >= 0.45;
  const assemblyProgress = inAssemblyPhase ? Math.min(1, (scrollProgress - 0.45) / 0.52) : 0;
  const activeStepIdx = Math.min(
    ASSEMBLY_STEPS.length - 1,
    Math.floor(assemblyProgress * ASSEMBLY_STEPS.length),
  );
  const activeStep = ASSEMBLY_STEPS[activeStepIdx];

  return (
    <>
      <section ref={sectionRef} className="home-3d-experience">
        <div className="home-3d-sticky">
          <div className="home-glow" aria-hidden="true" />
          <Drone3D scrollProgress={scrollProgress} />

          <div
            className="exploded-caption"
            style={{ opacity: explodedLabelOpacity, pointerEvents: explodedLabelOpacity > 0.3 ? 'auto' : 'none' }}
          >
            <span className="exploded-caption__kicker">Інтерактивна анатомія FPV</span>
            <h2>Кожна деталь на своєму місці</h2>
            <p className="muted">Натисніть на будь-який компонент, щоб перейти до сумісних деталей у каталозі.</p>
          </div>

          {inAssemblyPhase && (
            <div className="assembly-hud">
              <div className="assembly-hud__top">
                <span className="assembly-hud__step">Крок {activeStepIdx + 1} із {ASSEMBLY_STEPS.length}</span>
                <div className="assembly-hud__dots">
                  {ASSEMBLY_STEPS.map((s, i) => (
                    <i key={s.id} className={i <= activeStepIdx ? 'is-done' : ''} />
                  ))}
                </div>
              </div>
              <h3>{activeStep.title}</h3>
              <p className="muted">{activeStep.why}</p>
            </div>
          )}
        </div>

        <div className="hero-overlay">
          <div className="hero__intro hero__intro--seamless">
            <p className="muted">Каталог FPV-компонентів</p>
            <h1 className="h-hero">Зберіть свій дрон</h1>
            <p className="hero__lead">
              Обирайте раму, мотори, ESC, польотний контролер, пропелери й акумулятор.
              Порівнюйте характеристики та перевіряйте сумісність у реальному часі.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link to="/catalog" className="btn btn--primary">Почати збірку <Icon name="arrowRight" /></Link>
              <Link to="/drones" className="btn btn--secondary">Готові збірки</Link>
            </div>
            <dl className="stats">
              <div><dt>{stats?.products ?? '—'}</dt><dd>компонентів</dd></div>
              <div><dt>{stats?.categories ?? '—'}</dt><dd>категорій</dd></div>
              <div><dt>{stats?.drones ?? '—'}</dt><dd>готових збірок</dd></div>
            </dl>
            <p className="scroll-hint muted">↓ Гортайте вниз: розбір моделі та покрокова збірка</p>
          </div>
        </div>
      </section>

      <section className="strip-wrap">
        <div className="strip">
          <Icon name="bookOpen" />
          <div className="strip__text">
            <h2>Вперше збираєте FPV-дрон?</h2>
            <p className="muted">Почніть з основ: як влаштований дрон, за що відповідає ESC і чому важлива напруга. Пояснюємо просто та послідовно.</p>
          </div>
          <Link to="/learn" className="btn btn--secondary">Перейти до навчання <Icon name="arrowRight" /></Link>
        </div>
      </section>
    </>
  );
}

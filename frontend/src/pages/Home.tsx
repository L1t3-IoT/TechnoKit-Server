import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Icon } from '../icons';
import Drone3D from '../components/Drone3D';

export default function Home() {
  const [stats, setStats] = useState<{ products: number; categories: number; drones: number } | null>(null);
  useEffect(() => { api.stats().then(setStats).catch(() => undefined); }, []);

  return (
    <>
      <section className="hero hero--3d">
        <div className="hero__intro">
          <p className="muted">Каталог FPV-компонентів</p>
          <h1 className="h-hero">Зберіть свій дрон</h1>
          <p className="hero__lead">Обирайте раму, мотори, ESC, польотний контролер, пропелери й акумулятор. Порівнюйте характеристики та перевіряйте сумісність у реальному часі.</p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link to="/catalog" className="btn btn--primary">Почати збірку <Icon name="arrowRight" /></Link>
            <Link to="/drones" className="btn btn--secondary">Готові збірки</Link>
          </div>
          <dl className="stats">
            <div><dt>{stats?.products ?? '—'}</dt><dd>компонентів</dd></div>
            <div><dt>{stats?.categories ?? '—'}</dt><dd>категорій</dd></div>
            <div><dt>{stats?.drones ?? '—'}</dt><dd>готових збірок</dd></div>
          </dl>
        </div>

        <Drone3D />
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

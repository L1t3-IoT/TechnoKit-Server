import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Icon, Logo } from '../icons';
import { useAuth } from '../state/auth';
import { useBuild } from '../state/build';

const NAV = [
  { to: '/', label: 'Головна', end: true },
  { to: '/catalog', label: 'Каталог' },
  { to: '/checker', label: 'Перевірка збірки' },
  { to: '/drones', label: 'Дрони' },
  { to: '/learn', label: 'Навчання' },
];
const pad = (n: number) => String(n).padStart(2, '0');

function useTheme() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try { return localStorage.getItem('technokit:theme') === 'light' ? 'light' : 'dark'; } catch { return 'dark'; }
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('technokit:theme', theme); } catch { /* ignore */ }
  }, [theme]);
  return [theme, () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))] as const;
}

export default function Layout() {
  const { user, logout } = useAuth();
  const [theme, toggleTheme] = useTheme();
  const { parts, units } = useBuild();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => { window.scrollTo(0, 0); setMenuOpen(false); }, [pathname]);

  return (
    <>
      <header className="header">
        <div className="header__inner">
          <Link to="/" className="brand"><Logo /><span>TechnoKit</span></Link>
          <nav className="nav" aria-label="Основна навігація">
            {NAV.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `nav__item${isActive ? ' is-active' : ''}`}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="account">
            <button className="icon-btn burger" aria-label={menuOpen ? 'Закрити меню' : 'Відкрити меню'} aria-expanded={menuOpen} aria-controls="mobile-nav" onClick={() => setMenuOpen((v) => !v)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                {menuOpen ? <path d="M5 5l14 14M19 5L5 19" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
            {user ? (
              <>
                <Link to="/builds" className="icon-btn" title={`${user.name || user.email} — мої збірки`} aria-label="Мої збірки">
                  {user.avatarUrl
                    ? <img src={user.avatarUrl} alt="" className="avatar" referrerPolicy="no-referrer" />
                    : <Icon name="user" size={19} />}
                </Link>
                <button className="link-btn" onClick={() => logout()}>Вийти</button>
              </>
            ) : (
              <Link to="/login" className="icon-btn" title="Увійти" aria-label="Увійти"><Icon name="user" size={19} /></Link>
            )}
            <span className="account__divider" />
            <Link to="/checker" className="bag" aria-label="Збірка">
              <Icon name="bag" size={19} />
              {units > 0 && <span>{pad(units)}</span>}
            </Link>
            <Link to="/checker" className="btn btn--secondary btn--sm">
              {parts > 0 ? `Моя збірка / ${pad(parts)}` : 'Моя збірка'}
            </Link>
          </div>
        </div>
        {menuOpen && (
          <nav id="mobile-nav" className="mobile-nav" aria-label="Мобільна навігація">
            {NAV.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `mobile-nav__item${isActive ? ' is-active' : ''}`}>{l.label}</NavLink>
            ))}
            <div className="mobile-nav__actions">
              <Link to="/checker" className="btn btn--primary btn--sm">
                {parts > 0 ? `Моя збірка (${pad(parts)})` : 'Моя збірка'}
              </Link>
              {user ? (
                <div className="mobile-nav__user">
                  <Link to="/builds" className="link-btn">Мої збірки ({user.name || user.email})</Link>
                  <button className="link-btn" onClick={() => logout()}>Вийти</button>
                </div>
              ) : (
                <Link to="/login" className="btn btn--secondary btn--sm">Увійти</Link>
              )}
            </div>
          </nav>
        )}
      </header>

      <main><Outlet /></main>

      <footer className="footer">
        <div className="footer__nav">
          <Link to="/" className="brand"><Logo /><span>TechnoKit</span></Link>
          <div className="footer__col">
            <span>Розділи</span>
            <Link to="/catalog">Каталог деталей</Link>
            <Link to="/checker">Перевірка збірки</Link>
            <Link to="/drones">Дрони й готові збірки</Link>
            <Link to="/learn">Навчання</Link>
          </div>
          <div className="footer__col">
            <span>Інструменти</span>
            <Link to="/learn">Курс зі збірки FPV</Link>
            <Link to="/builds">Мої збережені збірки</Link>
          </div>
          <p className="footer__note">Дані деталей зібрано зі сторінок виробників і магазинів; ціни орієнтовні. Перевірка сумісності — попередня оцінка, не допуск до польоту.</p>
        </div>
        <div className="footer__register">
          <span>© 2026 TechnoKit</span>
          <button className="link-btn" onClick={toggleTheme}>{theme === 'dark' ? 'Світла тема' : 'Темна тема'}</button>
        </div>
      </footer>
    </>
  );
}

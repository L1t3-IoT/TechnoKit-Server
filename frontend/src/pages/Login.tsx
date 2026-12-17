import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../state/auth';

const OAUTH_ERRORS: Record<string, string> = {
  google_not_configured: 'Вхід через Google ще не налаштовано на сервері (потрібні GOOGLE_CLIENT_ID та GOOGLE_CLIENT_SECRET у .env).',
  google_cancelled: 'Вхід через Google скасовано.',
  google_state: 'Сесія входу застаріла. Спробуйте ще раз.',
  google_unverified: 'Email у вашому Google-акаунті не підтверджено.',
  google_failed: 'Не вдалося увійти через Google. Спробуйте ще раз.',
};

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
      <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
    </svg>
  );
}

export default function Login() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState<boolean | null>(null);
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next');
  const oauthErr = params.get('error');

  useEffect(() => {
    if (oauthErr) setError(OAUTH_ERRORS[oauthErr] ?? 'Помилка входу через Google.');
  }, [oauthErr]);

  useEffect(() => {
    api.authProviders().then((r) => setGoogleEnabled(r.google)).catch(() => setGoogleEnabled(false));
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const r = await (mode === 'login' ? api.login : api.register)(email, password);
      setUser(r.user);
      navigate(next && next.startsWith('/') ? next : '/builds');
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };

  const googleHref = `/api/auth/google${next && next.startsWith('/') ? `?next=${encodeURIComponent(next)}` : ''}`;

  return (
    <div className="page auth">
      <h1 className="h-page">{mode === 'login' ? 'Вхід' : 'Реєстрація'}</h1>
      <p className="muted">Обліковий запис потрібен, щоб зберігати збірки й відкривати їх з іншого пристрою.</p>
      <div className="panel panel--pad auth__form">
        <a
          href={googleHref}
          className={`btn btn--secondary btn--block auth__google${googleEnabled === false ? ' is-disabled' : ''}`}
          onClick={(e) => {
            if (googleEnabled === false) {
              e.preventDefault();
              setError(OAUTH_ERRORS.google_not_configured);
            }
          }}
        >
          <GoogleIcon />
          <span>Увійти через Google</span>
        </a>

        <div className="auth__divider"><span>або через email</span></div>

        <form className="auth__form" onSubmit={submit}>
          <label>Email<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label>Пароль (мін. 8 символів)<input type="password" required minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn--primary btn--block" disabled={busy}>{mode === 'login' ? 'Увійти' : 'Створити акаунт'}</button>
          <button type="button" className="link-btn" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
            {mode === 'login' ? 'Немає акаунта? Зареєструватися' : 'Уже є акаунт? Увійти'}
          </button>
        </form>
      </div>
    </div>
  );
}

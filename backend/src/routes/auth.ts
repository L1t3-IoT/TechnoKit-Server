import { randomBytes } from 'node:crypto';
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { eq, or } from 'drizzle-orm';
import { z } from 'zod';
import { config } from '../config.js';
import { db } from '../db/index.js';
import { users } from '../db/schema.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { createSession, destroySession, getUser } from '../lib/session.js';

const credentials = z.object({
  email: z.string().email().max(254).transform((e) => e.toLowerCase()),
  password: z.string().min(8).max(128),
});

// обмеження спроб, щоб не підбирали паролі
const limit = { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } };
const OAUTH_COOKIE = 'oauth_state';

function getBaseUrl(req: FastifyRequest): string {
  if (config.APP_URL) return config.APP_URL;
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto = (Array.isArray(protoHeader) ? protoHeader[0] : protoHeader)?.split(',')[0]?.trim() || req.protocol || 'http';
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${config.PORT}`;
  const host = (Array.isArray(hostHeader) ? hostHeader[0] : hostHeader).split(',')[0].trim();
  return `${proto}://${host}`;
}

function safeNext(raw: unknown): string {
  if (typeof raw === 'string' && raw.startsWith('/') && !raw.startsWith('//')) return raw;
  return '/builds';
}

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.get('/providers', async () => ({
    google: Boolean(config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET),
  }));

  app.post('/register', limit, async (req, reply) => {
    const body = credentials.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: 'Некоректний email або пароль (мін. 8 символів)' });

    const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.email, body.data.email));
    if (exists) return reply.code(409).send({ error: 'Цей email уже зареєстровано' });

    const [user] = await db.insert(users)
      .values({ email: body.data.email, passwordHash: await hashPassword(body.data.password) })
      .returning({ id: users.id, email: users.email, name: users.name, avatarUrl: users.avatarUrl });
    await createSession(user.id, reply);
    return reply.code(201).send({ user: { ...user, hasPassword: true } });
  });

  app.post('/login', limit, async (req, reply) => {
    const body = credentials.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: 'Некоректні дані' });

    const [user] = await db.select().from(users).where(eq(users.email, body.data.email));
    if (!user) return reply.code(401).send({ error: 'Невірний email або пароль' });
    if (!user.passwordHash) {
      return reply.code(401).send({ error: 'Цей акаунт створено через Google. Натисніть «Увійти через Google».' });
    }
    const ok = await verifyPassword(body.data.password, user.passwordHash);
    if (!ok) return reply.code(401).send({ error: 'Невірний email або пароль' });

    await createSession(user.id, reply);
    return {
      user: { id: user.id, email: user.email, name: user.name, avatarUrl: user.avatarUrl, hasPassword: true },
    };
  });

  app.get('/google', limit, async (req, reply) => {
    if (!config.GOOGLE_CLIENT_ID || !config.GOOGLE_CLIENT_SECRET) {
      return reply.redirect('/login?error=google_not_configured');
    }
    const q = req.query as { next?: string };
    const state = randomBytes(24).toString('base64url');
    const next = safeNext(q.next);

    reply.setCookie(OAUTH_COOKIE, JSON.stringify({ state, next }), {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.COOKIE_SECURE,
      path: '/api/auth/google',
      maxAge: 600,
    });

    const redirectUri = `${getBaseUrl(req)}/api/auth/google/callback`;
    const params = new URLSearchParams({
      client_id: config.GOOGLE_CLIENT_ID,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
    });
    return reply.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  });

  app.get('/google/callback', limit, async (req, reply) => {
    if (!config.GOOGLE_CLIENT_ID || !config.GOOGLE_CLIENT_SECRET) {
      return reply.redirect('/login?error=google_not_configured');
    }

    const q = req.query as { code?: string; state?: string; error?: string };
    const rawCookie = req.cookies[OAUTH_COOKIE];
    reply.clearCookie(OAUTH_COOKIE, { path: '/api/auth/google' });

    if (q.error) return reply.redirect('/login?error=google_cancelled');
    if (!q.code || !q.state || !rawCookie) return reply.redirect('/login?error=google_state');

    let saved: { state: string; next: string } | null = null;
    try { saved = JSON.parse(rawCookie) as { state: string; next: string }; } catch { saved = null; }
    if (!saved || saved.state !== q.state) return reply.redirect('/login?error=google_state');

    const redirectUri = `${getBaseUrl(req)}/api/auth/google/callback`;

    try {
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: q.code,
          client_id: config.GOOGLE_CLIENT_ID,
          client_secret: config.GOOGLE_CLIENT_SECRET,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });
      if (!tokenRes.ok) {
        req.log.error({ status: tokenRes.status, body: await tokenRes.text() }, 'Google token exchange failed');
        return reply.redirect('/login?error=google_failed');
      }
      const tokenData = (await tokenRes.json()) as { access_token?: string };
      if (!tokenData.access_token) return reply.redirect('/login?error=google_failed');

      const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      if (!userRes.ok) return reply.redirect('/login?error=google_failed');

      const profile = (await userRes.json()) as {
        sub?: string; email?: string; email_verified?: boolean; name?: string; picture?: string;
      };
      if (!profile.sub || !profile.email || !profile.email_verified) {
        return reply.redirect('/login?error=google_unverified');
      }

      const email = profile.email.toLowerCase();
      const [existing] = await db.select().from(users)
        .where(or(eq(users.googleId, profile.sub), eq(users.email, email)));

      let userId: string;
      if (existing) {
        await db.update(users).set({
          googleId: existing.googleId ?? profile.sub,
          name: existing.name ?? profile.name ?? null,
          avatarUrl: profile.picture ?? existing.avatarUrl ?? null,
        }).where(eq(users.id, existing.id));
        userId = existing.id;
      } else {
        const [created] = await db.insert(users).values({
          email,
          googleId: profile.sub,
          name: profile.name ?? null,
          avatarUrl: profile.picture ?? null,
          passwordHash: null,
        }).returning({ id: users.id });
        userId = created.id;
      }

      await createSession(userId, reply);
      return reply.redirect(safeNext(saved.next));
    } catch (err) {
      req.log.error(err, 'Google OAuth callback error');
      return reply.redirect('/login?error=google_failed');
    }
  });

  app.post('/logout', async (req, reply) => {
    await destroySession(req, reply);
    return { ok: true };
  });

  app.get('/me', async (req) => ({ user: await getUser(req) }));
};

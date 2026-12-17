# TechnoKit

Вебплатформа для підбору FPV-компонентів із рушієм перевірки сумісності збірки, базою готових дронів та інтерактивним курсом.

**Стек:** React 19 + TypeScript + Vite + Three.js · Fastify + Drizzle ORM · PostgreSQL 16 · FastAPI + Pytest · Docker Compose

```text
technokit/
├── backend/            API (Fastify), схема БД, міграції Drizzle, seed, compat-тести
├── frontend/           React-застосунок (Vite, Three.js 3D-сцена)
├── app/                Python FastAPI-модуль та SQL query builder
├── db/migrations/      SQL-міграції та початкові дані
├── tests/              Автотести (pytest)
├── docker-compose.yml  Контейнеризація (PostgreSQL + Backend + Frontend)
└── .env.example
```

---

## 1. Швидкий старт (Docker)

Потрібно: **Docker** (або Docker Desktop).

```bash
cp .env.example .env            # за потреби змініть POSTGRES_PASSWORD та Google OAuth ключі
docker compose --profile app up -d --build
docker compose exec backend node dist/db/seed.js
```

Після запуску сайт доступний на **`http://localhost`**.

---

## 2. Локальна розробка (ноутбук)

Потрібно: **Node.js 22+** і **Docker** (для PostgreSQL).

```bash
cp .env.example .env
docker compose up -d db

cd backend
npm install
npm run db:migrate              # застосувати міграції БД
npm run db:seed                 # заповнити категорії, деталі та дрони
npm test                        # тести сумісності
npm run dev                     # API на http://localhost:3000

# в іншому терміналі
cd frontend
npm install
npm run dev                     # сайт на http://localhost:5173
```

Vite автоматично проксує `/api` на бекенд, тому cookie-сесії працюють без додаткового налаштування CORS.

### Зміна схеми БД (Drizzle)
1. Оновіть `backend/src/db/schema.ts`.
2. `npm run db:generate` — згенерує SQL-міграцію в `backend/drizzle/`.
3. `npm run db:migrate` — застосує зміни до бази даних.

---

## 3. Продакшн-розгортання (Orange Pi 3B / ARM64)

Усі сервіси (`postgres:16-alpine`, `node:22-slim`, `nginx:alpine`) підтримують архітектуру ARM64.

```bash
cp .env.example .env            # вкажіть надійний пароль БД, NODE_ENV=production, COOKIE_SECURE=true
docker compose --profile app up -d --build
docker compose exec backend node dist/db/seed.js
```

* Для збереження ресурсу SD-картки том `pgdata` рекомендується розміщувати на USB HDD або SSD.
* Публічний HTTPS-доступ організовано через **Cloudflare Tunnel (`cloudflared`)** без відкриття портів роутера.
* Резервне копіювання БД: `docker compose exec db pg_dump -U technokit technokit > backup.sql`

---

## 4. Основні API-ендпоінти

| Метод | Шлях | Опис |
|---|---|---|
| `GET` | `/api/health` | Перевірка стану сервера та з'єднання з БД |
| `GET` | `/api/categories` | Категорії з кількістю деталей |
| `GET` | `/api/products` | Каталог (`category, q, brand, propInch, cells, stackMount, motorMount, cpu, blades, connector, protocol, system, minPrice, maxPrice, inStock, sort, page, limit`) |
| `GET` | `/api/products/:id` | Детальна інформація про компонент |
| `GET` | `/api/brands` · `/api/stats` | Перелік брендів (з фільтром за категорією) та статистика |
| `GET` | `/api/drones` · `/api/drones/:slug` | Готові збірки та серійні моделі дронів |
| `POST` | `/api/compat/check` | Перевірка збірки `{ items: [{ productId, quantity }] }` + підказки замін |
| `POST` | `/api/compat/annotate` | Статус сумісності карток каталогу відносно поточної збірки |
| `POST` | `/api/compat/hydrate` | Актуалізація даних збірки з сервера |
| `POST` | `/api/auth/register` · `/login` · `/logout` | Реєстрація та авторизація (сесії в `httpOnly` cookie + Google OAuth) |
| `GET` | `/api/auth/me` | Поточний авторизований користувач |
| `GET/POST` | `/api/builds` | Список та створення збережених збірок користувача |
| `GET/PATCH/DELETE` | `/api/builds/:id` | Перегляд, перейменування та видалення збірки |
| `PUT` | `/api/builds/:id/items` | Оновлення складу збірки |

---

## 5. Перевірка сумісності (`backend/src/lib/compat.ts`)

Рушій перевіряє 6 груп параметрів і повертає статуси: `ok` · `warn` · `fail` · `open` (недостатньо даних — потрібна ручна перевірка) · `idle`.

| Перевірка | Що аналізується |
|---|---|
| **Комплектність** | Рама, 4 мотори, 4 пропелери (2 CW + 2 CCW), ESC (або AIO FC), польотний контролер, акумулятор |
| **Схема кріплення** | Відповідність монтажних отворів рами під стек (`30.5×30.5`, `20×20`, `16×16`) та мотори (`16×16`, `19×19`) |
| **Діапазон напруги** | Напруга акумулятора (`S`) проти обмежень моторів, ESC та FC; співвідношення `KV × V` до пропелера |
| **Струмове навантаження** | Піковий струм 4 моторів проти номіналу ESC на канал і можливостей акумулятора (`А·год × C`) |
| **Зазор пропелерів** | Діаметр пропелера проти максимального розміру рами, валу та діапазону мотора |
| **FC ↔ ESC** | Спільний стек виробника (`stack_family`) або перевірка сумісності роз'ємів і Betaflight target |

---

## 6. Додатковий Python-модуль (FastAPI + Pytest)

```bash
python -m venv .venv
source .venv/bin/activate          # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt

docker compose up -d db
python -m pytest                   # тести схеми БД, query builder та FastAPI API
python -m app.main                 # перевірка кількості записів у таблицях
```

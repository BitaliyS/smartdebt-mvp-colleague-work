# SmartDebt MVP

Управление дебиторской задолженностью, расчёт ЧОЭ, канбан взыскания.

## Phase 1 — Инфраструктура

### Стек
- **Backend:** Python 3.12, FastAPI, SQLAlchemy (async), Alembic
- **DB:** PostgreSQL 16, **Queue:** Redis 7
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS
- **Инфра:** Docker & docker-compose

### Запуск (Phase 1)

1. Скопировать переменные окружения (уже есть `.env` из примера):
   ```bash
   cp .env.example .env   # при необходимости отредактировать
   ```

2. Запустить все сервисы:
   ```bash
   docker compose up --build
   ```

3. **Первый запуск:** создать админа в БД (один раз после `up`):
   ```bash
   docker compose exec backend alembic upgrade head
   docker compose exec backend python -m scripts.create_initial_user
   ```

4. Открыть:
   - **API:** http://localhost:8000 (или порт из `.env`, например 8002)
   - **API health:** http://localhost:8000/health
   - **Frontend:** http://localhost:5173 (или порт из `.env`, например 5174)

5. **Вход в систему:** email `admin@smartdebt.example`, пароль `admin`.

### Локальный запуск без Docker

- **Backend:** из каталога `backend` установить зависимости и запустить:
  ```bash
  cd backend && pip install -r requirements.txt && uvicorn app.main:app --reload
  ```
  PostgreSQL и Redis должны быть запущены локально; в `.env` указать `DATABASE_URL` и `REDIS_URL`.

- **Frontend:** из каталога `frontend`:
  ```bash
  cd frontend && npm install && npm run dev
  ```

### Миграции (Alembic)

Из каталога `backend` (с настроенным `DATABASE_URL`):

```bash
cd backend
# Применить миграции
alembic upgrade head
# Создать первого пользователя (admin)
python -m scripts.create_initial_user
# Логин: admin@smartdebt.example / admin
```

---

## Phase 2 — Модели БД и JWT/RBAC

- **Модели:** `users`, `contragents`, `debts`, `payments`, `legal_workflow`, `fin_calculations`, `documents`, `deadlines`, `audit_log`.
- **Роли:** `admin`, `lawyer`, `accountant`, `manager`. Использование: `Depends(require_roles(Role.ADMIN, Role.LAWYER))`.
- **Auth:** `POST /api/v1/auth/login` (email + password → JWT), `GET /api/v1/auth/me` (Bearer token → текущий пользователь).
- **Прокси фронта:** в Docker задаётся `API_PROXY_TARGET=http://backend:8000`; локально по умолчанию `http://localhost:8000`.
- **Backend в Docker:** добавлены `restart: unless-stopped` и healthcheck (curl `/health`).

---

## Phase 3 — Core API (CHOE, Kanban, документы, аудит)

- **POST /api/v1/sync/debts** — mock импорта из 1С (роли: admin, accountant).
- **POST /api/v1/debts/{debt_id}/payments** — внесение платежа, пересчёт баланса (admin, accountant).
- **POST /api/v1/debts/{debt_id}/choe** — расчёт ЧОЭ, сохранение в fin_calculations (lawyer).
- **PATCH /api/v1/workflow/{debt_id}/stage** — смена этапа канбана (обязательный комментарий), аудит (lawyer, manager).
- **PATCH /api/v1/workflow/{debt_id}/suspend** — приостановка взыскания (lawyer).
- **POST /api/v1/documents/generate** — генерация .docx по долгу (lawyer, manager).
- **GET /api/v1/documents/download/{document_id}** — скачивание сгенерированного файла.
- **GET /api/v1/deadlines/upcoming** — предстоящие дедлайны; **POST /api/v1/deadlines/mock-notify** — заглушка уведомлений (SMTP не вызывается).

Все изменения состояния пишутся в `audit_log`. Этапы канбана: Просрочка → Претензия → Суд → Исполнение.

---

## Phase 4 — Frontend (React + Tailwind)

- **Layout:** `Sidebar` (навигация, бейджи, пользователь), `Topbar` (заголовок страницы, поиск, кнопка «Уведомления»), `AppLayout` с `Outlet`.
- **Роутинг (React Router):** `/` — дашборд, `/kanban` — канбан, `/registry` — реестр, `/deadlines` — дедлайны, `/upload` — загрузка из 1С, `/settings` — настройки, `/notifications` — уведомления, `/debt/:debtId` — карточка долга.
- **Компоненты:** `MetricsGrid`, `DashboardCharts` (Bar + Line + воронка через react-chartjs-2), `KanbanBoard`, `DebtCard` (варианты urgent/warn/ok, теги), `NotificationList` (критичные/предупреждения/инфо, «Принято к сведению»), `MoveStageModal`.
- **Страницы:** Dashboard, Kanban, Notifications, DebtCard (реквизиты, финансы, история, виджет ЧОЭ, кнопки перевода этапа/остановки), Registry (таблица), Deadlines, Upload (зона загрузки), Settings (параметры ЧОЭ).
- Стили переведены на Tailwind в соответствии с прототипом (цвета, отступы, границы).

---

## Phase 5 — Интеграция фронта с API

- **API-клиент (axios):** `src/api/client.ts` — baseURL из `VITE_API_BASE_URL`, интерцептор с `Authorization: Bearer <token>`, при 401 редирект на `/login`.
- **Авторизация:** JWT в `localStorage` (`smartdebt_token`), `AuthContext` (user, login, logout, refreshUser), страница `/login` (email + пароль). После входа редирект на запрошенную страницу или на `/`.
- **Защита маршрутов:** `ProtectedRoute` — при отсутствии пользователя редирект на `/login`, при загрузке показ «Загрузка…».
- **Sidebar:** данные пользователя из `useAuth()` (ФИО, роль), кнопка «Выход».
- **Канбан:** список долгов через `GET /api/v1/debts`, группировка по этапу (Просрочка / Претензия / Суд / Исполнение), карточки ведут на `/debt/:id`.
- **Реестр:** `GET /api/v1/debts`, таблица со ссылками на карточку долга.
- **Карточка долга:** `GET /api/v1/debts/:id` (реквизиты, финансы), кнопки:
  - «Сформировать претензию» → `POST /documents/generate` + скачивание файла;
  - «Перевести этап» → модалка с этапом и комментарием → `PATCH /workflow/:id/stage`;
  - «Рассчитать ЧОЭ» → `POST /debts/:id/choe` с выбранным P (0.8/0.5/0.2);
  - «Остановить / Списать» → `PATCH /workflow/:id/suspend`.
- **Загрузка из 1С:** клик по зоне → `POST /api/v1/sync/debts` (mock), вывод результата импорта.
- **Дедлайны:** `GET /api/v1/deadlines/upcoming`, список с ссылками на долги.

**Бэкенд:** добавлены `GET /api/v1/debts` (список с фильтром по этапу) и `GET /api/v1/debts/:id` (детали с контрагентом и текущим workflow).

# To-Do App

A simple multi-user to-do lists app. Each signed-in user manages their own
lists and items; data is stored server-side in PostgreSQL, so the same lists
appear from any browser or device.

## Features

- **Authentication**
  - Sign up with an email or username and a password.
  - Log in / log out.
  - Sessions are signed JWTs stored in an `httpOnly` cookie and persist across
    page refreshes until logout or expiry (7 days).
  - Signed-out visitors are redirected away from list pages.
  - Clear error messages for invalid credentials, duplicate accounts, empty
    fields, and short passwords.
- **Lists**
  - Create, rename, and delete lists (deletion uses an accessible confirmation modal).
  - Each list card shows its open-item count and any overdue-item count.
- **Items**
  - Add items with optional due dates, edit item text and due date, mark done / not done, delete items.
  - Overdue open items are highlighted with their formatted due date and an **Overdue** badge; items due today are marked **Today**.
  - Reorder items via drag-and-drop (desktop) or up/down buttons (mobile), persisted in PostgreSQL.
  - Filter items by **All**, **Open**, or **Done**, and remove finished items with **Clear completed**.
  - Done items are struck through and sorted below open items.
- **Appearance**
  - Dark / Light mode toggle saved in `localStorage` with system-preference fallback and no flash on reload.
- **Security / data isolation**
  - Passwords are hashed with bcrypt.
  - Every list and item query is scoped by the signed-in user's id, so a user
    cannot read or modify another user's data even by editing URLs or forging
    requests (foreign ids simply miss every query).
- **Responsive** UI works on phone screens and desktops (Tailwind CSS).

## Stack

- [Next.js](https://nextjs.org/) 16 (App Router, TypeScript, Server Actions)
- [Tailwind CSS](https://tailwindcss.com/) 4
- [PostgreSQL](https://www.postgresql.org/) via the `pg` driver
- JWT sessions ([jose](https://github.com/panva/jose)) in httpOnly cookies
- [bcryptjs](https://github.com/dcodeIO/bcrypt.js) password hashing

## Getting started

Prerequisites: Node.js 20+ (built and tested on Node 22) and a PostgreSQL
server you can reach.

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Create the database** (once, with your own Postgres credentials):

   ```bash
   psql -U postgres -c "CREATE DATABASE todo_app;"
   ```

   Tables (`users`, `lists`, `items`) are created automatically the first time
   the app talks to the database.

3. **Configure environment**

   Copy the example file and point it at your database:

   ```bash
   cp .env.example .env.local
   ```

   Then edit `.env.local`:

   - `DATABASE_URL` – e.g. `postgresql://postgres:YOUR_PASSWORD@localhost:5432/todo_app`
   - `JWT_SECRET` – a long random string (`openssl rand -hex 32`)

4. **Run the dev server**

   ```bash
   npm run dev
   ```

   Open http://localhost:3000, sign up, create a list, and add items.

### Production build

```bash
npm run build
npm start
```

## Running on a different computer

1. Install Node.js 20+ and PostgreSQL.
2. Clone/copy this folder (everything needed is committed except
   `node_modules` and `.env.local`).
3. `npm install`
4. Create an empty `todo_app` database (step 2 above) and set
   `DATABASE_URL` / `JWT_SECRET` in `.env.local`.
5. `npm run build && npm start` (or `npm run dev`).

## Hosting

The app was deployed on Render: the web service runs `npm run build` and
`npm start` there, and the PostgreSQL instance it connects to is Render's
managed Postgres. The `DATABASE_URL` and `JWT_SECRET` environment variables are
configured on the Render service; the database schema was applied automatically
on first use.

## Project layout

- `lib/db.ts` – PostgreSQL pool, idempotent schema bootstrap, query helper.
- `lib/jwt.ts` – session JWT signing/verification (`jose`, HS256).
- `lib/auth.ts` – password hashing, session cookie handling, current-user lookup.
- `proxy.ts` – request proxy (Next.js "middleware" successor) guarding `/lists/*`.
- `lib/actions/` – server actions for auth and lists/items CRUD.
- `app/` – routes: `/login`, `/signup`, `/lists`, `/lists/[id]`.
- `components/` – client components (forms, inline editing, confirm dialogs).

## Test Account

- Account Username: atf_account_1
- Account Password: vu5RXp3SjYPaFPn
- Live URL: https://to-do-app-eh8n.onrender.com

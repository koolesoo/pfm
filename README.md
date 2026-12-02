# Personal Finance — Telegram Mini App prototype

Responsive Next.js prototype for a personal finance Telegram Mini App.

## Quick local preview (Mac)

Requirements: Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Changes are saved in this browser only (`localStorage`). Demo data only; no bank connections or backend are connected.

## Publish a temporary preview with GitHub Pages

This project is configured for static export.

1. Create a new **public** GitHub repository, for example `personal-finance-miniapp`.
2. Upload the contents of this folder to the repository root (not the enclosing folder).
3. Push the files to the `main` branch.
4. In GitHub open **Settings → Pages** and set **Build and deployment → Source: GitHub Actions**.
5. Open the **Actions** tab and wait for `Deploy static Mini App to GitHub Pages` to finish.
6. GitHub will show the preview URL, usually `https://YOUR-USERNAME.github.io/personal-finance-miniapp/`.

The GitHub Actions workflow builds the static site and deploys it automatically on every push to `main`.

## Telegram Mini App

GitHub Pages is suitable for a temporary visual preview in a browser. It can also host the static frontend over HTTPS, but it does **not** provide the backend, database, secure personal authentication, or bank integrations. Before connecting real financial data, deploy the API separately and validate Telegram `initData` server-side.

## Included

- Overview dashboard with sample balances and monthly totals
- Accounts for Alfa-Bank, T-Bank, Sberbank and Yandex Bank
- Transaction list with search and type filters
- Create, edit and delete manual transactions
- Manual account reconciliation with a separately displayed adjustment
- Telegram WebApp initialization (`ready()` / `expand()`)
- Local browser persistence

## Limitations

All financial data is demo data. Changes are saved only in the current browser's `localStorage`; they do not sync across devices. No backend, PostgreSQL, bank API, authentication, audit log, or cross-device sync is connected yet.

# Разработка, конфигурация, деплой и откат

## Требования и запуск

- Node.js (workflow использует 22).
- npm и доступ к npm registry при первой установке.

```sh
npm install
npm run dev
```

Другие package scripts: `npm run build`, `npm run start`, `npm run lint`. Проект не содержит отдельного тестового набора.

## Переменные окружения

| Переменная | Назначение |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL проекта Supabase. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Публичный ключ для клиентских запросов Supabase. |
| `GITHUB_PAGES` | Установить `true` для Pages export. |
| `GITHUB_REPOSITORY` | `owner/repo`; используется для base path. |

`NEXT_PUBLIC_*` переменные встраиваются в браузер и не являются секретами. Не использовать `service_role` или secret API key в клиенте. Для Supabase Auth проверь Redirect URLs в Authentication → URL Configuration: Pages URL `https://koolesoo.github.io/pfm/` и локальный `http://localhost:3000/` должны быть разрешены.

## Сборка и GitHub Pages

`.github/workflows/deploy.yml`:

1. запускается push в `main` или вручную;
2. checkout репозитория, установка Node 22;
3. `npm install`;
4. `npm run build` с `GITHUB_PAGES=true` и `GITHUB_REPOSITORY`;
5. загрузка `out` Pages artifact;
6. публикация через `actions/deploy-pages@v4`.

Сайт: `https://koolesoo.github.io/pfm/`. Следи за build и deploy jobs в Actions; зелёная сборка сама по себе не доказывает, что пользовательский сценарий проверен в браузере.

Actions `checkout@v4` и `setup-node@v4` на момент последнего наблюдавшегося workflow выдавали предупреждение о Node.js 20 и принудительном Node 24. Это warning, не причина завершения сборки с ошибкой.

## Вход и облачная настройка

`lib/cloud.ts` использует прямой REST API Supabase. Проверь в Dashboard:

- Auth email/password включён;
- Redirect URL для Pages добавлен;
- таблица `public.pfm_user_data` доступна через Data API;
- RLS включена, пользователь имеет доступ только к собственной строке;
- ключ клиентского приложения — publishable, не service role.

При создании нового cloud пользователя, если облачной строки ещё нет, приложение может инициализировать демонстрационный `seed()`; тестовые данные нужно отличать от пользовательских записей.

## Добавление новой сущности/поля

1. Измени TypeScript тип и нормализацию в `app/page.tsx`.
2. Добавь поле в seed и импортер старых cloud JSON с fallback.
3. Если сущность должна сохраняться локально: обнови `PersistedShape`, object store list, `DB_VERSION`, mapping save/load в `lib/storage.ts`.
4. Обнови backup import/export и финансовые расчёты.
5. Обнови docs/data model + financial rules.
6. Убедись, что RLS и ownership модель облачной таблицы не изменились.

## Первая точка отката

Ветка GitHub `release/v1.0.0` зафиксирована на commit:

```text
1476d15eecb3fc25909524322fbf592d3ecf0ad6
```

Это кодовый снимок MVP до документационного коммита. Обычная работа продолжается в `main`; ветку checkpoint не передвигать. Для безопасного отката создай PR/rollback branch от checkpoint. Не делай force-push без явной необходимости — он переписывает историю публикаций.

Branch является ссылкой на commit; сам commit также сохранён в истории main как предок.

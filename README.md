# Копилка — персональные финансы

Веб-приложение на Next.js для личных счетов, операций, кредитов, бюджетов и прогноза денег.

## Облачное хранение

Приложение использует Supabase Auth по почте и паролю и сохраняет состояние пользователя в `public.pfm_user_data`. В строке хранится только один аккаунт владельца; Row Level Security разрешает доступ только к строке, где `user_id` совпадает с текущим `auth.uid()`.

Клиентское приложение использует только publishable API key. Ключ `service_role` в браузер не помещать. Для восстановления предусмотрен экспорт и импорт JSON из профиля.

Для подтверждения почты адрес страницы приложения должен быть добавлен в Supabase → Authentication → URL Configuration → Redirect URLs. Адрес Pages: `https://koolesoo.github.io/pfm/`; локальная разработка использует текущий адрес `localhost`.

## Запуск

```sh
npm install
npm run dev
```

Сборка GitHub Pages запускается workflow в `.github/workflows/deploy.yml`.

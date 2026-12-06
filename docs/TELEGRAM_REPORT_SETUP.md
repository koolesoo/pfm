# Ежедневный финансовый отчёт в Telegram

Реализация использует GitHub Actions (ежедневно в 07:00 по Москве и по workflow_dispatch), Supabase Edge Function для Telegram callback и личную запись PFM в Supabase.

## Необходимая настройка владельцем

Секреты нельзя передавать в чат.

1. Создать Telegram-бота через @BotFather и скопировать токен.
2. В Settings → Secrets and variables → Actions репозитория koolesoo/pfm добавить:
   - TELEGRAM_BOT_TOKEN — токен от BotFather;
   - TELEGRAM_CHAT_ID — личный chat_id бота после команды /start;
   - SUPABASE_URL — URL проекта PFM;
   - SUPABASE_SERVICE_ROLE_KEY — серверный ключ Supabase (только GitHub Actions secret);
   - PFM_USER_ID — UUID владельца строки public.pfm_user_data.
3. В Supabase → Edge Functions → Secrets проекта PFM добавить:
   - GITHUB_ACTIONS_TOKEN — fine-grained GitHub token только с Actions: write на koolesoo/pfm;
   - GITHUB_REPOSITORY=koolesoo/pfm;
   - GITHUB_REF=main;
   - TELEGRAM_BOT_TOKEN — токен от BotFather;
   - TELEGRAM_WEBHOOK_SECRET — случайная строка 1–256 символов (только латинские буквы, цифры, дефис, подчёркивание).
4. Развернуть функцию telegram-webhook. Для неё требуется verify_jwt=false: Telegram не посылает Supabase JWT; функция сама проверяет X-Telegram-Bot-Api-Secret-Token.
5. После merge workflow в main установить Telegram webhook один раз:
   https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://pkgruqkmembymwcvbspa.supabase.co/functions/v1/telegram-webhook&secret_token=<TELEGRAM_WEBHOOK_SECRET>
6. Написать боту /start и вручную запустить workflow Telegram financial report для первой проверки.

Не публикуйте service_role key и bot token. GitHub Actions job получает только необходимые значения через Secrets.

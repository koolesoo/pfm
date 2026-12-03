# Модель данных и хранение

## Главный объект `DB`

Тип `DB` объявлен в `app/page.tsx`. Поля сохраняются как полный пользовательский снимок в облаке и как отдельные object stores локально.

| Поле | Содержимое |
|---|---|
| `accounts` | Счета, наличные и кредитные карты. |
| `debts` | Банковские кредиты с графиком платежей. |
| `personalDebts` | Долги частным лицам. |
| `tx` | Журнал операций — источник расчёта балансов. |
| `plans` | Разовые и повторяющиеся будущие движения. |
| `budgets` | Месячные лимиты по категориям. |
| `audit` | История изменений в интерфейсе. |
| `salary` | Версии правил расчёта зарплаты и отпуска. |

Новые поля для старых записей должны нормализоваться с безопасным значением по умолчанию. Например, старые cloud JSON могут не содержать `personalDebts`; импорт должен подставить `[]`.

## Сущности

### Счёт `Acc`

`id`, `name`, `bank`, `kind` (`debit | cash | credit`), `opening`, `limit`. Для накопительного счёта: `interestRate`, `interestMethod`, `interestStart`. Для кредитной карты: `creditPayment` и `creditPaymentDay` задают ежемесячный плановый платёж.

`opening` используется как исходное значение для проигрывания журнала. Для кредитной карты значение отражает исходный долг. Удаление счёта с привязанными транзакциями требует явного подтверждения и удаляет эти операции; счета, используемые в графике списаний кредита, сначала надо отвязать.

### Транзакция `Tx`

`id`, `date` (`YYYY-MM-DD`), `name`, `category`, `kind`, `amount`, `account`; дополнительные поля: `to`, `debt`, `personalDebt`, `principal`, `interest`, `fee`, `memo`, `importFiles[]`, `importKeys[]`, `importMeta[]`.

Виды: `income`, `expense`, `transfer`, `payment`, `adjustment`. Переводы имеют счёт `account` источника и `to` получателя. Платёж по кредиту может ссылаться на `debt`; возврат частного долга — на `personalDebt`.

Импортированные операции хранят имена исходных файлов в `importFiles`; `importKeys` хранит устойчивые ключи строк выписки, чтобы повторная загрузка не добавляла операции повторно. `importMeta[]` хранит для каждого файла банк, счёт и диапазон периода. Объединённый перевод может ссылаться на несколько файлов и строк. Старые записи без этих полей допустимы.

Справочник категорий отдельно не хранится: подсказки строятся из категорий уже сохранённых доходов, расходов и планов и сортируются по частоте использования.

### Банковский кредит `Debt`

`id`, `name`, `bank`, `opening`, `rate`, `method` (`annuity | differentiated`), `months`, `startDate`, опциональные `serviceName`, `serviceAmount`, `serviceFrequency` (`monthly | once`), счёт списания `account`, массив `schedule`.

Платёж `Installment`: `id`, `date`, `principal`, `interest`, `service`, `total`, optional `paid`. График создаёт `makeSchedule`; ручная корректировка платежа сохраняется в `schedule`.

### Частный долг `PersonalDebt`

`id`, `name`, исходная сумма `amount`, договорная сумма возврата `repayAmount`, уже возвращённая общая сумма `paidAmount`, уже возвращённое тело `paidPrincipal`.

Остаток тела = `max(0, amount - paidPrincipal)`. Осталось выплатить всего = `max(0, repayAmount - paidAmount)`. Возврат записывается как транзакция `payment` со списанием выбранного счёта.

### План `Plan`

`id`, `date`, `name`, optional `category`, `amount`, `direction` (`in | out`), `repeat`. `category` допускает отсутствие в старых записях; UI должен показывать понятный fallback.

### Зарплата `Salary`

Запись версии: `id: 'salary'`, `effectiveFrom` (дата начала действия), `monthly`, `firstDay`, `secondDay`, `firstShare`, `vacationDaily`, `holidays[]` (`YYYY-MM-DD`) и `vacations[]` с `{id, from, to}`.

Версии с разными `effectiveFrom` сохраняют историю изменений. График выбирает версию, действовавшую на дату расчётной выплаты.

### Бюджет и история

`Budget`: `id`, `category`, `limit`.

`Audit`: `id`, `at` (ISO timestamp), `action`, `name`, `detail`. Изменения проходят через `update()`, который формирует новую запись аудита.

## Локальная IndexedDB

`lib/storage.ts`:

- DB name: `pfm-browser-db`.
- Текущая версия: `3`.
- Stores: `accounts`, `debts`, `personalDebts`, `transactions` (поле DB `tx`), `plans`, `budgets`, `audit`, `salary`, плюс `meta`.
- При добавлении store поднимай `DB_VERSION`; создание отсутствующего store выполняется в `onupgradeneeded`.
- `PersistedShape`, mapping в `saveDatabase`, порядок массивов в `loadDatabase` и fallback DB должны обновляться одновременно.
- `saveDatabase` очищает store и записывает новое полное состояние; не вызывай его для частичного объекта.

## Supabase Postgres

Проект Supabase: `pkgruqkmembymwcvbspa` (регион `eu-west-1`). Таблица:

```text
public.pfm_user_data
  user_id   uuid primary key references auth.users(id)
  data      jsonb
  updated_at timestamptz
```

RLS включена. Доступ `select`, `insert`, `update` разрешён только аутентифицированному владельцу строки (`auth.uid() = user_id`). Клиент читает строку по текущему `user_id` и делает upsert с `on_conflict=user_id`.

В репозитории пока нет SQL migration для создания таблицы/policies. Это надо добавить до переноса проекта/создания окружения заново. Полное состояние в JSONB упрощает MVP, но не даёт SQL-аналитики по отдельным операциям и означает last-write-wins при одновременных устройствах.

## Резервные копии

Экспорт из профиля сериализует весь `DB` в JSON. Импорт должен проверять обязательные массивы и нормализовать старые необязательные поля. Если добавляется новая сущность — включи её в экспорт/импорт и cloud JSON, а также локальное хранилище.

Для `Acc` кредитной карты доступны необязательные `creditPayment` и `creditPaymentDay` — сумма и число ежемесячного ожидаемого списания. Для операций доступно необязательное `time` в формате `HH:mm`. Начальное состояние счёта пересчитывается через поле DB `trackingStart` и фактический баланс в мастере старта учёта; дополнительного store не требуется.

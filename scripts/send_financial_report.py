import json
import os
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, timedelta

def required(name):
    value = os.environ.get(name, "").strip()
    if not value:
        raise SystemExit(f"Missing GitHub Actions secret: {name}")
    return value

def request(url, headers, body=None):
    data = None if body is None else json.dumps(body, ensure_ascii=False).encode()
    req = urllib.request.Request(url, data=data, headers=headers, method="GET" if body is None else "POST")
    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            return json.loads(response.read().decode())
    except urllib.error.HTTPError as error:
        detail = error.read().decode(errors="replace")[:500]
        raise RuntimeError(f"HTTP {error.code}: {detail}") from error

def money(value):
    return f"{value:,.0f}".replace(",", " ") + " ₽"

def main():
    base = required("SUPABASE_URL").rstrip("/")
    key = required("SUPABASE_SERVICE_ROLE_KEY")
    user_id = required("PFM_USER_ID")
    bot_token = required("TELEGRAM_BOT_TOKEN")
    chat_id = required("TELEGRAM_CHAT_ID")
    query = urllib.parse.urlencode({"user_id": f"eq.{user_id}", "select": "data", "limit": "1"})
    rows = request(f"{base}/rest/v1/pfm_user_data?{query}", {
        "apikey": key, "Authorization": f"Bearer {key}", "Accept": "application/json"
    })
    if not rows:
        raise RuntimeError("No PFM data found for PFM_USER_ID")
    db = rows[0]["data"]
    accounts = db.get("accounts", [])
    tx = db.get("tx", [])
    today = date.today()
    month_start = today.replace(day=1).isoformat()
    end_30 = (today + timedelta(days=30)).isoformat()

    balances = {a["id"]: float(a.get("opening", 0) or 0) for a in accounts}
    for item in sorted((t for t in tx if t.get("date", "") >= (db.get("trackingStart") or "0000-01-01")), key=lambda t: (t.get("date", ""), t.get("time", ""))):
        kind, amount = item.get("kind"), float(item.get("amount", 0) or 0)
        account = item.get("account")
        if kind == "income" and account in balances:
            balances[account] += amount
        elif kind == "expense" and account in balances:
            balances[account] += amount if next((a.get("kind") for a in accounts if a["id"] == account), "") == "credit" else -amount
        elif kind == "payment" and account in balances:
            balances[account] -= amount
        elif kind == "transfer":
            if account in balances: balances[account] -= amount
            target = item.get("to")
            if target in balances:
                target_kind = next((a.get("kind") for a in accounts if a["id"] == target), "")
                balances[target] += -amount if target_kind == "credit" else amount

    cash = sum(balances.get(a["id"], 0) for a in accounts if a.get("kind") != "credit")
    card_debt = sum(max(0, balances.get(a["id"], 0)) for a in accounts if a.get("kind") == "credit")
    bank_debt = 0.0
    due_30 = 0.0
    for debt in db.get("debts", []):
        paid_principal = sum(float(t.get("principal", 0) or 0) for t in tx if t.get("kind") == "payment" and t.get("debt") == debt.get("id"))
        bank_debt += max(0, float(debt.get("opening", 0) or 0) - paid_principal)
        due_30 += sum(float(p.get("total", 0) or 0) for p in debt.get("schedule", []) if not p.get("paid") and today.isoformat() < p.get("date", "") <= end_30)
    personal = sum(max(0, float(d.get("amount", 0) or 0) - float(d.get("paidPrincipal", 0) or 0)) for d in db.get("personalDebts", []))
    for account in accounts:
        if account.get("kind") == "credit" and float(account.get("creditPayment", 0) or 0) > 0:
            day = int(account.get("creditPaymentDay") or 1)
            for offset in range(2):
                month_index = today.month - 1 + offset
                year, month = today.year + month_index // 12, month_index % 12 + 1
                last_day = (date(year + (month == 12), 1 if month == 12 else month + 1, 1) - timedelta(days=1)).day
                due_date = date(year, month, min(day, last_day))
                if today < due_date <= today + timedelta(days=30):
                    due_30 += float(account["creditPayment"])
                    break

    month_tx = [t for t in tx if month_start <= t.get("date", "") <= today.isoformat()]
    income = sum(float(t.get("amount", 0) or 0) for t in month_tx if t.get("kind") == "income")
    expenses = sum(float(t.get("amount", 0) or 0) for t in month_tx if t.get("kind") == "expense")
    expenses += sum(float(t.get("interest", 0) or 0) + float(t.get("fee", 0) or 0) for t in month_tx if t.get("kind") == "payment")

    for plan in db.get("plans", []):
        plan_date = plan.get("date", "")
        if today.isoformat() < plan_date <= end_30 and plan.get("direction") == "out":
            due_30 += float(plan.get("amount", 0) or 0)

    total_debt = card_debt + bank_debt + personal
    report = (
        f"📊 Финансовый отчёт · {today:%d.%m.%Y}\n\n"
        f"Деньги на счетах: {money(cash)}\n"
        f"Долги всего: {money(total_debt)}\n"
        f"  • кредитные карты: {money(card_debt)}\n"
        f"  • кредиты: {money(bank_debt)}\n"
        f"  • личные долги: {money(personal)}\n\n"
        f"С начала месяца получено: {money(income)}\n"
        f"Расходы с начала месяца: {money(expenses)}\n"
        f"Плановые платежи на 30 дней: {money(due_30)}"
    )
    request(f"https://api.telegram.org/bot{bot_token}/sendMessage", {"Content-Type": "application/json"}, {
        "chat_id": chat_id,
        "text": report,
        "reply_markup": {"inline_keyboard": [[{"text": "Обновить отчёт", "callback_data": "refresh_report"}]]}
    })

if __name__ == "__main__":
    main()

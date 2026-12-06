import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ ok: false }, 405);
  const secret = Deno.env.get("TELEGRAM_WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return json({ ok: false }, 401);
  }

  let update: any;
  try { update = await req.json(); } catch { return json({ ok: false }, 400); }
  const callback = update?.callback_query;
  if (!callback || callback.data !== "refresh_report") return json({ ok: true });

  const token = Deno.env.get("GITHUB_ACTIONS_TOKEN");
  const repository = Deno.env.get("GITHUB_REPOSITORY");
  const ref = Deno.env.get("GITHUB_REF") || "main";
  const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
  if (!token || !repository || !botToken) return json({ ok: false, error: "Missing function secrets" }, 500);

  const answer = fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ callback_query_id: callback.id, text: "Готовлю свежий отчёт…" }),
  });
  const dispatch = fetch(`https://api.github.com/repos/${repository}/actions/workflows/telegram-report.yml/dispatches`, {
    method: "POST",
    headers: {
      "authorization": `Bearer ${token}`,
      "accept": "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      "content-type": "application/json",
    },
    body: JSON.stringify({ ref }),
  });
  const [telegramResult, githubResult] = await Promise.all([answer, dispatch]);
  if (!telegramResult.ok || !githubResult.ok) return json({ ok: false, dispatch_status: githubResult.status }, 502);
  return json({ ok: true }, 200);
});

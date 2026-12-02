export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://pkgruqkmembymwcvbspa.supabase.co';
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_VB08zIw_uwTKlMdyc47U_g_XEDxPvtz';
export const cloudEnabled = Boolean(SUPABASE_URL && SUPABASE_KEY);

export type CloudSession = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: { id: string; email?: string };
};

const SESSION_KEY = 'pfm-supabase-session-v1';
type AuthResponse = Partial<CloudSession> & { expires_in?: number; error_description?: string; msg?: string; message?: string };

function persistSession(session: CloudSession | null) {
  if (typeof localStorage === 'undefined') return;
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
}

function normalizeSession(raw: AuthResponse): CloudSession | null {
  if (!raw.access_token || !raw.refresh_token || !raw.user?.id) return null;
  return { access_token: raw.access_token, refresh_token: raw.refresh_token, expires_at: raw.expires_at || Math.floor(Date.now() / 1000) + (raw.expires_in || 3600), user: raw.user };
}

async function authRequest(path: string, body: Record<string, unknown>): Promise<AuthResponse> {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.msg || result.message || result.error_description || 'Не удалось связаться с Supabase Auth');
  return result;
}

export async function restoreCloudSession(): Promise<CloudSession | null> {
  if (typeof window === 'undefined') return null;
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const token = hash.get('access_token'), refreshToken = hash.get('refresh_token');
  if (token && refreshToken) {
    const userResponse = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` } });
    const user = await userResponse.json();
    const session = user?.id ? { access_token: token, refresh_token: refreshToken, expires_at: Math.floor(Date.now() / 1000) + Number(hash.get('expires_in') || 3600), user } : null;
    if (session) persistSession(session);
    window.history.replaceState({}, '', window.location.pathname + window.location.search);
    if (session) return session;
  }
  let saved: CloudSession | null = null;
  try { saved = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null') as CloudSession | null; } catch { saved = null; }
  if (!saved) return null;
  if (saved.expires_at > Math.floor(Date.now() / 1000) + 60) return saved;
  try {
    const refreshed = normalizeSession(await authRequest('token?grant_type=refresh_token', { refresh_token: saved.refresh_token }));
    persistSession(refreshed);
    return refreshed;
  } catch {
    persistSession(null);
    return null;
  }
}

export async function signIn(email: string, password: string): Promise<CloudSession> {
  const session = normalizeSession(await authRequest('token?grant_type=password', { email, password }));
  if (!session) throw new Error('Вход не завершён. Проверь почту и подтверждение аккаунта.');
  persistSession(session);
  return session;
}

export async function signUp(email: string, password: string): Promise<CloudSession | null> {
  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const endpoint = `signup?redirect_to=${encodeURIComponent(redirectTo)}`;
  const session = normalizeSession(await authRequest(endpoint, { email, password }));
  if (session) persistSession(session);
  return session;
}

export async function signOut(session: CloudSession | null): Promise<void> {
  try {
    if (session) await fetch(`${SUPABASE_URL}/auth/v1/logout`, { method: 'POST', headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.access_token}` } });
  } finally { persistSession(null); }
}

export async function readCloudData<T>(session: CloudSession): Promise<T | null> {
  const url = `${SUPABASE_URL}/rest/v1/pfm_user_data?user_id=eq.${encodeURIComponent(session.user.id)}&select=data`;
  const response = await fetch(url, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.access_token}` } });
  if (!response.ok) throw new Error('Не удалось загрузить данные из облака');
  const rows = await response.json() as { data: T }[];
  return rows[0]?.data ?? null;
}

export async function writeCloudData<T>(session: CloudSession, data: T): Promise<void> {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/pfm_user_data?on_conflict=user_id`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ user_id: session.user.id, data, updated_at: new Date().toISOString() }),
  });
  if (!response.ok) throw new Error('Изменения не синхронизировались с облаком');
}

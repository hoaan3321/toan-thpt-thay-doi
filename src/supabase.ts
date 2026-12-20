const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, '');
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(url && anonKey);

export interface AuthSession {
  access_token: string;
  refresh_token?: string;
  expires_at?: number;
  expires_in?: number;
  user?: { id: string; email?: string };
}

const SESSION_KEY = 'toan-thpt-supabase-session';

export function getSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

function saveSession(session: AuthSession | null) {
  if (session) {
    const normalized = { ...session, expires_at: session.expires_at ?? (session.expires_in ? Math.floor(Date.now() / 1000) + session.expires_in : undefined) };
    localStorage.setItem(SESSION_KEY, JSON.stringify(normalized));
  } else localStorage.removeItem(SESSION_KEY);
}

let refreshInFlight: Promise<AuthSession | null> | null = null;

export function refreshSession(): Promise<AuthSession | null> {
  // Nhiều request cùng lúc chỉ refresh một lần: refresh token xoay vòng,
  // gọi song song bằng token cũ có thể làm phiên bị hủy và đăng xuất oan.
  if (!refreshInFlight) {
    refreshInFlight = doRefreshSession().finally(() => { refreshInFlight = null; });
  }
  return refreshInFlight;
}

async function doRefreshSession(): Promise<AuthSession | null> {
  const session = getSession();
  if (!session?.refresh_token || !isSupabaseConfigured) return null;
  const res = await fetch(`${url}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: { apikey: anonKey ?? '', 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: session.refresh_token }),
  });
  if (!res.ok) {
    saveSession(null);
    return null;
  }
  const next = (await res.json()) as AuthSession;
  saveSession(next);
  return next;
}

async function ensureFreshSession(): Promise<void> {
  const session = getSession();
  if (!session) return;
  const now = Math.floor(Date.now() / 1000);
  if (!session.expires_at || session.expires_at - now < 120) await refreshSession();
}

function headers(extra: Record<string, string> = {}, useAuth = false): HeadersInit {
  const session = useAuth ? getSession() : null;
  return {
    apikey: anonKey ?? '',
    Authorization: `Bearer ${session?.access_token ?? anonKey ?? ''}`,
    ...extra,
  };
}

async function parseError(res: Response): Promise<string> {
  const text = await res.text();
  if (text.includes('57014') || text.includes('statement timeout')) return 'Dữ liệu đang tải chậm, thầy bấm lại giúp em nhé.';
  if (res.status >= 500) return 'Máy chủ dữ liệu đang bận, thầy thử lại sau ít giây nhé.';
  let msg = '';
  try {
    const d = JSON.parse(text) as Record<string, unknown>;
    msg = String(d.msg || d.message || d.error_description || d.error || d.hint || '');
  } catch { /* giữ nguyên text gốc bên dưới */ }
  const known: Record<string, string> = {
    'Invalid login credentials': 'Email hoặc mật khẩu chưa đúng, bạn kiểm tra lại nhé.',
    'Email not confirmed': 'Email chưa được xác nhận. Bạn mở hộp thư bấm link xác nhận, hoặc bấm Gửi lại email xác nhận nhé.',
    'User already registered': 'Email này đã có tài khoản. Bạn đăng nhập hoặc bấm Quên mật khẩu nhé.',
    'Password should be at least 6 characters': 'Mật khẩu cần ít nhất 6 ký tự.',
    'Unable to validate email address: invalid format': 'Email chưa đúng định dạng.',
    'Signup requires a valid password': 'Mật khẩu chưa hợp lệ, bạn đặt mật khẩu ít nhất 6 ký tự nhé.',
  };
  if (known[msg]) return known[msg];
  return msg || `Supabase ${res.status}: ${text}`;
}

const TRANSIENT_STATUS = new Set([500, 502, 503, 504]);

async function fetchTransientRetry(input: string, init: RequestInit, useAuth: boolean): Promise<Response> {
  let res = await authedFetch(input, init, useAuth);
  for (let attempt = 0; attempt < 3 && TRANSIENT_STATUS.has(res.status); attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 700 * (attempt + 1)));
    res = await authedFetch(input, init, useAuth);
  }
  return res;
}

async function fetchWithRetry(input: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 800));
    return fetch(input, init);
  }
}

async function authedFetch(input: string, init: RequestInit, useAuth: boolean): Promise<Response> {
  if (useAuth) await ensureFreshSession();
  let res = await fetchWithRetry(input, init);
  if (useAuth && res.status === 401) {
    const refreshed = await refreshSession();
    if (refreshed) {
      const nextInit: RequestInit = { ...init, headers: { ...(init.headers as Record<string, string>), Authorization: `Bearer ${refreshed.access_token}` } };
      res = await fetchWithRetry(input, nextInit);
    }
  }
  return res;
}

export async function supabaseGet<T>(path: string, params: URLSearchParams, useAuth = false): Promise<T> {
  if (!isSupabaseConfigured) throw new Error('Chưa cấu hình Supabase');
  let res: Response;
  try {
    res = await fetchTransientRetry(`${url}/rest/v1/${path}?${params.toString()}`, { headers: headers({}, useAuth) }, useAuth);
  } catch {
    throw new Error('Mạng đang chập chờn, thầy bấm lại giúp em nhé.');
  }
  if (!res.ok) throw new Error(res.status === 401 ? 'Phiên đăng nhập đã hết hạn, thầy đăng nhập lại nhé.' : await parseError(res));
  return (await res.json()) as T;
}

export async function supabaseRpc<T>(fn: string, args: Record<string, unknown>, useAuth = false): Promise<T> {
  if (!isSupabaseConfigured) throw new Error('Chưa cấu hình Supabase');
  let res: Response;
  try {
    res = await fetchTransientRetry(`${url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: headers({ 'Content-Type': 'application/json' }, useAuth), body: JSON.stringify(args) }, useAuth);
  } catch {
    throw new Error('Mạng đang chập chờn, thầy bấm lại giúp em nhé.');
  }
  if (!res.ok) throw new Error(await parseError(res));
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

export async function supabaseCount(path: string, params: URLSearchParams, useAuth = false): Promise<number> {
  if (!isSupabaseConfigured) throw new Error('Chưa cấu hình Supabase');
  const p = new URLSearchParams(params);
  p.set('select', 'id');
  const res = await fetchTransientRetry(`${url}/rest/v1/${path}?${p.toString()}`, {
    headers: headers({ Prefer: 'count=exact', Range: '0-0' }, useAuth),
  }, useAuth);
  if (!res.ok) throw new Error(await parseError(res));
  const range = res.headers.get('content-range') ?? '';
  const total = Number(range.split('/')[1]);
  return Number.isFinite(total) ? total : 0;
}

export async function supabaseInsert<T>(path: string, body: unknown, useAuth = false): Promise<T> {
  if (!isSupabaseConfigured) throw new Error('Chưa cấu hình Supabase');
  const res = await authedFetch(`${url}/rest/v1/${path}`, {
    method: 'POST',
    headers: headers({ 'Content-Type': 'application/json', Prefer: 'return=representation' }, useAuth),
    body: JSON.stringify(body),
  }, useAuth);
  if (!res.ok) throw new Error(res.status === 401 ? 'Phiên đăng nhập đã hết hạn, thầy đăng nhập lại nhé.' : await parseError(res));
  return (await res.json()) as T;
}

export async function supabaseUpdate<T>(path: string, params: URLSearchParams, body: unknown, useAuth = true): Promise<T> {
  if (!isSupabaseConfigured) throw new Error('Chưa cấu hình Supabase');
  const res = await authedFetch(`${url}/rest/v1/${path}?${params.toString()}`, {
    method: 'PATCH',
    headers: headers({ 'Content-Type': 'application/json', Prefer: 'return=representation' }, useAuth),
    body: JSON.stringify(body),
  }, useAuth);
  if (!res.ok) throw new Error(res.status === 401 ? 'Phiên đăng nhập đã hết hạn, thầy đăng nhập lại nhé.' : await parseError(res));
  return (await res.json()) as T;
}

export async function supabaseDelete(path: string, params: URLSearchParams, useAuth = true): Promise<void> {
  if (!isSupabaseConfigured) throw new Error('Chưa cấu hình Supabase');
  const res = await authedFetch(`${url}/rest/v1/${path}?${params.toString()}`, {
    method: 'DELETE',
    headers: headers({ Prefer: 'return=minimal' }, useAuth),
  }, useAuth);
  if (!res.ok) throw new Error(res.status === 401 ? 'Phiên đăng nhập đã hết hạn, thầy đăng nhập lại nhé.' : await parseError(res));
}

export async function signIn(email: string, password: string): Promise<AuthSession> {
  if (!isSupabaseConfigured) throw new Error('Chưa cấu hình Supabase');
  const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: anonKey ?? '', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const session = (await res.json()) as AuthSession;
  saveSession(session);
  return session;
}

export async function signUp(email: string, password: string, role: 'student' | 'teacher' = 'student'): Promise<AuthSession | null> {
  if (!isSupabaseConfigured) throw new Error('Chưa cấu hình Supabase');
  const res = await fetch(`${url}/auth/v1/signup?redirect_to=${encodeURIComponent(window.location.origin)}`, {
    method: 'POST',
    headers: { apikey: anonKey ?? '', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, data: { role } }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = (await res.json()) as AuthSession;
  if (data.access_token) {
    saveSession(data);
    return data;
  }
  return null;
}

export function signOut() {
  saveSession(null);
}

export function eqParams(values: Record<string, string | number | undefined>): URLSearchParams {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(values)) {
    if (v !== undefined && v !== '') p.set(k, `eq.${v}`);
  }
  return p;
}

export function ilike(value: string): string {
  // Escape ký tự đặc biệt của mẫu LIKE để "_" trong từ khóa không khớp bừa mọi ký tự.
  return `ilike.*${value.replace(/[%*,()]/g, ' ').replace(/\\/g, '\\\\').replace(/_/g, '\\_')}*`;
}

export async function recoverPassword(email: string): Promise<void> {
  const res = await fetch(`${url}/auth/v1/recover?redirect_to=${encodeURIComponent(window.location.origin)}`, {
    method: 'POST', headers: headers({ 'Content-Type': 'application/json' }, false), body: JSON.stringify({ email }),
  });
  if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.msg || d.message || `Supabase ${res.status}`); }
}

export async function resendConfirmation(email: string): Promise<void> {
  const res = await fetch(`${url}/auth/v1/resend`, {
    method: 'POST', headers: headers({ 'Content-Type': 'application/json' }, false), body: JSON.stringify({ type: 'signup', email, options: { email_redirect_to: window.location.origin } }),
  });
  if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.msg || d.message || `Supabase ${res.status}`); }
}

export async function updatePassword(accessToken: string, password: string): Promise<void> {
  const res = await fetch(`${url}/auth/v1/user`, {
    method: 'PUT', headers: { apikey: anonKey ?? '', Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ password }),
  });
  if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.msg || d.message || `Supabase ${res.status}`); }
}

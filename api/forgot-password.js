import crypto from 'node:crypto';
import nodemailer from 'nodemailer';

const attempts = new Map();

function supabaseConfig() {
  return {
    url: (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/$/, ''),
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    anonKey: process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '',
  };
}

function smtpConfig() {
  return {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || process.env.SMTP_USER || '',
  };
}

function tempPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const bytes = crypto.randomBytes(10);
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

async function sendRecoveryLink(cfg, email, origin) {
  const key = cfg.anonKey || cfg.serviceKey;
  if (!cfg.url || !key) return false;
  const redirect = origin ? `?redirect_to=${encodeURIComponent(origin)}` : '';
  const res = await fetch(`${cfg.url}/auth/v1/recover${redirect}`, {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  return res.ok;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return; }
  const cfg = supabaseConfig();
  if (!cfg.url || !cfg.serviceKey) { res.status(503).json({ error: 'Forgot password is not configured' }); return; }
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const email = String(body.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { res.status(400).json({ error: 'Email chưa đúng định dạng.' }); return; }
  const origin = String(req.headers.origin || '');
  // Chống spam đặt lại mật khẩu: tối đa 3 lần/15 phút cho mỗi email + IP.
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  const attemptKey = `${email}|${ip}`;
  const now = Date.now();
  const recent = (attempts.get(attemptKey) || []).filter((t) => now - t < 15 * 60000);
  if (recent.length >= 3) { res.status(200).json({ ok: true, mode: 'generic' }); return; }
  recent.push(now);
  attempts.set(attemptKey, recent);
  if (attempts.size > 5000) { for (const [k, v] of attempts) { if (!v.some((t) => now - t < 15 * 60000)) attempts.delete(k); } }

  // eq (không ilike): ký tự _/% trong email gửi lên không được khớp wildcard sang tài khoản khác.
  const lookup = await fetch(`${cfg.url}/rest/v1/profiles?select=user_id,email&email=eq.${encodeURIComponent(email)}&limit=1`, {
    headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}` },
  });
  const rows = lookup.ok ? await lookup.json().catch(() => []) : [];
  const profile = Array.isArray(rows) ? rows[0] : null;
  if (!profile?.user_id) { res.status(200).json({ ok: true, mode: 'generic' }); return; }

  const smtp = smtpConfig();
  if (!smtp.user || !smtp.pass) {
    await sendRecoveryLink(cfg, email, origin);
    res.status(200).json({ ok: true, mode: 'recovery_link' });
    return;
  }

  const password = tempPassword();
  // Gửi email trước, đặt mật khẩu sau: nếu gửi mail lỗi thì mật khẩu cũ vẫn dùng được,
  // người dùng không bị khóa tài khoản vì một mật khẩu tạm không tới tay.
  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: { user: smtp.user, pass: smtp.pass },
    });
    await transporter.sendMail({
      from: `"Toán Thầy Đôi - Love Math" <${smtp.from}>`,
      to: email,
      subject: 'Mật khẩu tạm thời - Toán Thầy Đôi - Love Math',
      text: `Mật khẩu tạm thời của bạn là: ${password}\n\nHãy đăng nhập bằng mật khẩu tạm thời này. Ngay sau khi đăng nhập, hệ thống sẽ yêu cầu bạn đổi sang mật khẩu mới. Không chia sẻ mật khẩu tạm thời cho người khác.`,
    });
  } catch {
    await sendRecoveryLink(cfg, email, origin);
    res.status(200).json({ ok: true, mode: 'recovery_link' });
    return;
  }

  const adminUpdate = await fetch(`${cfg.url}/auth/v1/admin/users/${profile.user_id}`, {
    method: 'PUT',
    headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ password, email_confirm: true }),
  });
  if (!adminUpdate.ok) {
    await sendRecoveryLink(cfg, email, origin);
    res.status(200).json({ ok: true, mode: 'recovery_link' });
    return;
  }

  await fetch(`${cfg.url}/rest/v1/profiles?user_id=eq.${profile.user_id}`, {
    method: 'PATCH',
    headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ must_change_password: true }),
  });

  res.status(200).json({ ok: true, mode: 'temp_password' });
}

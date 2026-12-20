const rate = new Map();

function modelCatalog() {
  const cat = [];
  const add = (provider, model, label, vision = false) => cat.push({ id: `${provider}:${model}`, provider, model, label, vision });
  if (process.env.META_MODEL_API_KEY || process.env.META_API_KEY) {
    add('meta', 'muse-spark-1.3', 'Muse Spark 1.3 (Meta)', true);
    add('meta', 'muse-wonder-1.0', 'Muse Wonder (Meta)', true);
  }
  if (process.env.GROQ_API_KEY) {
    add('groq', 'llama-3.3-70b-versatile', 'Llama 3.3 70B (Groq)');
    add('groq', 'openai/gpt-oss-120b', 'GPT-OSS 120B (Groq)');
    add('groq', 'qwen/qwen3-32b', 'Qwen3 32B (Groq)');
    add('groq', 'meta-llama/llama-4-scout-17b-16e-instruct', 'Llama 4 Scout (Groq)', true);
    add('groq', 'openai/gpt-oss-20b', 'GPT-OSS 20B (Groq)');
    add('groq', 'llama-3.1-8b-instant', 'Llama 3.1 8B (Groq)');
  }
  if (process.env.CEREBRAS_API_KEY) {
    add('cerebras', 'gpt-oss-120b', 'GPT-OSS 120B (Cerebras)');
    add('cerebras', 'llama-3.3-70b', 'Llama 3.3 70B (Cerebras)');
    add('cerebras', 'qwen-3-32b', 'Qwen3 32B (Cerebras)');
    add('cerebras', 'llama3.1-8b', 'Llama 3.1 8B (Cerebras)');
  }
  if (process.env.GEMINI_API_KEY) {
    add('gemini', 'gemini-2.5-flash', 'Gemini 2.5 Flash', true);
    add('gemini', 'gemini-2.5-flash-lite', 'Gemini 2.5 Flash-Lite', true);
    add('gemini', 'gemini-2.0-flash', 'Gemini 2.0 Flash', true);
    add('gemini', 'gemini-flash-lite-latest', 'Gemini Flash-Lite mới nhất', true);
  }
  // Free keyless providers: usable immediately, no teacher signup or API key needed.
  add('kilo', 'kilo-auto/free', 'Tự chọn miễn phí (Kilo)');
  add('kilo', 'nvidia/nemotron-3-ultra-550b-a55b:free', 'Nemotron 3 Ultra (Kilo miễn phí)');
  add('kilo', 'nvidia/nemotron-3.5-super-vl:free', 'Nemotron 3.5 Super VL (Kilo miễn phí)', true);
  add('kilo', 'baidu/ernie-5.5-flash-preview:free', 'ERNIE 5.5 Flash (Kilo miễn phí)');
  add('freeai', 'qwen7b', 'Qwen 3.6 35B (Free.ai miễn phí)');
  if (process.env.OPENROUTER_API_KEY) {
    add('openrouter', 'openrouter/free', 'Tự chọn miễn phí (OpenRouter)');
    add('openrouter', 'meta-llama/llama-3.3-70b-instruct:free', 'Llama 3.3 70B (OpenRouter)');
    add('openrouter', 'deepseek/deepseek-r1:free', 'DeepSeek R1 (OpenRouter)');
    add('openrouter', 'qwen/qwen-2.5-72b-instruct:free', 'Qwen 2.5 72B (OpenRouter)');
    add('openrouter', 'google/gemini-2.0-flash-exp:free', 'Gemini 2.0 Flash (OpenRouter)', true);
    add('openrouter', 'mistralai/mistral-small-3.1-24b-instruct:free', 'Mistral Small 3.1 (OpenRouter)', true);
  }
  if (process.env.SAMBANOVA_API_KEY) {
    add('sambanova', 'Meta-Llama-3.3-70B-Instruct', 'Llama 3.3 70B (SambaNova)');
    add('sambanova', 'DeepSeek-R1', 'DeepSeek R1 (SambaNova)');
    add('sambanova', 'Meta-Llama-3.1-405B-Instruct', 'Llama 3.1 405B (SambaNova)');
  }
  if (process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN) {
    add('cloudflare', '@cf/meta/llama-3.3-70b-instruct-fp8-fast', 'Llama 3.3 70B (Cloudflare)');
    add('cloudflare', '@cf/deepseek-ai/deepseek-r1-distill-qwen-32b', 'DeepSeek R1 32B (Cloudflare)');
    add('cloudflare', '@cf/meta/llama-3.1-8b-instruct', 'Llama 3.1 8B (Cloudflare)');
  }
  if (process.env.MISTRAL_API_KEY) {
    add('mistral', 'mistral-small-latest', 'Mistral Small');
    add('mistral', 'open-mistral-nemo', 'Mistral Nemo');
    add('mistral', 'ministral-8b-latest', 'Ministral 8B');
  }
  if (process.env.HF_TOKEN || process.env.HUGGINGFACE_API_KEY) {
    add('huggingface', 'meta-llama/Llama-3.3-70B-Instruct', 'Llama 3.3 70B (Hugging Face)');
    add('huggingface', 'Qwen/Qwen3-32B', 'Qwen3 32B (Hugging Face)');
    add('huggingface', 'deepseek-ai/DeepSeek-R1', 'DeepSeek R1 (Hugging Face)');
  }
  if (process.env.OPENAI_API_KEY) {
    add('openai', process.env.OPENAI_MODEL || 'gpt-4o-mini', 'GPT-4o mini (OpenAI)', true);
  }
  return cat;
}

function providers() {
  return [...new Set(modelCatalog().map((m) => m.provider))];
}

function cleanMessages(messages) {
  if (!Array.isArray(messages)) return [];
  return messages.slice(-10).map((m) => ({
    role: m && m.role === 'assistant' ? 'assistant' : 'user',
    content: String((m && m.content) || '').slice(0, 4000),
  })).filter((m) => m.content.trim());
}

function cleanAiText(t) {
  return String(t || '')
    .replace(/\\hfill/g, '\\quad')
    .replace(/\\\[/g, '$$').replace(/\\\]/g, '$$')
    .replace(/\\\(/g, '$').replace(/\\\)/g, '$')
    .replace(/\$\s*\n\s*/g, '$').replace(/\s*\n\s*\$/g, '$');
}

function systemPrompt(context) {
  const ctx = String(context || '').slice(0, 6000);
  const nowText = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
  return `Bạn là trợ lý AI của app Toán Thầy Đôi - Love Math. Thời gian hiện tại ở Việt Nam là ${nowText}. Nếu người dùng hỏi hôm nay, thứ, ngày hoặc giờ, phải dùng đúng thời gian này, không tự đoán ngày. Trả lời bằng tiếng Việt. Lời giải phải ngắn gọn, súc tích nhưng đầy đủ các bước chính, không lan man, không lặp ý; trình bày theo bước ngắn và kết luận đáp số rõ ràng. Mọi công thức phải nằm trong $...$ (công thức riêng dòng dùng $$...$$); chỉ dùng LaTeX đơn giản mà KaTeX hiển thị được, tuyệt đối không dùng \\hfill, không dùng ký tự toán Unicode rời rạc, không lặp lại công thức dạng chữ thường ngoài dấu $. Vectơ viết dạng $\\overrightarrow{OM}$, $\\vec{a}$. Nếu người dùng hỏi về câu hỏi/đề đang xem, hãy dựa vào ngữ cảnh sau nếu có:\n${ctx}`;
}

async function callOpenAICompatible({ url, key, model, messages, context, image, timeoutMs = 15000, maxTokens = 900, reasoningEffort }) {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs),
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}) },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: systemPrompt(context) }, ...messages.map((m, i) => (image && i === messages.length - 1 && m.role === 'user'
        ? { role: 'user', content: [{ type: 'text', text: m.content }, { type: 'image_url', image_url: { url: `data:${image.mimeType};base64,${image.data}` } }] }
        : m))],
      temperature: 0.3,
      max_tokens: maxTokens,
      ...(reasoningEffort ? { reasoning_effort: reasoningEffort } : {}),
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `AI HTTP ${res.status}`);
  return { text: cleanAiText(data?.choices?.[0]?.message?.content || ''), usage: data?.usage || null };
}

async function callGemini({ key, model, messages, context, image }) {
  const contents = messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
  if (image && contents.length) contents[contents.length - 1].parts.push({ inlineData: { mimeType: image.mimeType, data: image.data } });
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { signal: AbortSignal.timeout(15000),
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt(context) }] },
      contents,
      generationConfig: { temperature: 0.3, maxOutputTokens: 900 },
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
  return { text: cleanAiText(data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || ''), usage: null };
}

async function callCatalogModel(entry, messages, context, image) {
  const { provider, model } = entry;
  if (provider === 'gemini') return callGemini({ key: process.env.GEMINI_API_KEY, model, messages, context, image });
  const routes = {
    meta: { url: 'https://api.meta.ai/v1/chat/completions', key: process.env.META_MODEL_API_KEY || process.env.META_API_KEY },
    groq: { url: 'https://api.groq.com/openai/v1/chat/completions', key: process.env.GROQ_API_KEY },
    cerebras: { url: 'https://api.cerebras.ai/v1/chat/completions', key: process.env.CEREBRAS_API_KEY },
    openrouter: { url: 'https://openrouter.ai/api/v1/chat/completions', key: process.env.OPENROUTER_API_KEY },
    sambanova: { url: 'https://api.sambanova.ai/v1/chat/completions', key: process.env.SAMBANOVA_API_KEY },
    cloudflare: { url: `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/v1/chat/completions`, key: process.env.CLOUDFLARE_API_TOKEN },
    mistral: { url: 'https://api.mistral.ai/v1/chat/completions', key: process.env.MISTRAL_API_KEY },
    huggingface: { url: 'https://router.huggingface.co/v1/chat/completions', key: process.env.HF_TOKEN || process.env.HUGGINGFACE_API_KEY },
    openai: { url: 'https://api.openai.com/v1/chat/completions', key: process.env.OPENAI_API_KEY },
    kilo: { url: 'https://ai-gateway.kilo.ai/api/v1/chat/completions', key: process.env.KILO_API_KEY || '', keyless: true },
    freeai: { url: 'https://api.free.ai/v1/chat/completions', key: process.env.FREEAI_API_KEY || '', keyless: true },
  };
  const route = routes[provider];
  if (!route || (!route.key && !route.keyless)) throw new Error('chưa có khóa');
  const metaOpts = provider === 'meta' ? { timeoutMs: 35000, maxTokens: 2500, reasoningEffort: 'low' } : {};
  return callOpenAICompatible({ url: route.url, key: route.key, model, messages, context, image: entry.vision ? image : null, ...metaOpts });
}

function supabaseConfig() {
  return {
    url: process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '',
    anon: process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '',
  };
}

async function getMuseAccess(req) {
  const denied = { allowed: false, admin: false, usage: null, token: '' };
  const auth = String(req.headers.authorization || req.headers.Authorization || '');
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const cfg = supabaseConfig();
  if (!token || !cfg.url || !cfg.anon) return denied;
  const headers = { apikey: cfg.anon, Authorization: `Bearer ${token}` };
  try {
    const userRes = await fetch(`${cfg.url}/auth/v1/user`, { headers, signal: AbortSignal.timeout(8000) });
    if (!userRes.ok) return denied;
    const user = await userRes.json().catch(() => null);
    if (!user?.id) return denied;
    const profileRes = await fetch(`${cfg.url}/rest/v1/profiles?select=role,muse_ai_access,muse_daily_limit,muse_token_balance&user_id=eq.${encodeURIComponent(user.id)}`, { headers, signal: AbortSignal.timeout(8000) });
    if (!profileRes.ok) return denied;
    const rows = await profileRes.json().catch(() => []);
    const profile = Array.isArray(rows) ? rows[0] : null;
    if (!profile) return denied;
    const admin = profile.role === 'admin';
    let usage = null;
    const usageRes = await fetch(`${cfg.url}/rest/v1/rpc/my_muse_usage`, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(8000) });
    if (usageRes.ok) usage = await usageRes.json().catch(() => null);
    return { allowed: Boolean(admin || profile.muse_ai_access || Number(profile.muse_token_balance || 0) > 0), admin, usage, token };
  } catch {
    return denied;
  }
}

async function deductMuseTokens(access, tokens) {
  if (access.admin) return { allowed: true, admin: true };
  const cfg = supabaseConfig();
  if (!access.token || !cfg.url || !cfg.anon || !tokens) return null;
  try {
    const res = await fetch(`${cfg.url}/rest/v1/rpc/deduct_muse_tokens`, {
      method: 'POST',
      headers: { apikey: cfg.anon, Authorization: `Bearer ${access.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_tokens: Math.max(0, Math.floor(Number(tokens) || 0)) }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return await res.json().catch(() => null);
  } catch {
    return null;
  }
}

async function consumeMuseQuota(access) {
  if (access.admin) return { allowed: true, admin: true };
  const cfg = supabaseConfig();
  if (!access.token || !cfg.url || !cfg.anon) return { allowed: false, reason: 'permission' };
  try {
    const res = await fetch(`${cfg.url}/rest/v1/rpc/consume_muse_quota`, {
      method: 'POST',
      headers: { apikey: cfg.anon, Authorization: `Bearer ${access.token}`, 'Content-Type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { allowed: false, reason: 'quota_error' };
    return await res.json().catch(() => ({ allowed: false, reason: 'quota_error' }));
  } catch {
    return { allowed: false, reason: 'quota_error' };
  }
}

export default async function handler(req, res) {
  const catalog = modelCatalog();
  const access = await getMuseAccess(req);
  const visibleCatalog = catalog.filter((m) => access.admin ? true : access.allowed ? m.id !== 'meta:muse-wonder-1.0' : m.provider !== 'meta');
  const list = [...new Set(visibleCatalog.map((m) => m.provider))];
  if (req.method === 'GET') {
    res.status(200).json({ enabled: visibleCatalog.length > 0, providers: list, models: visibleCatalog.map(({ id, label, provider }) => ({ id, label, provider })), museAccess: access.usage || { allowed: access.allowed, admin: access.admin } });
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  if (!list.length) {
    res.status(503).json({ error: 'AI chưa bật. Thầy thử lại giúp em nhé.' });
    return;
  }
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  const now = Date.now();
  if (rate.size > 5000) { for (const [k, v] of rate) { if (!v.some((t) => now - t < 60000)) rate.delete(k); } }
  const hits = (rate.get(ip) || []).filter((t) => now - t < 60000);
  if (hits.length >= 20) {
    res.status(429).json({ error: 'AI đang bận vì gọi quá nhanh. Thầy chờ một chút rồi hỏi lại nhé.' });
    return;
  }
  hits.push(now);
  rate.set(ip, hits);

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const messages = cleanMessages(body.messages);
  if (!messages.length) {
    res.status(400).json({ error: 'Chưa có nội dung hỏi.' });
    return;
  }
  const context = body.context || '';
  let image = null;
  if (body.image && typeof body.image.data === 'string' && body.image.data.length <= 6000000) {
    const mimeType = String(body.image.mimeType || 'image/jpeg').slice(0, 50);
    if (/^image\/(jpeg|png|webp|gif)$/.test(mimeType)) image = { mimeType, data: body.image.data };
  }
  const errors = [];
  const wanted = typeof body.model === 'string' ? body.model : '';
  const wantedMeta = wanted.startsWith('meta:');
  let quota = null;
  let ordered = [...visibleCatalog];
  if (!access.admin && wanted === 'meta:muse-wonder-1.0') {
    res.status(403).json({ error: 'Muse Wonder chỉ dành cho quản trị. Token Muse chỉ dùng Muse Spark 1.3.' });
    return;
  }
  if (!access.allowed) {
    if (wantedMeta) {
      res.status(403).json({ error: 'Muse AI chỉ dành cho tài khoản được quản trị cho phép.' });
      return;
    }
    ordered = ordered.filter((m) => m.provider !== 'meta');
  }
  // Quota Muse chỉ trừ khi thật sự sắp gọi model Muse (xem vòng lặp dưới):
  // chế độ tự động mà Muse lỗi rồi rơi xuống Gemini/AI miễn phí thì không mất lượt.
  if (!ordered.length) {
    res.status(503).json({ error: 'AI chưa bật. Thầy thử lại giúp em nhé.' });
    return;
  }
  if (image) ordered.sort((a, b) => Number(b.vision) - Number(a.vision));
  if (wanted && wanted !== 'auto') {
    const idx = ordered.findIndex((m) => m.id === wanted);
    if (idx > 0) ordered = [ordered[idx], ...ordered.filter((_, i) => i !== idx)];
  }
  for (const entry of ordered) {
    if (entry.provider === 'meta' && !quota) {
      quota = await consumeMuseQuota(access);
      if (!quota.allowed) {
        if (wantedMeta) {
          res.status(403).json({ error: quota.reason === 'limit' ? 'Bạn đã dùng hết giới hạn Muse AI hôm nay.' : 'Muse AI chỉ dành cho tài khoản được quản trị cho phép.' });
          return;
        }
        continue;
      }
    }
    try {
      const result = await callCatalogModel(entry, messages, context, image);
      const text = result?.text || '';
      if (text.trim()) {
        let museUsage = quota || access.usage || null;
        if (entry.provider === 'meta' && result?.usage?.total_tokens) {
          const deducted = await deductMuseTokens(access, result.usage.total_tokens);
          if (deducted) museUsage = { ...(museUsage || {}), ...deducted, tokens_charged: result.usage.total_tokens };
        }
        res.status(200).json({ text: text.trim(), provider: entry.provider, model: entry.id, modelLabel: entry.label, museUsage });
        return;
      }
      errors.push(`${entry.label}: empty`);
    } catch (e) {
      errors.push(`${entry.label}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  res.status(502).json({ error: 'AI chưa trả lời được, thầy thử lại giúp em nhé.' });
}

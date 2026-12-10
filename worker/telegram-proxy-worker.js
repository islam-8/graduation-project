/**
 * Contact-form proxy for the C-UAS project site (Cloudflare Workers, free tier).
 *
 * The browser posts the form here; the Worker forwards it to Telegram.
 * Secrets are stored in the Worker and never reach the repository or the client:
 *
 *   wrangler secret put BOT_TOKEN
 *   wrangler secret put CHAT_ID
 *
 * Setup steps: see worker/README.md
 */
const LIMITS = { name: 100, org: 150, email: 150, subject: 100, message: 2000 };
const REQUIRED = ['name', 'email', 'subject', 'message'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}

function reply(status, payload, headers) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

/** Returns { data } for a valid submission or { error } otherwise. */
export function validate(body) {
  if (!body || typeof body !== 'object') return { error: 'invalid body' };
  const data = {};
  for (const [field, limit] of Object.entries(LIMITS)) {
    const value = body[field] ?? '';
    if (typeof value !== 'string') return { error: `invalid ${field}` };
    if (value.length > limit) return { error: `${field} too long` };
    data[field] = value.trim();
  }
  const missing = REQUIRED.find((field) => !data[field]);
  if (missing) return { error: `missing ${missing}` };
  if (!EMAIL_RE.test(data.email)) return { error: 'invalid email' };
  return { data };
}

export function formatMessage(d) {
  return [
    '📩 New website enquiry',
    '',
    `Name: ${d.name}`,
    `Institution: ${d.org || 'N/A'}`,
    `Email: ${d.email}`,
    `Subject: ${d.subject}`,
    '',
    d.message,
  ].join('\n');
}

export default {
  async fetch(request, env) {
    const allowed = (env.ALLOWED_ORIGIN || 'https://islam-8.github.io').split(',').map((o) => o.trim());
    const origin = request.headers.get('Origin') || '';
    if (!allowed.includes(origin)) return reply(403, { error: 'origin not allowed' }, {});
    const cors = corsHeaders(origin);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return reply(405, { error: 'method not allowed' }, cors);
    if (!env.BOT_TOKEN || !env.CHAT_ID) return reply(500, { error: 'proxy is not configured' }, cors);

    const body = await request.json().catch(() => null);
    const { data, error } = validate(body);
    if (error) return reply(400, { error }, cors);

    const upstream = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Plain text on purpose: no parse_mode, so user input cannot inject markup.
      body: JSON.stringify({ chat_id: env.CHAT_ID, text: formatMessage(data) }),
    });
    return upstream.ok ? reply(200, { ok: true }, cors) : reply(502, { error: 'delivery failed' }, cors);
  },
};

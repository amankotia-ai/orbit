// The weekly review. A signed-in person who turned it on in Training settings
// gets at most three small proposals for their usual session, read from their
// last 28 days. Every read of their data runs as them, under row level security.
// The model sees no email, name or user id. Proposals pass the checks in
// _shared/review.js before they are returned or stored, and the app checks
// them again before it offers one.
import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  buildRequest, buildSummary, cleanTz, corsHeaders, DEFAULT_MODEL, inWindow,
  parseReply, reviewDecision, summaryText, TIMEOUT_MS, validate,
} from '../_shared/review.js';

const MIN_WORKOUTS = 3;
const DAY = 864e5;

const env = (name: string) => Deno.env.get(name) ?? '';
// New API keys first, the legacy ones if a project has only those.
function key(list: string, legacy: string): string {
  try {
    const keys = JSON.parse(env(list) || '{}');
    if (typeof keys.default === 'string' && keys.default) return keys.default;
  } catch (_) { /* fall through */ }
  return env(legacy);
}

Deno.serve(async (req: Request) => {
  const cors = corsHeaders(req.headers.get('Origin')) as Record<string, string> | null;
  const reply = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { ...(cors ?? {}), 'Content-Type': 'application/json' } });

  if (cors === null) return reply(403, { error: 'origin_not_allowed' });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'method_not_allowed' });

  const url = env('SUPABASE_URL');
  const publishable = key('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY');
  const secret = key('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');
  const apiKey = env('OPENROUTER_API_KEY');
  const model = env('OPENROUTER_MODEL') || DEFAULT_MODEL;
  if (!url || !publishable || !secret || !apiKey) return reply(500, { error: 'not_configured' });

  // verify_jwt has already checked the token; this finds whose it is.
  const auth = req.headers.get('Authorization') ?? '';
  const token = auth.replace(/^Bearer\s+/i, '');
  if (!token) return reply(401, { error: 'sign_in_required' });
  const opts = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
  const asUser = createClient(url, publishable, { ...opts, global: { headers: { Authorization: auth } } });
  const { data: who, error: whoError } = await asUser.auth.getUser(token);
  const user = who?.user;
  if (whoError || !user) return reply(401, { error: 'sign_in_required' });

  let body: { tz?: unknown } = {};
  try { body = await req.json(); } catch (_) { /* an empty body is fine */ }
  const tz = cleanTz(body?.tz);
  const now = Date.now();

  // The audit trail and the limit. Only the service role writes reviews.
  const admin = createClient(url, secret, opts);
  const past = await admin.from('reviews').select('created_at,proposals,error')
    .eq('user_id', user.id).gte('created_at', new Date(now - 7 * DAY).toISOString())
    .order('created_at', { ascending: false }).limit(50);
  if (past.error) { console.error('weekly-review: reviews read failed'); return reply(500, { error: 'storage_failed' }); }
  const decision = reviewDecision(past.data, now);
  if (decision.action === 'reuse') {
    return reply(200, { proposals: decision.row.proposals ?? [], at: decision.row.t, cached: true });
  }
  if (decision.action === 'wait') return reply(429, { error: 'try_later' });

  // Their rows only: the policy on public.docs and the filter both say so.
  const docs: { kind: string; j: unknown }[] = [];
  for (let i = 0; i < 20000; i += 1000) {
    const page = await asUser.from('docs').select('kind,j').eq('user_id', user.id).order('id').range(i, i + 999);
    if (page.error) { console.error('weekly-review: docs read failed'); return reply(500, { error: 'storage_failed' }); }
    docs.push(...(page.data ?? []));
    if ((page.data ?? []).length < 1000) break;
  }
  const prefs = (docs.find((d) => d.kind === 'prefs')?.j ?? {}) as { review?: { on?: unknown } };
  if (prefs?.review?.on !== true) return reply(403, { error: 'review_off' });
  const workouts = docs.filter((d) => d.kind === 'w').map((d) => d.j);
  const recent = inWindow(workouts, now);
  if (recent.length < MIN_WORKOUTS) return reply(200, { proposals: [], at: now, cached: false, reason: 'not_enough_data' });

  const summary = summaryText(buildSummary({ workouts, prefs, now, tz }));
  if (!summary) return reply(200, { proposals: [], at: now, cached: false, reason: 'summary_too_large' });

  const record = (row: Record<string, unknown>) =>
    admin.from('reviews').insert({ user_id: user.id, model, ...row }).select('created_at').single();

  const { url: endpoint, init } = buildRequest({ apiKey, model, summary });
  let data: unknown = null;
  let failed = '';
  try {
    const res = await fetch(endpoint, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
    try { data = await res.json(); } catch (_) { failed = 'reply_not_json'; }
    if (!failed && !res.ok) failed = 'provider_' + res.status;
  } catch (e) {
    failed = (e as Error)?.name === 'TimeoutError' ? 'timeout' : 'network';
  }
  const parsed = failed ? null : parseReply(data);
  const usage = parsed?.usage ?? { input: 0, output: 0 };
  if (failed || !parsed?.ok) {
    const error = failed || parsed?.error || 'unknown';
    await record({ input_tokens: usage.input, output_tokens: usage.output, proposals: [], rejected: [], error });
    console.error('weekly-review: model call failed', error);
    return reply(502, { error: 'review_failed' });
  }

  const { proposals, rejected } = validate(parsed.proposals, { prefs, workouts: recent });
  const saved = await record({ input_tokens: usage.input, output_tokens: usage.output, proposals, rejected, error: null });
  if (saved.error) console.error('weekly-review: reviews write failed');
  const at = saved.data?.created_at ? Date.parse(saved.data.created_at) : now;
  return reply(200, { proposals, at, cached: false });
});

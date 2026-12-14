/* Run with node --test. The weekly review's checks, summary, request and reply,
   from the module the Edge Function imports. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as R from '../supabase/functions/_shared/review.js';

const DAY = 864e5, NOW = Date.UTC(2026, 11, 15, 12);
const WHY = 'Your last four workouts each ended by 30 minutes.';
const set = (w, r, extra={}) => ({d:true, t:'n', w, r, ...extra});
const workout = (daysAgo, ex, gear='gym', minutes=45, extra={}) => ({
  id:'w' + daysAgo, name:'Pull day', rid:'pull', plan:{gear, minutes, estimate:40},
  start:NOW - daysAgo*DAY - 50*6e4, end:NOW - daysAgo*DAY, ex, ...extra
});
const pull = d => workout(d, [{k:'pullup', rest:150, sets:[{d:true, t:'w', w:0, r:5}, set(0, 8), set(0, 7)]},
  {k:'row', rest:120, sets:[set(60, 8), set(60, 8)]}]);
const state = (prefs={}, workouts=[pull(3), pull(6), pull(9)]) => ({prefs, workouts});
const ok = (raw, st=state()) => R.validate([{why:WHY, ...raw}], st);
const accepted = (raw, st) => { const v = ok(raw, st); assert.deepEqual(v.rejected, []); return v.proposals[0]; };
const reason = (raw, st) => { const v = ok(raw, st); assert.equal(v.proposals.length, 0); return v.rejected[0].reason; };

test('The catalog matches the app’s', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const line = start => { const a = html.indexOf(start); return html.slice(a, html.indexOf('\n', a)); };
  const c = html.indexOf('Object.assign(EX,{'), d = html.indexOf('});', c);
  const alts = html.indexOf('const ALTS={'), altsEnd = html.indexOf('};', alts);
  const ctx = {};
  runInNewContext([line('const EX={').replace('const EX', 'EX'), line('const ROUTINES=').replace('const ROUTINES', 'ROUTINES'),
    html.slice(c, d + 3), line('const EQUIP=').replace('const EQUIP', 'EQUIP'),
    html.slice(alts, altsEnd + 2).replace('const ALTS', 'ALTS'), line('const PARTS=').replace('const PARTS', 'PARTS')].join(';\n'), ctx);
  const plain = v => JSON.parse(JSON.stringify(v));
  assert.deepEqual(plain(Object.fromEntries(Object.entries(ctx.EX).map(([k, e]) => [k, e.slice(0, 3)]))), plain(R.EX));
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.ROUTINES.map(r => ({id:r.id, title:r.title, ex:r.ex})))), R.ROUTINES);
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.ALTS)), R.ALTS);
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.EQUIP)), R.EQUIP);
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.BUDGETS)), R.BUDGETS);
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.PARTS)), R.PARTS);
});

test('The summary covers 28 days and carries no identifying fields', () => {
  const email = 'sam@example.com', uid = '6f1c2a3e-1111-4222-8333-944455556666';
  const old = pull(29), noted = workout(2, [{k:'squat', sets:[set(80, 5, {pain:5, part:'knee', goal:5})]}], 'db', 0,
    {note:{effort:'hard', ache:{part:'knee', side:'left', level:4}}, email, user_id:uid});
  const prefs = {units:'kg', defaults:{gear:'db', minutes:30}, email, user:{id:uid},
    memory:{goal:'Squat 100 kg by June', ache:{part:'knee', side:'left'}, days:[2, 6], time:'am', at:1},
    routines:{'pull-gym':[{k:'pullup', n:4}, {k:'dbrow', n:3}]}, checks:[{part:'knee', side:'left'}], readiness:[],
    learn:{changes:[{id:'a', key:'gear:db', field:'gear', after:'db', at:1}, {id:'b', key:'minutes:60', field:'minutes', at:2, no:2},
      {id:'c', key:'check:knee:left', field:'check', at:3, pin:4}, {id:'d', key:'minutes:20', field:'minutes', at:5, undone:6}], declined:{'minutes:60':2}}};
  const s = R.buildSummary({workouts:[old, pull(9), noted], prefs, now:NOW, tz:'America/New_York'});  // 11:10 UTC is 06:10 there
  assert.equal(s.workouts.length, 2);
  assert.deepEqual(s.workouts.map(w => w.date), ['2026-12-06', '2026-12-13']);
  const w = s.workouts[1];
  assert.equal(w.day, 'Sun');
  assert.equal(w.time, 'morning');
  assert.equal(w.gear, 'db');
  assert.equal(w.limit, 'none');
  assert.equal(w.minutes, 50);
  assert.deepEqual(w.ex, [{k:'squat', sets:['80x5'], pain:['knee 5']}]);
  assert.deepEqual(w.note, {effort:'hard', ache:'knee 4'});
  assert.deepEqual(s.workouts[0].ex[0].sets, ['bw x8', 'bw x7']);  // warm-ups left out
  assert.deepEqual(s.memory, {goal:'Squat 100 kg by June', ache:'knee left', days:['Tue', 'Sat'], time:'morning'});
  assert.deepEqual(s.usual, {gear:'db', minutes:30});
  assert.deepEqual(s.routines['pull-gym'], {exercises:['pullup', 'dbrow'], saved:true});
  assert.deepEqual(s.routines['legs-db'].exercises, R.ALTS.db.legs);
  assert.deepEqual(s.checks_after_sets, ['knee left']);
  assert.deepEqual(s.changes.map(c => c.state), ['approved', 'declined', 'pinned', 'undone']);
  const text = R.summaryText(s);
  for (const secret of [email, uid, 'Pull day', '"id"', 'user_id']) assert.equal(text.includes(secret), false, secret);
});

test('The summary is capped, dropping the oldest workouts first', () => {
  const many = Array.from({length:27}, (_, i) => workout(i + 1, Array.from({length:6}, () => ({k:'bench', sets:Array.from({length:10}, () => set(100, 10))}))));
  const s = R.buildSummary({workouts:many, prefs:{}, now:NOW, tz:'UTC'});
  const full = JSON.stringify(s).length;
  const text = R.summaryText(s, 6000);
  assert(full > 6000);
  assert(text.length <= 6000);
  const out = JSON.parse(text);
  assert(out.dropped > 0);
  assert.equal(out.workouts.at(-1).date, s.workouts.at(-1).date);
  assert(R.summaryText(s).length <= R.SUMMARY_CAP);
  assert.equal(R.summaryText(s, 50), null);
  assert.equal(R.cleanTz('Not/AZone'), 'UTC');
});

test('Every op is accepted when valid', () => {
  assert.deepEqual(accepted({op:'set_minutes', value:30}), {op:'set_minutes', value:30, why:WHY});
  assert.deepEqual(accepted({op:'set_minutes', value:0}), {op:'set_minutes', value:0, why:WHY});
  assert.deepEqual(accepted({op:'set_gear', value:'db'}), {op:'set_gear', value:'db', why:WHY});
  assert.deepEqual(accepted({op:'swap', routine:'pull', gear:'gym', from:'row', to:'dbrow'}),
    {op:'swap', routine:'pull', gear:'gym', from:'row', to:'dbrow', why:WHY});
  assert.deepEqual(accepted({op:'add_check', part:'knee', side:'left'}), {op:'add_check', part:'knee', side:'left', why:WHY});
  assert.deepEqual(accepted({op:'add_ready', part:'lowerback', side:'left'}), {op:'add_ready', part:'lowerback', side:null, why:WHY});
  assert.deepEqual(accepted({op:'add_ready', part:'hip', side:'none'}).side, null);
});

test('Each kind of invalid input is rejected with its reason', () => {
  assert.equal(reason({op:'set_minutes', value:25}), 'bad_minutes');
  assert.equal(reason({op:'set_minutes', value:'30'}), 'bad_minutes');
  assert.equal(reason({op:'set_minutes', value:45}), 'already_usual');
  assert.equal(reason({op:'set_gear', value:'kettlebell'}), 'bad_gear');
  assert.equal(reason({op:'set_gear', value:'gym'}), 'already_usual');
  assert.equal(reason({op:'swap', routine:'chest', gear:'gym', from:'row', to:'dbrow'}), 'bad_routine');
  assert.equal(reason({op:'swap', routine:'pull', gear:'bands', from:'row', to:'dbrow'}), 'bad_gear');
  assert.equal(reason({op:'swap', routine:'pull', gear:'gym', from:'row', to:'zercher'}), 'unknown_exercise');
  assert.equal(reason({op:'swap', routine:'pull', gear:'gym', from:'row', to:'row'}), 'same_exercise');
  assert.equal(reason({op:'swap', routine:'pull', gear:'floor', from:'prone', to:'row'}), 'exercise_needs_other_gear');
  assert.equal(reason({op:'swap', routine:'pull', gear:'gym', from:'bench', to:'dbrow'}), 'from_not_in_routine');
  assert.equal(reason({op:'swap', routine:'pull', gear:'gym', from:'row', to:'curl'}), 'to_already_in_routine');
  assert.equal(reason({op:'add_check', part:'neck', side:'left'}), 'bad_part');
  assert.equal(reason({op:'add_check', part:'knee', side:'up'}), 'bad_side');
  assert.equal(reason({op:'add_check', part:'knee', side:'left'}, state({checks:[{part:'knee', side:null}]})), 'already_on');
  assert.equal(reason({op:'add_ready', part:'knee', side:'left'}, state({readiness:[{part:'knee'}]})), 'already_on');
  assert.equal(reason({op:'rewrite_app', code:'x'}), 'unknown_op');
  assert.equal(reason({op:'set_gear', value:'db', note:'extra'}), 'extra_fields');
  assert.equal(R.validate([null, 'text', [1]], state()).rejected.map(r => r.reason).join(), 'not_object,not_object,not_object');
  const many = R.validate([{op:'set_gear', value:'db', why:WHY}, {op:'set_gear', value:'floor', why:WHY},
    {op:'set_minutes', value:30, why:WHY}, {op:'add_check', part:'knee', why:WHY}, {op:'add_ready', part:'hip', why:WHY}], state());
  assert.deepEqual(many.proposals.map(p => p.op), ['set_gear', 'set_minutes', 'add_check']);
  assert.deepEqual(many.rejected.map(r => r.reason), ['same_setting_twice', 'over_limit']);
  assert.deepEqual(R.validate('nope', state()), {proposals:[], rejected:[]});
});

test('Nothing adds load after a reading of 4 or more', () => {
  const hurt = workout(1, [{k:'squat', sets:[set(80, 5, {pain:4, part:'knee'})]}]);
  const st = state({defaults:{gear:'db', minutes:30}}, [pull(5), hurt]);
  assert.equal(reason({op:'set_minutes', value:45}, st), 'more_load_after_pain');
  assert.equal(reason({op:'set_minutes', value:0}, st), 'more_load_after_pain');
  assert.equal(accepted({op:'set_minutes', value:20}, st).value, 20);
  assert.equal(reason({op:'set_gear', value:'gym'}, st), 'more_load_after_pain');
  assert.equal(accepted({op:'set_gear', value:'floor'}, st).value, 'floor');
  assert.equal(reason({op:'swap', routine:'legs', gear:'db', from:'dbrdl', to:'air'}, st), 'loads_painful_part');
  assert.equal(accepted({op:'swap', routine:'legs', gear:'db', from:'dbsquat', to:'heel'}, st).to, 'heel');
  assert.equal(accepted({op:'add_ready', part:'knee'}, st).part, 'knee');
  // A note's ache counts as a reading too; a 3 does not.
  const noted = workout(1, [], 'gym', 45, {note:{ache:{part:'shoulder', level:6}}});
  assert.deepEqual([...R.painParts([noted])], ['shoulder']);
  assert.deepEqual([...R.painParts([workout(1, [{k:'squat', sets:[set(80, 5, {pain:3, part:'knee'})]}])])], []);
});

test('Declined, undone and pinned changes are never proposed again', () => {
  const learn = changes => state({learn:{changes, declined:{}}});
  assert.equal(reason({op:'set_minutes', value:30}, state({learn:{declined:{'minutes:30':1}}})), 'declined_before');
  assert.equal(reason({op:'set_minutes', value:30}, learn([{key:'minutes:30', field:'minutes', no:1}])), 'declined_before');
  assert.equal(reason({op:'set_gear', value:'db'}, learn([{key:'gear:db', field:'gear', undone:1}])), 'undone_before');
  assert.equal(reason({op:'set_minutes', value:20}, learn([{key:'minutes:30', field:'minutes', after:30, pin:1}])), 'pinned');
  assert.equal(reason({op:'swap', routine:'pull', gear:'gym', from:'row', to:'dbrow'},
    learn([{key:'swap:pull-gym:curl>dbcurl', field:'swap', rk:'pull-gym', pin:1}])), 'pinned');
  assert.equal(reason({op:'add_check', part:'knee', side:'right'},
    learn([{key:'check:knee:left', field:'check', after:{part:'knee', side:'left'}, no:1}])), 'declined_before');
  // A declined 30 says nothing about 20.
  assert.equal(accepted({op:'set_minutes', value:20}, learn([{key:'minutes:30', field:'minutes', no:1}])).value, 20);
});

test('The reason is one plain sentence of at most 140 characters', () => {
  assert.deepEqual(R.cleanWhy("you've logged 62.5 kg on three Mondays"), {ok:true, why:'You’ve logged 62.5 kg on three Mondays.'});
  assert.equal(R.cleanWhy('Three sessions\u0000 ended\u200b early \u2014 all at 30 minutes.').why, 'Three sessions ended early, all at 30 minutes.');
  assert.equal(R.cleanWhy('x'.repeat(141)).reason, 'why_long');
  assert.equal(R.cleanWhy('Too short').reason, 'why_short');
  assert.equal(R.cleanWhy('<b>Your sessions</b> ran short.').reason, 'why_markup');
  assert.equal(R.cleanWhy('Your sessions ran short, see https://x.example.').reason, 'why_markup');
  assert.equal(R.cleanWhy('Read more at genome.app about this.').reason, 'why_markup');
  assert.equal(R.cleanWhy('**Your** sessions ran short.').reason, 'why_markup');
  assert.equal(R.cleanWhy('Great job, your sessions ran short!').reason, 'why_tone');
  assert.equal(R.cleanWhy('The AI saw your sessions ran short.').reason, 'why_names_system');
  assert.equal(R.cleanWhy('Your sessions ran short. Try less.').reason, 'why_sentences');
  assert.equal(R.cleanWhy(42).reason, 'why_type');
  assert.equal(reason({op:'set_gear', value:'db', why:'Click [here](http://x.co).'}), 'why_markup');
});

test('One successful review per six days, and three failures wait a day', () => {
  const at = d => new Date(NOW - d*DAY).toISOString();
  assert.equal(R.reviewDecision([], NOW).action, 'run');
  const hit = R.reviewDecision([{created_at:at(2), proposals:[{op:'set_gear'}], error:null}, {created_at:at(1), proposals:[], error:'timeout'}], NOW);
  assert.equal(hit.action, 'reuse');
  assert.deepEqual(hit.row.proposals, [{op:'set_gear'}]);
  assert.equal(hit.row.t, NOW - 2*DAY);
  assert.equal(R.reviewDecision([{created_at:at(6.01), proposals:[], error:null}], NOW).action, 'run');
  assert.equal(R.reviewDecision([1, 2, 3].map(h => ({created_at:at(h/24), error:'provider_502'})), NOW).action, 'wait');
  assert.equal(R.reviewDecision([1, 2].map(h => ({created_at:at(h/24), error:'provider_502'})), NOW).action, 'run');
  assert.equal(R.reviewDecision([1, 2, 3].map(h => ({created_at:at(1 + h/24), error:'timeout'})), NOW).action, 'run');
  assert.equal(R.reviewDecision(null, NOW).action, 'run');
});

test('The OpenRouter request names the model and schema, and keeps the key out of the body', () => {
  const key = 'sk-or-v1-test-not-a-real-key';
  const {url, init} = R.buildRequest({apiKey:key, model:'', summary:'{"workouts":[]}'});
  assert.equal(url, 'https://openrouter.ai/api/v1/chat/completions');
  assert.equal(init.method, 'POST');
  assert.equal(init.headers.Authorization, 'Bearer ' + key);
  assert.equal(init.headers['HTTP-Referer'], 'https://amankotia-ai.github.io/orbit/');
  assert.equal(init.headers['X-OpenRouter-Title'], 'Genome');
  assert.equal(init.headers['X-Title'], 'Genome');
  assert.equal(init.headers['Content-Type'], 'application/json');
  assert.equal(init.body.includes(key), false);
  const body = JSON.parse(init.body);
  assert.equal(body.model, 'anthropic/claude-sonnet-5.5');
  assert.equal(R.buildRequest({apiKey:key, model:'anthropic/claude-haiku-5.5', summary:'{}'}).init.body.includes('claude-haiku-5.5'), true);
  assert.equal(body.max_completion_tokens, R.MAX_OUTPUT_TOKENS);
  assert.equal(body.temperature, undefined);
  assert.deepEqual(body.provider, {require_parameters:true});
  assert.equal(body.response_format.type, 'json_schema');
  assert.equal(body.response_format.json_schema.strict, true);
  const schema = body.response_format.json_schema.schema;
  assert.deepEqual(schema.required, ['proposals']);
  assert.deepEqual(schema.properties.proposals.items.anyOf.map(o => o.properties.op.const), ['set_minutes', 'set_gear', 'swap', 'add_check', 'add_ready']);
  for (const o of schema.properties.proposals.items.anyOf) {
    assert.equal(o.additionalProperties, false);
    assert.deepEqual([...o.required].sort(), Object.keys(o.properties).sort());
  }
  assert.equal(JSON.stringify(schema).match(/maxItems|maxLength|minimum|maximum/), null);
  assert.equal(body.messages[0].role, 'system');
  assert.match(body.messages[0].content, /progress toward the person’s stated goal, inside the safety rules/);
  assert.match(body.messages[0].content, /pain reading of 4 or more/);
  assert.match(body.messages[0].content, /declined, undone or pinned/);
  assert.match(body.messages[0].content, /empty list/);
  assert.match(body.messages[1].content, /"k":"dbrow","name":"Dumbbell row","gear":\["gym","db"\]/);
  assert.match(body.messages[1].content, /"k":"pushup","name":"Push-up","gear":\["gym","db","floor"\]/);
  assert.equal((body.messages[1].content.match(/"k":/g) || []).length, Object.keys(R.EX).length);
  assert.equal(R.SYSTEM_PROMPT.includes('\u2014'), false);
});

test('A good reply parses and a malformed one is an error', () => {
  const reply = (content, extra={}) => ({choices:[{finish_reason:'stop', message:{role:'assistant', content}, ...extra}],
    usage:{prompt_tokens:3100, completion_tokens:240, total_tokens:3340}});
  const good = R.parseReply(reply(JSON.stringify({proposals:[{op:'set_gear', value:'db', why:WHY}]})));
  assert.equal(good.ok, true);
  assert.deepEqual(good.usage, {input:3100, output:240});
  assert.equal(R.validate(good.proposals, state()).proposals[0].value, 'db');
  assert.equal(R.parseReply(reply('{"proposals":[]}')).proposals.length, 0);
  assert.equal(R.parseReply(reply('not json')).error, 'reply_not_json');
  assert.equal(R.parseReply(reply('{"changes":[]}')).error, 'reply_shape');
  assert.equal(R.parseReply(reply('')).error, 'reply_empty');
  assert.equal(R.parseReply(reply('{"proposals":', {finish_reason:'length'})).error, 'reply_cut_off');
  assert.equal(R.parseReply({error:{code:402, message:'Insufficient credits'}}).error, 'provider_402');
  assert.equal(R.parseReply(reply(null, {error:{code:502, message:'down'}})).error, 'provider_502');
  assert.equal(R.parseReply({choices:[]}).error, 'reply_empty');
  assert.equal(R.parseReply(null).error, 'reply_not_json');
});

test('Only the app’s origins get CORS headers', () => {
  assert.equal(R.corsHeaders('https://amankotia-ai.github.io')['Access-Control-Allow-Origin'], 'https://amankotia-ai.github.io');
  assert.equal(R.corsHeaders('http://127.0.0.1:8765')['Access-Control-Allow-Origin'], 'http://127.0.0.1:8765');
  assert.match(R.corsHeaders('http://localhost:8765')['Access-Control-Allow-Headers'], /authorization.*apikey/);
  assert.equal(R.corsHeaders('https://evil.example'), null);
  assert.deepEqual(R.corsHeaders(null), {});
});

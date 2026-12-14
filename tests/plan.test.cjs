/* Run with node --test. Exercise the same inline planner that ships offline. */
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');

const html = readFileSync(join(__dirname, '..', 'index.html'), 'utf8');
function section(start, end) {
  const a = html.indexOf(start), b = html.indexOf(end, a);
  assert(a >= 0 && b > a, 'Missing inline section ' + start);
  return html.slice(a, b);
}
const source = [
  section('const $=(s,r=document)', '/* ---------- storage'),
  section('/* The session plan.', 'function showPose('),
  section('function pendingSet(', '/* a ruler you drag'),
  section('function timeFit(', 'function timePanel('),
  section('const setResult=s=>', 'function recapToday('),
  section('function highlights(', 'function bestSets('),
  section('function monthSummary(', 'function vProgress('),
  section('const topSet=e=>', 'function exDelta('),
  section('function workoutMonths(', 'function workoutRow('),
  section('/* What Genome knows.', 'function firstRunView('),
  section('/* Rules on the device.', 'function vToday('),
  section('/* Sync with an account.', '/* ---------- account'),
  section('/* The weekly review.', '/* ---------- views'),
  '({S, EX, poseSheets, poseArt, ROUTINES, EQUIP, BUDGETS, hist, planFor, planOptions, buildSession, available, timeFit, pendingSet, curSet, setDef, logCurrent, lastLogged, undoLogged, readAmount, sessionComparison, completedToday, recapData, highlights, monthSummary, workoutMonths, loggedGroups, workoutDetails, prs, usual, adaptation, adopt, declineAdaptation, revert, chooseUsual, chooseRoutine, learned, adaptationText, learnState, changeLog, changeState, changeActions, changeOp, LEARN, usualRows, learnCard, firstRunDue, cleanMemory, frDraft, saveFirstRun, skipFirstRun, dayList, acheText, whenText, trainedPattern, knownItems, setKnown, clearKnown, canNote, noteWorkout, PARTS, loads, fireRules, holdFor, HARD_RULES, aimFor, keptEx, checkDue, readPain, answerReady, readyDue, readyAnswers, readyHolds, readyLine, checks, readies, real, docRow, rowDoc, docsTable, mergeDocs, holdsData, accountMove, otpError, reviewOffer, reviewOffers, reviewPrune, reviewSave, reviewDue, reviewWhy, reviewToggle, reviewRow})'
].join('\n');
const app = () => runInNewContext(source);
const plain = value => JSON.parse(JSON.stringify(value));

const logged = (id, k, w, r, gear='gym') => ({
  id, rid:'pull', plan:{gear}, start:0, end:600000,
  ex:[{k, sets:[{d:true, t:'w', r:10, w:100}, {d:true, t:'n', r, w}]}]
});

test('Recaps compare like workouts and exclude warm-ups', () => {
  const {sessionComparison, monthSummary} = app();
  const first = logged('a','row',50,10), next = logged('b','row',55,10);
  assert.equal(sessionComparison(next,[first]),'10% more volume than last time');
  assert.equal(sessionComparison(next,[logged('a','row',50,10,'db')]),'');
  assert.equal(sessionComparison(next,[logged('a','pullup',0,8)]),'');
  assert.equal(sessionComparison(logged('b','pullup',0,10),[logged('a','pullup',0,8)]),'2 more reps than last time');
  assert.equal(monthSummary([first,next]),'2 workouts · 20 min · 2 working sets');
});

test('Today uses the latest real finish on the local day and gives a running session priority', () => {
  const {S, hist, completedToday, recapData} = app();
  const midnight = +new Date(2026,11,14), tomorrow = +new Date(2026,11,15);
  assert(hist().length > 0);
  assert.equal(completedToday(midnight), null);
  const late = {...logged('late','pullup',0,8),start:midnight-60000,end:midnight};
  const second = {...logged('second','row',55,8),start:midnight+60000,end:tomorrow-1};
  S.workouts = [second,late];
  assert.equal(completedToday(midnight), second);
  assert.equal(recapData(second,[late,second]).title,'2 workouts today');
  assert.equal(completedToday(tomorrow), null);
  S.active = {id:'training'};
  assert.equal(completedToday(midnight), null);
  S.active = null;
  S.workouts.shift();
  assert.equal(completedToday(midnight), late);
  S.workouts = [];
  assert.equal(completedToday(midnight), null);
});

test('The recap shows bodyweight reps, excludes warm-ups and counts only logged sets', () => {
  const {S, recapData} = app();
  const w = logged('first','pullup',0,10);
  w.ex.push({k:'row',sets:[{d:false,t:'n',w:80,r:15}]});
  S.workouts = [w];
  const recap = recapData(w);
  assert.equal(recap.title,'First workout saved');
  assert.equal(recap.volume,0);
  assert.equal(recap.reps,10);
  assert.equal(recap.count,1);
  assert.equal(recap.rows.length,1);
  assert.equal(recap.rows[0].record,false);
  assert.equal(recap.muscles.back,1);
  w.ex[0].sets.pop();
  const warm = recapData(w);
  assert(warm.warm);
  assert.equal(warm.reps,10);
  assert.equal(warm.rows[0].best,null);
  assert.equal(warm.muscles.back,0);
  assert.equal(warm.volume,0);
});

test('Record takeaways compare against the previous best, even when the last session was lighter', () => {
  const {S, recapData} = app();
  const prior = logged('prior','row',50,8), last = logged('last','row',45,8);
  const w = logged('today','row',55,8);
  w.ex.unshift(logged('other','curl',12,10).ex[0]);
  S.workouts = [prior,last,w];
  const recap = recapData(w);
  assert.equal(recap.title,'New personal record');
  assert.match(recap.note,/50 to 55 kg/);
  assert.equal(recap.rows[0].k,'row');
  assert.equal(recap.volume,560);
  S.prefs.units='lb';
  assert.match(recapData(w).note,/lb/);
  const bw = logged('new','pullup',0,10);
  assert.match(recapData(bw,[logged('old','pullup',0,8),bw]).note,/by 2 reps/);
});

test('Repeating a lift in one workout produces one top set and at most one record', () => {
  const {recapData} = app();
  const w = logged('today','row',50,8);
  w.ex.push(logged('extra','row',55,8).ex[0]);
  const first = recapData(w,[w]);
  assert.equal(first.title,'First workout saved');
  assert.equal(first.rows.length,1);
  assert.equal(first.rows[0].best.w,55);
  assert.equal(first.count,2);
  const next = recapData(w,[logged('past','row',45,8),w]);
  assert.equal(next.title,'New personal record');
  assert.match(next.note,/45 to 55 kg/);
});

test('History keeps separate months and years, newest first, without reversing the source', () => {
  const {workoutMonths} = app();
  const list = [new Date(2025,11,13), new Date(2026,0,1), new Date(2026,11,13,9), new Date(2026,11,13,18)]
    .map((start,id)=>({id,start:+start}));
  assert.deepEqual(plain(workoutMonths(list).map(month=>month.map(w=>w.id))), [[3,2],[1],[0]]);
  assert.deepEqual(list.map(w=>w.id), [0,1,2,3]);
});

test('History groups consecutive sets, preserves load changes and separates warm-ups', () => {
  const {loggedGroups,workoutDetails} = app();
  const w = logged('real','pullup',0,9);
  const lift = w.ex[0];
  lift.sets[0].w = 0;
  lift.sets.push({d:true,t:'n',w:0,r:7},{d:true,t:'n',w:7.5,r:5},
    {d:false,t:'n',w:0,r:12},{d:true,t:'n',w:0,r:4});
  assert.deepEqual(plain(loggedGroups(lift)), [
    {warm:true, weight:0, reps:[10]}, {warm:false, weight:0, reps:[9,7]},
    {warm:false, weight:7.5, reps:[5]}, {warm:false, weight:0, reps:[4]}
  ]);
  const details = workoutDetails(w,[]);
  assert.match(details, /Warm-up/);
  assert.match(details, /9, 7 reps/);
  assert.match(details, /\+7\.5 kg × 5 reps/);
  assert.doesNotMatch(details, /12 reps|sbars|data-ch=/);
});

test('A baseline is a top set and only a subsequent improvement earns a record', () => {
  const {highlights, prs} = app();
  const first = logged('a','row',50,10), next = logged('b','row',55,10);
  const records = prs([first,next]).out;
  assert.equal(highlights([first],records).records,false);
  assert.equal(highlights([first],records).sets[0].w,50);
  assert.equal(highlights([next],records).records,true);
  assert.equal(highlights([first,next],records).sets[0].w,55);
  assert.equal(highlights([],records).sets.length,0);
});

test('Every exercise has a distinct illustration available offline', () => {
  const {EX, poseSheets, poseArt} = app();
  const worker = readFileSync(join(__dirname, '..', 'sw.js'), 'utf8');
  const keys = Object.values(poseSheets).flat();
  assert.deepEqual(keys.sort(), Object.keys(EX).sort());
  for (const [sheet, exercises] of Object.entries(poseSheets)) {
    const path = 'exercises/' + sheet + '.webp';
    assert(worker.includes("'" + path + "'"), 'Not cached offline ' + path);
    const bytes = readFileSync(join(__dirname, '..', path));
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    assert(exercises.length <= 9);
    exercises.forEach((key, i) => {
      const markup = poseArt(key, 'pull');
      assert(markup.includes(path));
      // Allow the small offsets used to fit wide equipment within the tile.
      const [, x, y] = markup.match(/background-position:([\d.]+)% ([\d.]+)%/);
      assert.equal(Math.round(+x / 50), i % 3);
      assert.equal(Math.round(+y / 50), Math.floor(i / 3));
    });
  }
});

test('Every routine fits its equipment and time budget, and starts as shown', () => {
  const a = app();
  assert(a.hist().length > 0); // sample analytics are visible
  for (const {id} of a.ROUTINES) {
    for (const gear of Object.keys(a.EQUIP)) {
      for (const minutes of a.BUDGETS) {
        const p = a.planFor({id, gear, minutes, edits:{}});
        const session = a.buildSession(p);
        assert(p.count > 0 && p.est > 0 && (!minutes || p.est <= minutes));
        assert(session.length >= 2);
        assert.equal(session.flatMap(e => e.sets).length, p.count);
        assert.equal(new Set(session.map(e => e.k)).size, session.length);
        session.forEach((e,i) => {
          assert(a.available(e.k, gear));
          assert.equal(e.k, p.rows[i].k);
          assert.equal(e.rest, p.raw[i].rest);
          assert.equal(e.sets.length, p.rows[i].n);
          assert(e.sets.every(s => !s.d && s.w === null && s.r === 8 && s.t === 'n'));
        });
      }
    }
  }
});

test('A partial workout keeps warm-ups separate from working reps', () => {
  const a = app();
  const sets = [{w:55,r:10,t:'n',d:true},{w:20,r:6,t:'w',d:true}];
  a.S.workouts = [{start:1,end:2,ex:[{k:'bench',sets}]}];
  const plan = a.planFor({id:'push',gear:'gym',minutes:45,edits:{}});
  const [lift] = a.buildSession(plan);
  assert.equal(lift.sets[0].t, 'w');
  assert.equal(a.setDef(lift,0).w, 20);
  assert.equal(a.setDef(lift,1).w, 55);
  assert(lift.sets.slice(1).every(s => s.t === 'n' && s.r === 10));
  assert.equal(plan.rows[0].warm, 1);
  assert.equal(plan.rows[0].n, 5);
});

test('Logging uses the displayed values and carries edits through matching work sets', () => {
  const a = app();
  const sets = [6, 10, 10, 8].map((r,i) => ({d:true, t:i?'n':'w', r, w:i?55:20}));
  a.S.workouts = [{start:1,end:2,ex:[{k:'bench',sets}]}];
  const active = {ex:a.buildSession(a.planFor({id:'push',gear:'gym',minutes:45,edits:{}}))};
  const lift = active.ex[0];
  const first = a.logCurrent(active, a.curSet(active), 1000);
  assert.deepEqual(plain(first), {i:0,j:1});
  assert.equal(active.rest.end, 1000 + lift.rest * 1000);
  assert.equal(a.setDef(lift,1).w, 55);
  assert.equal(a.setDef(lift,1).r, 10);
  Object.assign(lift.sets[1], {w:62.25,r:11,suggested:false});
  a.logCurrent(active,first,2000);
  assert.equal(a.setDef(lift,2).w, 62.25);
  assert.equal(a.setDef(lift,2).r, 11);
  a.logCurrent(active,a.curSet(active),3000);
  assert.equal(lift.sets[2].w, 62.25);
  assert.equal(lift.sets[2].r, 11);
  assert.equal(a.setDef(lift,3).r, 8);
  assert.equal(a.logCurrent(active,first,4000), undefined);
  assert.equal(lift.sets[1].loggedAt, 2000);
});

test('Out-of-order sets resume on the same lift, wrap around and allow undo after completion', () => {
  const a = app();
  const active = {ex:a.buildSession(a.planFor()).slice(0,2)};
  active.ex[0].sets.length = 1;
  active.ex[1].sets.length = 2;
  const next = a.logCurrent(active,{i:1,j:0},1000);
  assert.deepEqual(plain(next), {i:1,j:1});
  assert.deepEqual(plain(a.curSet(plain(active))), {i:1,j:1});
  assert.deepEqual(plain(a.undoLogged(active,1,0)), {i:1,j:0});
  assert.equal(active.rest,null);
  a.logCurrent(active,{i:1,j:0},2000);
  active.rest = null;
  assert.deepEqual(plain(a.curSet(plain(active))), {i:1,j:1});
  assert.deepEqual(plain(a.logCurrent(active,next,3000)), {i:0,j:0});
  assert.equal(a.logCurrent(active,a.curSet(active),4000),null);
  assert.equal(active.rest,null);
  assert.deepEqual(plain(a.lastLogged(active)), {i:0,j:0});
  assert.equal(active.ex[0].sets[0].w,0);
  a.undoLogged(active,0,0);
  assert.deepEqual(plain(a.pendingSet(active)), {i:0,j:0});
  assert.equal(active.ex[1].sets.filter(s=>s.d).length,2);
});

test('Set inputs accept fractional weights and require positive whole reps', () => {
  const {readAmount} = app();
  assert.equal(readAmount('w','62,25'),62.25);
  assert.equal(readAmount('w','.5'),0.5);
  assert.equal(readAmount('w','0'),0);
  assert.equal(readAmount('r','12'),12);
  for (const bad of ['', '-', '1.2.3', '1e2','-5', '10000','6.231']) assert.equal(readAmount('w',bad),null);
  for (const bad of ['', '0', '0.5', '-1', '1000']) assert.equal(readAmount('r',bad),null);
});

test('Expired changes do not overwrite saved routines or equipment defaults', () => {
  const a = app();
  a.S.prefs.defaults = {gear:'db',minutes:30};
  a.S.prefs.draft = {id:'legs',day:'yesterday',gear:'gym',minutes:60};
  a.S.prefs.routines = {'pull-db':[{k:'dbrow',n:3},{k:'hammer',n:2}]};
  const p = a.planFor();
  assert.equal(p.id,'pull');
  assert.equal(p.gear,'db');
  assert.equal(p.minutes,30);
  assert.equal(p.count,5);
  assert.equal(a.planFor({...a.planOptions(),gear:'floor'}).rows[0].k,'prone');
  assert.equal(a.planFor({...a.planOptions(),minutes:15}).count,5);
  assert.equal(a.planFor().count,5);
});

test('Shortening and restoring during rest preserves out-of-order logs across reload', () => {
  const a = app();
  const active = {ex:a.buildSession(a.planFor()),rest:{end:151000,i:1,j:2}};
  Object.assign(active.ex[1].sets[2], {d:true,w:34,r:7});
  active.ex[2].sets[0].r = 12;
  const before = plain(active);
  const short = a.timeFit(active,5,1000);
  assert.equal(short.kept,1);
  assert.equal(short.estimate,4);
  assert.equal(short.parked,15);
  assert.deepEqual(plain(active),before);
  assert.deepEqual(plain(short.ex[1].sets),[before.ex[1].sets[2]]);
  const reload = plain(short);
  reload.ex[0].sets[0].d = true;
  const restored = a.timeFit(reload,0);
  before.ex[0].sets[0].d = true;
  assert.equal(restored.parked,0);
  assert.deepEqual(plain(restored.ex.map(e=>e.sets)),before.ex.map(e=>e.sets));
});

test('Three matching workouts suggest a new usual, which can be approved, undone or declined once', () => {
  const a = app();
  const went = (end, minutes, gear='gym') => ({id:'w'+end, end, start:end-1, plan:{gear, minutes}, ex:[]});
  a.S.workouts = [went(1,30), went(2,30)];
  assert.equal(a.adaptation(), null);
  a.S.workouts.push({id:'free', start:2, end:3, plan:null, ex:[]});
  assert.equal(a.adaptation(), null);
  a.S.workouts = [went(1,45), went(2,30), went(3,30), went(4,30)];
  const offer = a.adaptation();
  assert.deepEqual(plain(offer), {key:'minutes:30', field:'minutes', value:30, before:45});
  assert.match(a.adaptationText(offer), /shortened your last three workouts to 30 minutes/);
  assert.equal(a.S.prefs.defaults, undefined);

  a.adopt(offer, 10);
  assert.equal(a.usual().minutes, 30);
  assert.equal(a.planFor().minutes, 30);
  assert.equal(a.adaptation(), null);
  const [change] = a.learned();
  assert.equal(a.revert(change.id, 20), true);
  assert.equal(a.usual().minutes, 45);
  assert.equal(a.learned().length, 0);
  assert.equal(a.revert(change.id, 21), false);
  a.S.workouts.push(went(30,30), went(31,30), went(32,30));
  assert.equal(a.adaptation(), null); // an undo is a no

  a.S.workouts.push(went(40,60,'db'), went(41,60,'db'), went(42,60,'db'));
  const longer = a.adaptation();
  assert.equal(longer.key, 'minutes:60');
  assert.match(a.adaptationText(longer), /extended/);
  a.declineAdaptation(longer, 50);
  const gear = a.adaptation();
  assert.equal(gear.key, 'gear:db');
  a.adopt(gear, 60);
  assert.equal(a.usual().gear, 'db');
  assert.equal(a.adaptation(), null);

  // A setting chosen by hand replaces what was learned and restarts the count.
  a.chooseUsual('gear', 'gym', 70);
  assert.equal(a.learned().length, 0);
  assert.equal(a.adaptation(), null);
  a.S.workouts.push(went(80,0,'floor'), went(81,0,'floor'), went(82,0,'floor'));
  assert.match(a.adaptationText(a.adaptation()), /without a time limit/);
});

const DAY = 864e5, T0 = +new Date(2026,0,5);
const USUAL_PULL = ['pullup','row','facepull','curl','hammer'];
const pulled = (n, ks, gear='gym', minutes=45, rid='pull') =>
  ({id:'p'+n, rid, start:T0+n*DAY-1, end:T0+n*DAY, plan:{gear,minutes}, ex:ks.map(k=>({k,sets:[]}))});
const swapRow = ks => ks.map(k => k==='row' ? 'dbrow' : k);

test('A repeated one-for-one swap is offered, and anything less clear is not', () => {
  const a = app();
  const swaps = () => plain(a.LEARN.swap.find({l:a.learnState()}));
  a.S.workouts = [pulled(1,swapRow(USUAL_PULL)), pulled(2,swapRow(USUAL_PULL))];
  assert.equal(a.adaptation(), null);
  a.S.workouts.push(pulled(3,['bench','ohp'],'gym',45,'push'), pulled(4,swapRow(USUAL_PULL)));
  const p = a.adaptation();
  assert.equal(p.key, 'swap:pull-gym:row>dbrow');
  assert.equal(p.before, null);
  assert.deepEqual(plain(p.value.map(r=>r.k)), swapRow(USUAL_PULL));
  assert.equal(a.adaptationText(p), 'You’ve swapped barbell row for dumbbell row in your last three pull workouts.');
  assert.match(a.learnCard(), /Should I plan around that\?.*\n.*No thanks[\s\S]*Make it my usual/);

  // A different pair in one of the three is ambiguous.
  a.S.workouts[3] = pulled(4,USUAL_PULL.map(k=>k==='row'?'cablerow':k));
  assert.deepEqual(swaps(), []);
  // Two out and two in is ambiguous, even when the same each time.
  const two = USUAL_PULL.map(k=>({row:'dbrow',curl:'dbcurl'})[k]||k);
  a.S.workouts = [1,2,3].map(n=>pulled(n,two));
  assert.deepEqual(swaps(), []);
  // A time limit cuts trailing exercises: neither a cut nor a cut with a swap counts.
  a.S.workouts = [1,2,3].map(n=>pulled(n,['pullup','row','facepull'],'gym',15));
  assert.deepEqual(swaps(), []);
  a.S.workouts = [1,2,3].map(n=>pulled(n,['pullup','dbrow','facepull'],'gym',15));
  assert.deepEqual(swaps(), []);
  // Reordering the usual exercises is not a swap.
  a.S.workouts = [1,2,3].map(n=>pulled(n,[...USUAL_PULL].reverse()));
  assert.deepEqual(swaps(), []);
});

test('Accepting a swap saves the routine, keeps set counts, and undo restores the exact previous value', () => {
  const a = app();
  a.S.prefs.routines = {'push-gym':[{k:'bench',n:5}]};
  a.S.workouts = [1,2,3].map(n=>pulled(n,swapRow(USUAL_PULL)));
  a.adopt(a.adaptation(), T0+4*DAY);
  assert.deepEqual(plain(a.S.prefs.routines['pull-gym']), swapRow(USUAL_PULL).map(k=>({k,n:k==='pullup'||k==='dbrow'?4:3}))); // the row's 4 sets carry over
  assert.equal(a.planFor({id:'pull',gear:'gym',minutes:0,edits:{}}).rows[1].k, 'dbrow');
  const [c] = a.learned();
  assert.equal(a.LEARN.swap.done(c), 'Dumbbell row is now part of your usual pull workout.');
  assert.equal(a.adaptation(T0+30*DAY), null);
  assert.equal(a.revert(c.id, T0+5*DAY), true);
  assert.deepEqual(plain(a.S.prefs.routines), {'push-gym':[{k:'bench',n:5}]});
  assert.equal(a.changeState(c), 'un');

  // A saved routine keeps its own counts and order, and comes back exactly.
  const b = app();
  const saved = [{k:'curl',n:2},{k:'row',n:5},{k:'pullup',n:4}];
  b.S.prefs.routines = {'pull-gym':plain(saved)};
  b.S.workouts = [1,2,3].map(n=>pulled(n,['curl','dbrow','pullup']));
  const p = b.adaptation();
  assert.deepEqual(plain(p.before), saved);
  b.adopt(p, T0+4*DAY);
  assert.deepEqual(plain(b.S.prefs.routines['pull-gym']), [{k:'curl',n:2},{k:'dbrow',n:5},{k:'pullup',n:4}]);
  b.revert(b.learned()[0].id, T0+5*DAY);
  assert.deepEqual(plain(b.S.prefs.routines['pull-gym']), saved);
});

test('At most one question a week, counted from the last answer', () => {
  const a = app();
  a.S.workouts = [1,2,3].map(n=>pulled(n,USUAL_PULL,'gym',30));
  a.adopt(a.adaptation(), T0+4*DAY);
  a.S.workouts.push(...[5,6,7].map(n=>pulled(n,USUAL_PULL,'db',30)));
  assert.equal(a.adaptation(T0+10*DAY), null);
  const next = a.adaptation(T0+11*DAY);
  assert.equal(next.key, 'gear:db');
  a.declineAdaptation(next, T0+12*DAY);
  a.S.workouts.push(...[13,14,15].map(n=>pulled(n,swapRow(USUAL_PULL),'gym',30)));
  assert.equal(a.adaptation(T0+18*DAY), null);
  assert.equal(a.adaptation(T0+19*DAY).field, 'swap');
});

test('A pinned change stays and blocks new offers for that setting until unpinned', () => {
  const a = app();
  a.S.workouts = [1,2,3].map(n=>pulled(n,swapRow(USUAL_PULL)));
  a.adopt(a.adaptation(), T0+4*DAY);
  const [c] = a.learned();
  assert.deepEqual(plain(a.changeActions(c)), [['undo','Undo'],['pin','Pin']]);
  assert.equal(a.changeOp('pin', c.id, T0+5*DAY), true);
  assert.equal(a.changeState(c), 'pin');
  assert.deepEqual(plain(a.changeActions(c)), [['unpin','Unpin']]);
  assert.equal(a.revert(c.id), false);
  a.S.workouts.push(...[10,11,12].map(n=>pulled(n,swapRow(USUAL_PULL).map(k=>k==='dbrow'?'cablerow':k),'db',60)));
  a.S.workouts.push(...[13,14,15].map(n=>pulled(n,swapRow(USUAL_PULL).map(k=>k==='dbrow'?'cablerow':k),'gym',60)));
  assert.equal(a.adaptation(T0+20*DAY).field, 'minutes');
  a.declineAdaptation(a.adaptation(T0+20*DAY), T0+20*DAY);
  assert.equal(a.adaptation(T0+30*DAY), null);
  assert.equal(a.changeOp('unpin', c.id), true);
  assert.equal(a.adaptation(T0+30*DAY).key, 'swap:pull-gym:dbrow>cablerow');
});

test('A no is logged with its reason and can be offered again', () => {
  const a = app();
  a.S.workouts = [1,2,3].map(n=>pulled(n,swapRow(USUAL_PULL)));
  a.declineAdaptation(a.adaptation(), T0+4*DAY);
  const [c] = a.changeLog();
  assert.equal(a.changeState(c), 'no');
  assert.equal(c.why, 'Your last three pull workouts had dumbbell row in place of barbell row.');
  assert.deepEqual(plain(a.changeActions(c)), [['again','Offer it again']]);
  assert.equal(a.S.prefs.routines, undefined);
  assert.equal(a.adaptation(T0+20*DAY), null);
  assert.equal(a.changeOp('again', c.id), true);
  assert.equal(a.changeLog().length, 0);
  assert.equal(a.adaptation(T0+20*DAY).key, 'swap:pull-gym:row>dbrow');
});

test('An undone change can be redone, and undone again', () => {
  const a = app();
  a.S.workouts = [1,2,3].map(n=>pulled(n,USUAL_PULL,'gym',30));
  a.adopt(a.adaptation(), T0+4*DAY);
  const [c] = a.learned();
  assert.equal(c.why, 'Your last three workouts were 30 minutes.');
  a.changeOp('undo', c.id, T0+5*DAY);
  assert.equal(a.usual().minutes, 45);
  assert.deepEqual(plain(a.changeActions(c)), [['redo','Redo']]);
  assert.equal(a.changeOp('redo', c.id, T0+6*DAY), true);
  assert.equal(a.usual().minutes, 30);
  assert.equal(a.changeState(c), 'on');
  assert.equal(a.learned().length, 1);
  assert.equal(a.revert(c.id, T0+7*DAY), true);
  assert.equal(a.usual().minutes, 45);
  // A setting chosen by hand marks the change replaced, with no actions.
  a.changeOp('redo', c.id, T0+8*DAY);
  a.chooseUsual('minutes', 60, T0+9*DAY);
  assert.equal(a.changeState(c), 'gone');
  assert.deepEqual(plain(a.changeActions(c)), []);
});

test('Prefs saved before the change log still load, with old declines shown as Not now', () => {
  const a = app();
  a.S.prefs.defaults = {gear:'gym', minutes:60};
  a.S.prefs.learn = {since:T0, declined:{'minutes:30':T0+DAY, 'gear:db':T0+2*DAY, 'odd:x':5},
    changes:[{id:'minutes:60@'+T0, key:'minutes:60', field:'minutes', before:45, after:60, at:T0}]};
  assert.equal(a.learned().length, 1);
  const log = a.changeLog();
  assert.equal(a.changeLog().length, 3);
  assert.deepEqual(plain(log.map(c=>[c.key,a.changeState(c)])), [['gear:db','no'],['minutes:30','no'],['minutes:60','on']]);
  assert.equal(a.LEARN.minutes.why(log[2]), 'Your last three workouts were 60 minutes.');
  a.S.workouts = [5,6,7].map(n=>pulled(n,USUAL_PULL,'gym',30));
  assert.equal(a.adaptation(T0+8*DAY), null); // the old no still counts
  a.changeOp('again', log[1].id);
  assert.equal(a.S.prefs.learn.declined['minutes:30'], undefined);
  assert.equal(a.adaptation(T0+9*DAY).key, 'minutes:30');
});

/* What Genome knows: first run, the memory sheet and the check-in. */
const at = (day, h, m=0) => +new Date(2026,0,5+day,h,m); // day 0 is Monday 5 Jan
const trained = (n, day, h, m=0) => ({id:'t'+n, rid:'pull', start:at(day,h,m), end:at(day,h,m)+45*60000, plan:{gear:'gym',minutes:45}, ex:[]});

test('First run shows only on a new phone, and never again once answered or skipped', () => {
  const a = app();
  a.S.workouts = []; a.S.active = null; a.S.prefs = {units:'kg', upd:0};
  assert.equal(a.firstRunDue(), true);
  // Existing users: saved workouts, a running workout or a usual session chosen by hand.
  a.S.workouts = [trained(1,0,7)];
  assert.equal(a.firstRunDue(), false);
  a.S.workouts = []; a.S.active = {id:'x'};
  assert.equal(a.firstRunDue(), false);
  a.S.active = null; a.S.prefs.defaults = {gear:'db', minutes:30};
  assert.equal(a.firstRunDue(), false);
  delete a.S.prefs.defaults;
  a.skipFirstRun(T0);
  assert.deepEqual(plain(a.S.prefs.memory), {goal:'', ache:null, days:[], time:null, at:T0});
  assert.equal(a.firstRunDue(), false);
  // Restoring an older backup with no memory and no workouts asks again; with workouts it does not.
  a.S.prefs = {units:'kg', upd:0};
  assert.equal(a.firstRunDue(), true);
  a.S.workouts = [trained(1,0,7)];
  assert.equal(a.firstRunDue(), false);
});

test('First run stores each answer in the shared memory shape, and skipped questions as empty', () => {
  const a = app();
  a.S.prefs = {units:'kg', upd:0};
  const d = {...a.frDraft(), goal:'  Squat 100 kg by June ', ache:{part:'knee', side:'left'}, days:[6,2], time:'am', minutes:30, gear:'db'};
  a.saveFirstRun(d, ['set','set','set','set'], T0);
  assert.deepEqual(plain(a.S.prefs.memory), {goal:'Squat 100 kg by June', ache:{part:'knee', side:'left'}, days:[2,6], time:'am', at:T0});
  assert.deepEqual(plain(a.usual()), {gear:'db', minutes:30});
  assert.equal(a.learned().length, 0);
  // A lower back has no side; skipped questions keep nothing and leave the usual session alone.
  const b = app();
  b.S.prefs = {units:'kg', upd:0};
  b.saveFirstRun({...b.frDraft(), goal:'Run a 10k', ache:{part:'lowerback', side:'left'}, days:[1], time:'pm', minutes:15, gear:'floor'}, ['skip','set','skip','skip'], T0);
  assert.deepEqual(plain(b.S.prefs.memory), {goal:'', ache:{part:'lowerback', side:null}, days:[], time:null, at:T0});
  assert.equal(b.S.prefs.defaults, undefined);
  assert.deepEqual(plain(b.usual()), {gear:'gym', minutes:45});
  // Junk never reaches memory.
  assert.deepEqual(plain(b.cleanMemory({goal:7, ache:{part:'neck'}, days:[1,1,9,-1,2.5], time:'night'}, 5)), {goal:'7', ache:null, days:[1], time:null, at:5});
});

test('Answers read as plain text', () => {
  const a = app();
  assert.equal(a.dayList([6,2]), 'Tue and Sat');
  assert.equal(a.dayList([1,3,5]), 'Mon, Wed and Fri');
  assert.equal(a.dayList([1,2,3,4,5]), 'Weekdays');
  assert.equal(a.dayList([0,1,2,3,4,5,6]), 'Every day');
  assert.equal(a.acheText({part:'knee', side:'left'}), 'Left knee');
  assert.equal(a.acheText({part:'shoulder', side:'both'}), 'Both shoulders');
  assert.equal(a.acheText({part:'lowerback', side:'right'}), 'Lower back');
  assert.equal(a.whenText([2,6], 'am'), 'Tue and Sat, morning');
  assert.equal(a.whenText([], 'pm'), 'Evening');
  assert.equal(a.whenText([], null), '');
});

test('The usual days and time come from the last workouts once there are four', () => {
  const a = app();
  const tueSat = [trained(1,1,7), trained(2,5,7,30), trained(3,8,6,45), trained(4,12,8,10), trained(5,15,7), trained(6,19,6,30)];
  assert.equal(a.trainedPattern(tueSat.slice(0,3)), null);
  const p = a.trainedPattern(tueSat);
  assert.deepEqual(plain(p.days), [2,6]);
  assert.equal(p.daysText, 'Tue and Sat');
  assert.equal(p.time, 'am');
  assert.equal(p.timeText, 'Trains before 9 am');
  assert.equal(p.from, 'From your last 6 workouts');
  // Evenings, on scattered days: a time but no days.
  const p2 = a.trainedPattern([trained(1,0,18), trained(2,2,19), trained(3,4,18,30), trained(4,6,17,15)]);
  assert.equal(p2.daysText, '');
  assert.equal(p2.timeText, 'Trains after 5 pm');
  // No clear time of day.
  assert.equal(a.trainedPattern([trained(1,1,7), trained(2,5,12), trained(3,8,18), trained(4,12,7)]).timeText, '');
  // Only the last twelve count.
  const many = Array.from({length:14}, (_,i)=>trained(i, i*7+1, 7));
  assert.equal(a.trainedPattern(many).n, 12);
});

test('The memory sheet lists what is kept, edits and clears it, and shows learned reasons', () => {
  const a = app();
  a.S.prefs = {units:'kg', upd:0};
  a.S.workouts = [];
  assert.deepEqual(plain(a.knownItems().map(i=>i.id)), ['minutes','gear']);
  assert.equal(a.knownItems()[0].from, 'Starting setting');
  a.saveFirstRun({...a.frDraft(), goal:'Squat 100 kg by June', ache:{part:'knee', side:'left'}, days:[2,6], time:'am', minutes:60, gear:'gym'}, ['set','set','set','set'], T0);
  let items = Object.fromEntries(a.knownItems().map(i=>[i.id,i]));
  assert.equal(items.goal.title, 'Squat 100 kg by June');
  assert.equal(items.goal.from, 'From first run');
  assert.equal(items.ache.title, 'Left knee');
  assert.equal(items.when.title, 'Tue and Sat, morning');
  assert.equal(items.minutes.title, '60 min a session');
  assert.equal(items.minutes.from, 'From first run');
  assert.equal(items.gear.from, 'From first run');
  // Edit and clear.
  assert.equal(a.setKnown('ache', {part:'hip', side:'right'}, T0+DAY), true);
  assert.deepEqual(plain(a.S.prefs.memory.ache), {part:'hip', side:'right'});
  assert.equal(a.S.prefs.memory.at, T0+DAY);
  assert.equal(a.knownItems().find(i=>i.id==='ache').from, 'Changed by you');
  assert.equal(a.knownItems().find(i=>i.id==='goal').from, 'From first run');
  a.setKnown('when', {days:[1,3], time:null}, T0+DAY);
  assert.equal(a.knownItems().find(i=>i.id==='when').title, 'Mon and Wed');
  a.clearKnown('goal', T0+2*DAY);
  a.clearKnown('ache', T0+2*DAY);
  a.clearKnown('when', T0+2*DAY);
  assert.deepEqual(plain(a.S.prefs.memory), {goal:'', ache:null, days:[], time:null, at:T0+2*DAY});
  assert.equal(a.setKnown('minutes', 30), false);
  // Learned values carry the change's reason; derived days and time appear with theirs.
  a.S.workouts = [1,2,3].map(n=>({...trained(n,n*3+1,7), plan:{gear:'gym', minutes:30}}));
  a.adopt(a.adaptation(at(12,9)), at(12,9));
  a.S.workouts.push(trained(4,15,7));
  items = Object.fromEntries(a.knownItems().map(i=>[i.id,i]));
  assert.equal(items.minutes.title, '30 min a session');
  assert.equal(items.minutes.from, 'Your last three workouts were 30 minutes.');
  assert.equal(items.ltime.title, 'Trains before 8 am');
  assert.equal(items.ltime.from, 'From your last 4 workouts');
  // A setting chosen by hand.
  a.chooseUsual('gear', 'db', at(13,9));
  assert.equal(a.knownItems().find(i=>i.id==='gear').from, 'Chosen in Training settings');
});

test('The check-in writes the shared note shape and is editable only on the day', () => {
  const a = app();
  const end = at(2,8), w = {...trained(1,2,7), end};
  a.S.workouts = [w];
  a.S.prefs = {units:'kg', upd:0};
  assert.equal(a.canNote(w, at(2,23,59)), true);
  assert.equal(a.canNote(w, at(3,0)), false);
  assert.equal(a.noteWorkout('t1', 'effort', 'hard', at(2,9)), w);
  assert.deepEqual(plain(w.note), {effort:'hard', ache:null});
  // No ache in memory, so no reading.
  assert.equal(a.noteWorkout('t1', 'ache', '3', at(2,9)), null);
  a.S.prefs.memory = {goal:'', ache:{part:'knee', side:'left'}, days:[], time:null, at:T0};
  a.noteWorkout('t1', 'ache', '3', at(2,9));
  assert.deepEqual(plain(w.note), {effort:'hard', ache:{part:'knee', side:'left', level:3}});
  a.noteWorkout('t1', 'effort', 'right', at(2,10));
  assert.equal(w.note.effort, 'right');
  assert.equal(a.noteWorkout('t1', 'ache', '11', at(2,10)), null);
  assert.equal(a.noteWorkout('t1', 'effort', 'great', at(2,10)), null);
  // The same tap again clears it, and an empty note goes away.
  a.noteWorkout('t1', 'effort', 'right', at(2,11));
  a.noteWorkout('t1', 'ache', '3', at(2,11));
  assert.equal(w.note, undefined);
  // After midnight nothing changes.
  assert.equal(a.noteWorkout('t1', 'effort', 'easy', at(3,7)), null);
  assert.equal(w.note, undefined);
});

test('Prefs and workouts saved before memory existed still load', () => {
  const a = app();
  a.S.prefs = {units:'kg', upd:0, defaults:{gear:'gym', minutes:60}};
  a.S.workouts = [{id:'old', rid:'pull', start:at(1,7), end:at(1,8), ex:[]}];
  assert.equal(a.firstRunDue(), false);
  const items = a.knownItems();
  assert.deepEqual(plain(items.map(i=>i.id)), ['minutes','gear']);
  assert.equal(items[0].from, 'Chosen in Training settings');
  assert.equal(a.noteWorkout('old', 'effort', 'easy', at(5,9)), null);
  assert.equal(a.S.workouts[0].note, undefined);
  // Editing from the sheet creates memory for someone who never saw first run.
  a.setKnown('goal', 'Ten pull-ups', at(5,9));
  assert.deepEqual(plain(a.S.prefs.memory), {goal:'Ten pull-ups', ache:null, days:[], time:null, at:at(5,9)});
});

/* Rules on the device: progression, checks, the hold rule and readiness. */
const LEGS = {id:'legs', gear:'gym', minutes:0, edits:{}};
const done = (w, r, goal=r, more={}) => ({d:true, t:'n', w, r, goal, ...more});
const legDay = (n, ex, note) => ({id:'l'+n, rid:'legs', plan:{gear:'gym', minutes:45}, start:T0+n*DAY-3600e3, end:T0+n*DAY, ex, ...(note?{note}:{})});
const rowOf = (a, k, p=a.planFor(LEGS)) => p.rows.find(r => r.k === k);
const KNEE5 = {effort:'hard', ache:{part:'knee', side:'left', level:5}};

test('Progression steps up only after every planned set at one weight, from real logs only', () => {
  const a = app();
  assert.equal(a.S.workouts.length, 0);
  assert(a.planFor(LEGS).rows.every(r => !r.aim && !r.why)); // sample data never progresses
  a.S.workouts = [legDay(1, [{k:'squat', sets:[{d:true,t:'w',w:40,r:5}, done(100,5), done(100,5), done(100,6,5)]}])];
  const up = rowOf(a,'squat');
  assert.equal(up.aim.w, 102.5);
  assert.equal(up.why, '+2.5 kg · every set done last time');
  const [lift] = a.buildSession(a.planFor(LEGS));
  assert.equal(a.setDef(lift,0).w, 40);              // warm-ups keep their weight
  assert.equal(a.setDef(lift,1).w, 102.5);
  assert.equal(lift.sets[1].goal, 5);
  lift.sets[1].w = 100;                               // the lifter can still change it
  assert.equal(a.setDef(lift,1).w, 100);
  // A missed rep, a skipped set, mixed weights or no planned reps repeat.
  const repeats = sets => { a.S.workouts = [legDay(1, [{k:'squat', ...sets}])]; return rowOf(a,'squat') };
  assert.equal(repeats({sets:[done(100,5), done(100,4,5)]}).aim, undefined);
  assert.equal(repeats({sets:[done(100,5), done(100,5)], miss:1}).aim, undefined);
  assert.equal(repeats({sets:[done(100,5), done(95,5)]}).aim, undefined);
  assert.equal(repeats({sets:[{d:true,t:'n',w:100,r:5}]}).aim, undefined);
  // Pounds step by 5 lb.
  a.S.prefs.units = 'lb';
  const lb = repeats({sets:[done(100/2.20462,5), done(100/2.20462,5)]});
  assert.equal(lb.why, '+5 lb · every set done last time');
  assert.equal(Math.round(lb.aim.w*2.20462), 105);
  // Bodyweight lifts add one rep and keep any added weight.
  a.S.prefs.units = 'kg';
  a.S.workouts = [legDay(1, [{k:'lunge', sets:[done(0,10), done(0,10)]}]), {...legDay(2, [{k:'pushup', sets:[done(0,12), done(0,12)]}]), rid:'push'}];
  const push = a.planFor({id:'push', gear:'floor', minutes:0, edits:{}}).rows.find(r => r.k === 'pushup');
  assert.deepEqual(plain(push.reps.slice(0,2)), [13, 13]);
  assert.equal(push.why, '+1 rep · every set done last time');
  assert.equal(push.aim.w, null);
});

test('A check is offered from memory or from two noted workouts, and approves, undoes and pins like any change', () => {
  const a = app();
  a.S.prefs.memory = {goal:'', ache:{part:'knee', side:'left'}, days:[2,6], time:'am', at:T0};
  let p = a.adaptation(T0);
  assert.equal(p.field, 'check');
  assert.match(a.learnCard(), /You noted an ache in your left knee\. <b>Should I check on it after sets that load it\?<\/b>/);
  assert.match(a.learnCard(), />Add the check</);
  delete a.S.prefs.memory;
  a.S.workouts = [legDay(1, [], {effort:'hard', ache:{part:'knee', side:'left', level:3}}), legDay(2, [], {effort:'ok', ache:{part:'knee', side:'left', level:4}})];
  p = a.adaptation(T0+3*DAY);
  assert.deepEqual(plain(p.value), {part:'knee', side:'left'});
  assert.equal(a.adaptationText(p), 'Your left knee came up in your last two workouts.');
  assert.equal(a.LEARN.check.q(p), 'Should I check on it after those sets?');
  // One note under 3, or two different parts, is not enough.
  a.S.workouts[0].note.ache.level = 2;
  assert.equal(a.adaptation(T0+3*DAY), null);
  a.S.workouts[0].note.ache = {part:'shoulder', side:'right', level:6};
  assert.equal(a.adaptation(T0+3*DAY), null);
  a.S.workouts[0].note.ache = {part:'knee', side:'left', level:3};

  a.adopt(p, T0+3*DAY);
  assert.deepEqual(plain(a.checks()), [{part:'knee', side:'left'}]);
  const [c] = a.learned();
  assert.equal(a.LEARN.check.label(c), 'Left knee check after sets');
  assert.deepEqual(plain(a.changeActions(c)), [['undo','Undo'],['pin','Pin']]);
  assert.equal(a.changeOp('undo', c.id, T0+4*DAY), true);
  assert.deepEqual(plain(a.checks()), []);
  assert.equal(a.changeOp('redo', c.id, T0+5*DAY), true);
  assert.deepEqual(plain(a.checks()), [{part:'knee', side:'left'}]);
  assert.equal(a.changeOp('pin', c.id, T0+6*DAY), true);
  assert.equal(a.changeState(c), 'pin');
  assert.equal(a.adaptation(T0+30*DAY), null);
});

test('A check after a knee set stores the reading on the set and keeps it on the saved workout', () => {
  const a = app();
  a.S.prefs.checks = [{part:'knee', side:'left'}];
  assert(a.loads('knee','squat') && a.loads('knee','legpress') && !a.loads('knee','legcurl'));
  assert(a.loads('shoulder','ohp') && a.loads('lowerback','deadlift') && a.loads('lowerback','cablerow'));
  const active = {ex:a.buildSession(a.planFor(LEGS))};
  const squat = active.ex.findIndex(e => e.k === 'squat'), curl = active.ex.findIndex(e => e.k === 'legcurl');
  a.logCurrent(active, {i:squat, j:0}, 1000);
  assert.deepEqual(plain(a.checkDue(active)), {part:'knee', side:'left', i:squat, j:0, level:null});
  assert.equal(a.readPain(active, squat, 0, 2), true);
  assert.equal(active.ex[squat].sets[0].pain, 2);
  assert.equal(active.ex[squat].sets[0].part, 'knee');
  a.logCurrent(active, {i:curl, j:0}, 2000);
  assert.equal(a.checkDue(active), null); // leg curl does not load the knee
  assert.equal(a.readPain(active, curl, 0, 5), false);
  const kept = a.keptEx(active.ex[squat]);
  assert.deepEqual(plain(kept.sets[0]), {w:20, r:8, d:true, t:'n', goal:8, pain:2, part:'knee'});
  assert.equal(kept.miss, active.ex[squat].sets.length - 1);
});

test('A reading of 4 or more holds the load in the workout and into the next one, and nothing lifts it', () => {
  const a = app();
  a.S.prefs.checks = [{part:'knee', side:'left'}];
  a.S.workouts = [legDay(1, [{k:'squat', sets:[done(100,5), done(100,5)]}, {k:'legpress', sets:[done(150,10), done(150,10)]}])];
  const active = {ex:a.buildSession(a.planFor(LEGS))};
  const sq = active.ex.findIndex(e => e.k === 'squat'), lp = active.ex.findIndex(e => e.k === 'legpress');
  assert.equal(a.setDef(active.ex[lp], 0).w, 152.5);
  a.logCurrent(active, {i:sq, j:0}, 1000);
  a.readPain(active, sq, 0, 5);
  assert.deepEqual(plain(active.ex[lp].held), {part:'knee', level:5});
  assert.equal(a.setDef(active.ex[lp], 0).w, 150);   // no step up after the reading
  assert.equal(a.setDef(active.ex[sq], 1).w, 102.5); // the current lift carries, never more
  a.readPain(active, sq, 0, 2);                       // a corrected reading lifts the in-workout hold
  assert.equal(active.ex[lp].held, undefined);
  a.readPain(active, sq, 0, 5);
  // Saved, the next plan holds every lift that loads the knee, once.
  a.S.workouts.push({...legDay(2, active.ex.map(e => ({k:e.k, ...a.keptEx(e)})).filter(e => e.sets.length))});
  a.S.workouts[1].ex[0].sets = [done(102.5,5,5,{pain:5, part:'knee'}), done(102.5,5)];
  const next = rowOf(a,'squat');
  assert.equal(next.aim, undefined);
  assert.equal(next.why, 'Held · knee at 5 last time');
  assert.equal(rowOf(a,'legpress').why, 'Held · knee at 5 last time');
  assert.equal(rowOf(a,'legcurl').why, undefined);
  // Pinning, undoing the check, or a user rule cannot lift it.
  a.adopt({key:'check:knee:left', field:'check', value:{part:'knee', side:'left'}, before:null, src:'notes'}, T0+3*DAY);
  const [c] = a.learned();
  a.changeOp('pin', c.id, T0+3*DAY);
  assert.equal(rowOf(a,'squat').why, 'Held · knee at 5 last time');
  a.changeOp('unpin', c.id); a.changeOp('undo', c.id, T0+4*DAY);
  a.S.prefs.rules = [{id:'pain-4-holds', when:{pain:{min:99}}, then:'hold_load'}, {id:'free', when:{pain:{min:0}}, then:'release'}];
  assert.equal(rowOf(a,'squat').why, 'Held · knee at 5 last time');
  assert.equal(a.fireRules({readings:[{part:'knee', level:5, src:'set'}]}).length, 1);
  // A user rule can add a hold at a lower reading, never remove one.
  a.S.prefs.rules = [{id:'knee-3', when:{pain:{part:'knee', min:3}}, then:'hold_load'}];
  assert.equal(a.fireRules({readings:[{part:'knee', level:3, src:'set'}]})[0].rule, 'knee-3');
  assert.equal(a.holdFor('squat', {readings:[{part:'shoulder', level:3}]}), null);
  assert(Object.isFrozen(a.HARD_RULES));
});

test('The readiness check is offered after two of three high readings, asked once a day, and holds the plan', () => {
  const a = app();
  a.S.prefs.checks = [{part:'knee', side:'left'}];
  const sq = (n, pain) => legDay(n, [{k:'squat', sets:[done(100,5,5,{pain, part:'knee'}), done(100,5)]}]);
  a.S.workouts = [sq(1,5), sq(2,1), sq(3,2)];
  assert.equal(a.adaptation(T0+4*DAY), null);
  a.S.workouts = [sq(1,5), sq(2,1), {...sq(3,2), note:KNEE5}];
  const p = a.adaptation(T0+4*DAY);
  assert.equal(p.field, 'ready');
  assert.equal(a.adaptationText(p), 'Your left knee reached 4 or more in two of your last three workouts.');
  assert.equal(a.LEARN.ready.q(p), 'Should I ask how it feels before you train?');
  a.adopt(p, T0+4*DAY);
  assert.deepEqual(plain(a.readies()), [{part:'knee', side:'left'}]);
  a.S.workouts = [sq(1,1), sq(2,1), sq(3,1)];            // calm logs, so only today's answer matters
  assert.equal(rowOf(a,'squat').aim.w, 102.5);
  assert.equal(a.readyDue('d1').part, 'knee');
  assert.match(a.learnCard(), /Ready today\?[\s\S]*Left knee · 0 to 10/);
  assert.equal(a.answerReady('knee', 11), false);
  assert.equal(a.answerReady('knee', 2), true);           // a low reading leaves the plan alone
  assert.equal(a.readyDue(), null);
  assert.equal(rowOf(a,'squat').aim.w, 102.5);
  assert.equal(a.readyLine(a.planFor(LEGS)), '');
  a.answerReady('knee', 5);
  const held = a.planFor(LEGS);
  assert.equal(rowOf(a,'squat',held).aim, undefined);
  assert.equal(rowOf(a,'squat',held).why, 'Held · knee at 5 today');
  assert.match(a.readyLine(held), /Knee at 5 today, loads held/);
  assert.equal(a.readyDue('the next day').part, 'knee');  // asked again tomorrow
  a.S.active = {id:'x', ex:[]};
  assert.equal(a.readyDue('the next day'), null);
  a.S.active = null;
});

test('The slot shows a same-day confirmation, then the readiness check, then a new question', () => {
  const a = app();
  a.S.prefs.readiness = [{part:'knee', side:'left'}];
  a.S.prefs.memory = {goal:'', ache:{part:'shoulder', side:'right'}, days:[], time:null, at:T0};
  assert.match(a.learnCard(), /Ready today\?/);
  a.answerReady('knee', 3);
  assert.match(a.learnCard(), /right shoulder/);
  a.S.prefs.readyDay = null;
  const p = a.adaptation();
  a.adopt(p, Date.now());
  assert.match(a.learnCard(), /class="adapt done"[\s\S]*Undo/);
  a.S.active = {id:'x', ex:[]};
  assert.equal(a.learnCard(), '');
});

test('Prefs with no memory, checks or rules plan and log as before', () => {
  const a = app();
  a.S.prefs = {units:'kg', upd:0, checks:'bad', readiness:{}, rules:'x', readyDay:5};
  a.S.workouts = [legDay(1, [{k:'squat', sets:[done(100,5)], note:null}])];
  assert.equal(a.adaptation(T0+2*DAY), null);
  assert.equal(a.learnCard(), '');
  assert.equal(a.readyDue(), null);
  assert.deepEqual(plain(a.fireRules({})), []);
  assert.deepEqual(plain(a.readyAnswers()), {});
  const active = {ex:a.buildSession(a.planFor(LEGS))};
  a.logCurrent(active, {i:0, j:0}, 1000);
  assert.equal(a.checkDue(active), null);
  assert.equal(a.readPain(active, 0, 0, 5), false);
  assert.deepEqual(plain(a.keptEx(active.ex[0]).sets[0]), {w:102.5, r:5, d:true, t:'n', goal:5});
});

/* Sync with an account */
const docOf = (id, kind, v) => ({id, data:() => ({v:1, kind, upd:1, j:JSON.stringify(v)})});

test('Rows and sync documents map both ways', () => {
  const {docRow, rowDoc} = app();
  const w = {id:'a1', name:'Pull day', ex:[{k:'row', sets:[done(50,10)]}]};
  const row = docRow('wa1', {v:1, kind:'w', upd:42, j:JSON.stringify(w)});
  assert.deepEqual(plain(row), {id:'wa1', kind:'w', upd:42, j:w});
  assert.equal(typeof row.j, 'object');  // real JSON for the jsonb column
  const back = rowDoc({id:'wa1', kind:'w', upd:'42', j:w});
  assert.equal(back.id, 'wa1');
  const d = back.data();
  assert.equal(d.kind, 'w');
  assert.equal(d.upd, 42);
  assert.deepEqual(JSON.parse(d.j), w);  // a string again, as the merge expects
  assert.deepEqual(plain(docRow('active', back.data()).j), w);
  assert.equal(JSON.parse(rowDoc({id:'active', kind:'active', upd:1, j:null}).data().j), null);
});

test('The merge keeps synced workouts from the cloud and queues the ones not yet uploaded', () => {
  const {mergeDocs} = app();
  const remote = {id:'a', name:'Cloud copy'}, stale = {id:'a', name:'Device copy'};
  const fresh = {id:'b', name:'Logged offline', pend:true}, gone = {id:'c', name:'Deleted elsewhere'};
  const m = mergeDocs([docOf('wa','w',remote)], {workouts:[stale, fresh, gone], active:null, prefs:{units:'kg', upd:0}});
  assert.deepEqual(plain(m.workouts.map(w => w.name)), ['Cloud copy', 'Logged offline']);
  assert.deepEqual(plain(m.puts.map(p => p[0])), ['wb']);
  assert.equal(m.puts[0][1], fresh);
  const bad = {id:'wx', data:() => ({kind:'w', j:'{not json'})};
  const legacy = {id:'wd', data:() => ({j:JSON.stringify({id:'d'})})};  // no kind: told by its id
  assert.equal(mergeDocs([bad, legacy], {workouts:[], active:null, prefs:{upd:0}}).workouts.map(w => w.id).join(), 'd');
});

test('The merge keeps the newer running workout and preferences by their time', () => {
  const {mergeDocs} = app();
  const prefs = {units:'kg', upd:5};
  const mine = {id:'x', upd:10}, theirs = {id:'y', upd:20};
  let m = mergeDocs([docOf('active','active',theirs)], {workouts:[], active:mine, prefs});
  assert.equal(m.active.id, 'y');
  assert(!m.puts.some(p => p[0] === 'active'));
  m = mergeDocs([docOf('active','active',{id:'y', upd:5})], {workouts:[], active:mine, prefs});
  assert.equal(m.active, mine);
  assert.equal(m.puts.find(p => p[0] === 'active')[1], mine);
  m = mergeDocs([docOf('active','active',theirs), docOf('wy','w',{id:'y'})], {workouts:[], active:null, prefs});
  assert.equal(m.active, null);  // already finished on another device
  assert.equal(m.puts.find(p => p[0] === 'active')[1], null);
  m = mergeDocs([docOf('prefs','prefs',{units:'lb', upd:9})], {workouts:[], active:null, prefs});
  assert.equal(m.prefs.units, 'lb');
  assert(!m.puts.some(p => p[0] === 'prefs'));
  m = mergeDocs([docOf('prefs','prefs',{units:'lb', upd:2})], {workouts:[], active:null, prefs});
  assert.equal(m.prefs, prefs);
  assert.equal(m.puts.find(p => p[0] === 'prefs')[1], prefs);
  m = mergeDocs([], {workouts:[], active:null, prefs:{units:'kg', upd:0}});
  assert.equal(m.puts.length, 0);  // untouched defaults are not uploaded
});

test('A different person signing in replaces this device data, asking first when there is any', () => {
  const {accountMove, holdsData} = app();
  assert.equal(accountMove(null, 'u1', true), 'merge');
  assert.equal(accountMove('u1', 'u1', true), 'merge');
  assert.equal(accountMove('u1', 'u2', true), 'ask');
  assert.equal(accountMove('u1', 'u2', false), 'replace');
  assert.equal(holdsData({workouts:[], active:null, prefs:{upd:0}}), false);
  assert.equal(holdsData({workouts:[{id:'a'}], active:null, prefs:{upd:0}}), true);
  assert.equal(holdsData({workouts:[], active:{id:'x'}, prefs:{upd:0}}), true);
  assert.equal(holdsData({workouts:[], active:null, prefs:{upd:3}}), true);
});

/* a stand-in for the Supabase client that records each query */
function fakeClient(rows, fail) {
  const calls = [];
  const from = table => {
    const q = {table, ops:[]};
    calls.push(q);
    const chain = {};
    for (const op of ['select', 'eq', 'order', 'range', 'upsert', 'delete'])
      chain[op] = (...args) => { q.ops.push([op, ...args]); return chain; };
    chain.then = (ok, no) => {
      if (fail) return Promise.resolve({data:null, error:fail}).then(ok, no);
      const r = q.ops.find(o => o[0] === 'range');
      return Promise.resolve({data:r ? rows.slice(r[1], r[2] + 1) : null, error:null}).then(ok, no);
    };
    return chain;
  };
  return {from, calls};
}

test('The docs table reads, writes and deletes only the signed-in person’s rows', async () => {
  const {docsTable, mergeDocs} = app();
  const rows = Array.from({length:1001}, (_, i) => ({id:'w' + i, kind:'w', upd:i, j:{id:String(i)}}));
  const sb = fakeClient(rows);
  const t = docsTable(sb, 'u1', () => 'NOW');
  const snap = await t.get();
  assert.equal(snap.docs.length, 1001);  // paged past the 1000 row limit
  assert.deepEqual(sb.calls.map(c => c.table), ['docs', 'docs']);
  assert.deepEqual(plain(sb.calls[0].ops), [['select','id,kind,upd,j'], ['eq','user_id','u1'], ['order','id'], ['range',0,999]]);
  assert.deepEqual(plain(sb.calls[1].ops.at(-1)), ['range',1000,1999]);
  assert.equal(mergeDocs(snap.docs, {workouts:[], active:null, prefs:{upd:0}}).workouts.length, 1001);

  const w = {id:'a', name:'Pull day', pend:true};
  await t.doc('wa').set({v:1, kind:'w', upd:7, j:JSON.stringify(w, (k, v) => k === 'pend' ? undefined : v)});
  assert.deepEqual(plain(sb.calls[2].ops), [['upsert', {user_id:'u1', id:'wa', kind:'w', upd:7, j:{id:'a', name:'Pull day'}, updated_at:'NOW'}, {onConflict:'user_id,id'}]]);
  await t.doc('active').delete();
  assert.deepEqual(plain(sb.calls[3].ops), [['delete'], ['eq','user_id','u1'], ['eq','id','active']]);

  const broken = docsTable(fakeClient([], {message:'denied'}), 'u1');
  await assert.rejects(broken.get(), {message:'denied'});
  await assert.rejects(broken.doc('prefs').set({kind:'prefs', upd:1, j:'{}'}), {message:'denied'});
});

test('Sign-in errors read in plain words', () => {
  const {otpError} = app();
  assert.match(otpError({name:'AuthRetryableFetchError', message:'Load failed', status:0}), /No connection/);
  assert.match(otpError(new TypeError('Failed to fetch')), /No connection/);
  assert.match(otpError({code:'over_email_send_rate_limit', status:429, message:'Email rate limit exceeded'}), /Too many emails/);
  assert.match(otpError({code:'over_request_rate_limit', status:429, message:'Request rate limit reached'}), /Too many tries/);
  assert.match(otpError({code:'otp_expired', status:403, message:'Token has expired or is invalid'}), /wrong or has expired/);
  assert.match(otpError({code:'email_address_invalid', status:400, message:'Email address is invalid'}), /full email/);
  assert.equal(otpError({status:500, message:'boom'}), 'Something went wrong. Try again.');
});

/* The weekly review: proposals kept in prefs, checked again on the device. */
const RNOW = Date.now(), RDAY = 864e5;
const RWHY = 'Your last four workouts each ended by 30 minutes.';
const rworkout = (n, ex=[{k:'pullup', sets:[{d:true, t:'n', w:0, r:8}]}], gear='gym', minutes=45) =>
  ({id:'r'+n, rid:'pull', start:RNOW-n*RDAY-3e6, end:RNOW-n*RDAY, plan:{gear, minutes}, ex});
function reviewed(list, extra={}) {
  const a = app();
  a.S.workouts = [rworkout(9), rworkout(6), rworkout(3)].map(w => ({...w, plan:{gear:['gym','db','floor'][Math.floor(w.end) % 3], minutes:45}}));
  a.S.workouts.forEach((w, i) => { w.plan.gear = ['gym','db','floor'][i]; });  // no repeated setting for the detectors
  a.S.prefs.review = {on:true, at:RNOW-RDAY, list:list.map(p => ({at:RNOW-RDAY, why:RWHY, ...p})), ...extra};
  return a;
}

test('A weekly review proposal is offered in the slot with its reason and the kind’s question', () => {
  const a = reviewed([{op:'set_minutes', value:30}]);
  const p = a.adaptation();
  assert.deepEqual(plain(p), {key:'minutes:30', field:'minutes', value:30, before:45, via:'review', why:RWHY});
  assert.equal(a.adaptationText(p), RWHY);
  const card = a.learnCard();
  assert.match(card, /Your last four workouts each ended by 30 minutes\. <b>Should I plan around that\?<\/b>/);
  assert.match(card, /data-key="minutes:30"/);
  // Off, or nothing kept: the slot is as before.
  a.S.prefs.review.on = false;
  assert.equal(a.adaptation(), null);
  assert.equal(a.learnCard(), '');
});

test('On-device detectors come before the weekly review', () => {
  const a = reviewed([{op:'set_minutes', value:30}]);
  a.S.workouts = [9,6,3].map(n => rworkout(n, undefined, 'db'));
  assert.equal(a.adaptation().key, 'gear:db');
  assert.equal(a.adaptation().via, undefined);
  a.declineAdaptation(a.adaptation(), RNOW-8*RDAY);
  assert.equal(a.adaptation().key, 'minutes:30');
});

test('Every review op is checked against the current state', () => {
  const a = reviewed([]);
  const offer = r => a.reviewOffer({at:RNOW-RDAY, why:RWHY, ...r}, RNOW);
  assert.equal(offer({op:'set_minutes', value:25}), null);         // not a budget
  assert.equal(offer({op:'set_minutes', value:45}), null);         // already the usual
  assert.equal(offer({op:'set_minutes', value:'30'}), null);       // wrong type
  assert.equal(offer({op:'set_gear', value:'db'}).key, 'gear:db');
  assert.equal(offer({op:'set_gear', value:'gym'}), null);
  assert.equal(offer({op:'set_gear', value:'kettlebell'}), null);
  assert.equal(offer({op:'swap', routine:'pull', gear:'gym', from:'row', to:'dbrow'}).key, 'swap:pull-gym:row>dbrow');
  assert.equal(offer({op:'swap', routine:'pull', gear:'gym', from:'bench', to:'dbrow'}), null);   // from not in the routine
  assert.equal(offer({op:'swap', routine:'pull', gear:'gym', from:'row', to:'curl'}), null);      // to already in it
  assert.equal(offer({op:'swap', routine:'pull', gear:'floor', from:'prone', to:'row'}), null);   // needs a gym
  assert.equal(offer({op:'swap', routine:'pull', gear:'gym', from:'row', to:'nope'}), null);
  assert.equal(offer({op:'swap', routine:'chest', gear:'gym', from:'row', to:'dbrow'}), null);
  assert.deepEqual(plain(offer({op:'add_check', part:'knee', side:'left'}).value), {part:'knee', side:'left'});
  assert.equal(offer({op:'add_check', part:'lowerback', side:'left'}).key, 'check:lowerback:');
  assert.equal(offer({op:'add_ready', part:'neck'}), null);
  assert.equal(offer({op:'add_ready', part:'knee', side:'up'}), null);
  a.S.prefs.checks = [{part:'knee', side:null}];
  assert.equal(offer({op:'add_check', part:'knee'}), null);       // already on
  assert.equal(offer({op:'add_ready', part:'knee'}).field, 'ready');
  assert.equal(offer({op:'delete_everything'}), null);
  assert.equal(offer({op:'set_gear', value:'db', why:'See https://example.com now.'}), null);
  assert.equal(offer({op:'set_gear', value:'db', why:'<b>Great work!</b>'}), null);
  assert.equal(offer({op:'set_gear', value:'db', why:'x'.repeat(141)}), null);
});

test('The review never adds load after a reading of 4 or more', () => {
  const a = reviewed([]);
  const offer = r => a.reviewOffer({at:RNOW-RDAY, why:RWHY, ...r}, RNOW);
  a.S.prefs.defaults = {gear:'db', minutes:30};
  assert.equal(offer({op:'set_minutes', value:45}).key, 'minutes:45');
  a.S.workouts.push(rworkout(2, [{k:'squat', sets:[{d:true, t:'n', w:60, r:5, pain:5, part:'knee'}]}]));
  assert.equal(offer({op:'set_minutes', value:45}), null);
  assert.equal(offer({op:'set_minutes', value:0}), null);
  assert.equal(offer({op:'set_minutes', value:20}).key, 'minutes:20');  // shorter is fine
  assert.equal(offer({op:'set_gear', value:'gym'}), null);
  assert.equal(offer({op:'set_gear', value:'floor'}).key, 'gear:floor');
  assert.equal(offer({op:'swap', routine:'legs', gear:'db', from:'dbrdl', to:'air'}), null);  // loads the knee
  assert.equal(offer({op:'swap', routine:'legs', gear:'db', from:'dbsquat', to:'heel'}).key, 'swap:legs-db:dbsquat>heel');
  assert.equal(offer({op:'add_ready', part:'knee'}).key, 'ready:knee:');
  // A reading older than four weeks no longer counts.
  a.S.workouts.at(-1).end = RNOW - 30*RDAY;
  assert.equal(offer({op:'set_minutes', value:45}).key, 'minutes:45');
});

test('Declined, undone and pinned settings are not offered again by the review', () => {
  const a = reviewed([{op:'set_minutes', value:30}, {op:'add_check', part:'knee', side:'left'}]);
  a.declineAdaptation(a.adaptation(), RNOW-9*RDAY);
  assert.equal(a.adaptation().key, 'check:knee:left');
  a.declineAdaptation(a.adaptation(), RNOW-8*RDAY);
  assert.equal(a.adaptation(), null);
  // A check declined for one side stays declined for the other.
  a.S.prefs.review.list = [{op:'add_check', part:'knee', side:'right', why:RWHY, at:RNOW-RDAY}];
  assert.equal(a.adaptation(), null);
  // A pin on the setting stops the review too.
  const b = reviewed([{op:'set_gear', value:'db'}]);
  b.adopt(b.reviewOffer({op:'set_gear', value:'floor', why:RWHY, at:RNOW-RDAY}), RNOW-20*RDAY);
  b.changeOp('pin', b.learned()[0].id, RNOW-19*RDAY);
  assert.equal(b.adaptation(), null);
});

test('A review change is approved under the weekly budget, logged as the review’s, and undone exactly', () => {
  const a = reviewed([{op:'swap', routine:'pull', gear:'gym', from:'row', to:'dbrow'}, {op:'set_minutes', value:30}]);
  a.S.prefs.routines = {'pull-gym':[{k:'pullup',n:5},{k:'row',n:4},{k:'curl',n:2}]};
  const before = plain(a.S.prefs.routines);
  const p = a.adaptation(RNOW);
  assert.equal(p.key, 'swap:pull-gym:row>dbrow');
  a.adopt(p, RNOW);
  assert.deepEqual(plain(a.S.prefs.routines['pull-gym']), [{k:'pullup',n:5},{k:'dbrow',n:4},{k:'curl',n:2}]);
  const [c] = a.learned();
  assert.equal(c.via, 'review');
  assert.equal(c.why, RWHY);
  assert.equal(a.changeLog()[0].id, c.id);
  // One question a week, whoever asks it.
  assert.equal(a.adaptation(RNOW+RDAY), null);
  assert.equal(a.adaptation(RNOW+7*RDAY).key, 'minutes:30');
  assert.equal(a.changeOp('undo', c.id, RNOW+2*RDAY), true);
  assert.deepEqual(plain(a.S.prefs.routines), before);
  assert.equal(a.changeState(c), 'un');
  // An undo is a no: the same swap is not offered again.
  a.S.prefs.review.list = [{op:'swap', routine:'pull', gear:'gym', from:'row', to:'dbrow', why:RWHY, at:RNOW+3*RDAY}];
  assert.equal(a.adaptation(RNOW+10*RDAY), null);
});

test('Stale or no longer valid review proposals are dropped silently', () => {
  const a = reviewed([{op:'set_minutes', value:30, at:RNOW-15*RDAY}, {op:'set_gear', value:'gym'}, {op:'set_gear', value:'db'}]);
  assert.equal(a.adaptation().key, 'gear:db');
  assert.equal(a.reviewPrune(RNOW), true);
  assert.deepEqual(plain(a.S.prefs.review.list.map(p => p.value)), ['db']);
  assert.equal(a.reviewPrune(RNOW), false);
  assert.equal(a.reviewOffers(RNOW+14*RDAY).length, 0);
});

test('The review reply is kept field by field, and the call is due once a week when on', () => {
  const a = app();
  assert.equal(a.reviewDue(RNOW), false);
  a.reviewToggle();
  assert.equal(a.S.prefs.review.on, true);
  assert.equal(a.reviewDue(RNOW), true);
  a.S.active = {id:'x'};
  assert.equal(a.reviewDue(RNOW), false);
  a.S.active = null;
  const kept = a.reviewSave({at:RNOW-1000, proposals:[
    {op:'set_gear', value:'db', why:RWHY, extra:{html:'<b>'}},
    {op:'shell', cmd:'rm'},
    {op:'add_check', part:'knee', side:null, why:RWHY},
    {op:'set_minutes', value:30, why:RWHY}, {op:'set_minutes', value:20, why:RWHY}]}, RNOW);
  assert.deepEqual(plain(kept), [
    {at:RNOW-1000, op:'set_gear', value:'db', why:RWHY},
    {at:RNOW-1000, op:'add_check', part:'knee', why:RWHY},
    {at:RNOW-1000, op:'set_minutes', value:30, why:RWHY}]);
  assert.equal(a.S.prefs.review.at, RNOW);
  assert.equal(a.reviewDue(RNOW+6*RDAY), false);
  assert.equal(a.reviewDue(RNOW+7*RDAY), true);
  a.reviewToggle();
  assert.deepEqual(plain(a.S.prefs.review.list), []);
  assert.equal(a.reviewDue(RNOW+7*RDAY), false);
  assert.match(a.reviewRow(), /role="switch" aria-checked="false"/);
  assert.match(a.reviewRow(), /without your name or email\. It may suggest one change\./);
  assert.equal(a.reviewWhy('Two sentences. Here.'), null);
  assert.equal(a.reviewWhy('You logged 62.5 kg on three Mondays.'), 'You logged 62.5 kg on three Mondays.');
});

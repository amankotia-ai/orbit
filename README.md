# Genome

A workout tracker that fits a session to your time and equipment. Log sets, rest on the orb, and explore your training through the body map and strength charts.

**Open it:** https://amankotia-ai.github.io/orbit/

## Install on your phone

- **iPhone:** open the link in Safari, tap Share, then **Add to Home Screen**.
- **Android:** open the link in Chrome, then tap **Install app** (or the menu, then **Add to Home screen**).

Once installed it opens full screen and works offline.

## Plan a session

- On **Today**, tap **Start workout** to begin. To change the routine, time limit or equipment, open **Edit plan** in the session plan. The estimate includes two minutes for setup, one minute per exercise change, 45 seconds per set and the rest between sets.
- Tap an exercise to see the illustration, muscle groups, rest time and your last top set. Use **Swap** to replace the exercise.
- Open **Edit plan → Exercises & sets** to add, reorder or remove exercises and change set counts. Check **Save as my usual** to keep the full routine for that equipment, including sets left out of a shortened session. Tap **Apply changes** to confirm.
- Open **Training settings** to choose your usual time limit, equipment, units and appearance. Today's adjustments expire after you finish or on the next day. A workout in progress stays open.
- When your last three planned workouts share a time limit or equipment that differs from your usual, **Today** asks whether to plan around it. **Make it my usual** updates your usual session and can be undone from Today that day, or from **Training settings** later. **No thanks**, or an undo, means the same change is not offered again.

## Log a workout

- **Log set** saves the displayed numbers, starts rest and lines up your next set. Use **−** or **+** for small changes, or tap a number to type it. Bodyweight exercises show reps alone. The **…** menu lets you add weight, mark a warm-up or change units.
- During rest, **Undo** reopens the set you just saved. You can edit the next set while the timer runs. **Skip rest** returns to the illustration.
- Open **Up next** or **View workout** to switch exercises, edit earlier sets or adjust time left. **Restore all** brings back sets you put aside.
- Use the down arrow to minimize your workout. Tap **Resume** on Today to return. **Finish** saves only logged sets to your history.

The app follows your device’s reduced motion preference. The timer and set progress stay visible with animations off.

## Progress and checks

- Each exercise starts from your own last session. When every planned set was done at one weight and reached its reps, the plan adds the smallest step: 2.5 kg, or 5 lb in pounds. Bodyweight exercises add one rep. Otherwise the plan repeats. The plan row and the exercise say why, and you can still change any number.
- When an ache comes up in your notes or your first answers, **Today** offers a check. **Add the check** puts one 0 to 10 row on the rest screen after sets that load that part. A reading is optional and stays with the set.
- A reading of 4 or more holds the load. The rest of that workout suggests no more weight for exercises that load the part, and the next plan keeps the last weight and says so once. This rule is part of the app: undoing, pinning or redoing a change does not lift it.
- When a part reaches 4 or more in two of your last three workouts, **Today** offers a check before you train. Once added, it takes the slot over the session once a day. A reading of 4 or more holds today’s loads for that part. A lower one leaves the plan as it is.
- Every check appears in **Training settings → Changes**, with **Undo**, **Pin** and **Redo**.

## Review training

- After **Finish**, **Today** shows your latest workout until local midnight. Turn the body map or tap a muscle to see how many working sets used it. **View log** opens the full workout, including warm-ups. Use **Train** to start another session.
- **Today** summarizes the last seven days. Tap a recent workout to open its log.
- **Progress** shows recent records or top sets for the selected period. The strength chart tracks one exercise across all sessions.
- **History** lists workouts by month, newest first. Tap a workout to see its exercises or repeat the session. Each rep count is one set. Consecutive sets at the same weight share a line, with warm-ups listed separately.

## First run and what Genome knows

- On a phone with no saved workouts, Genome opens with four questions on one page: what you are training for, anything that aches, which days and time of day you train and for how long, and your equipment. Each answer folds into a card and the next question opens under it. **Skip** passes one question, and **Skip setup** passes them all. Session length and equipment become your usual session. Anyone with saved workouts goes straight to **Today**.
- **Training settings → What Genome knows** lists what is kept and where each item came from. Your goal, aches and training days can be edited or cleared there. Session length and equipment show whether they came from first run, from **Training settings** or from a change you approved on **Today**. Once you have saved four workouts, it also shows the days and time of day you usually train, read from your last twelve. These only display and never change the plan.
- After **Finish**, the recap on **Today** asks how hard the workout felt and, if you noted an ache, how it reads from 0 to 10. One tap each, both optional. Tap a choice again to clear it. The check-in can be changed until midnight and is saved with the workout.

## Your data

On the installed app and GitHub Pages, workouts and preferences stay in browser storage on this device. Charts show labeled sample history until your first workout. Only your own sets supply previous weights and reps. Use **Training settings → Back up** to save a copy as a file, and **Restore** to load it on another phone.

Signing in is optional. **Training settings → Sign in to sync** emails you a six-digit code, which you type into the app, so the home screen app keeps its own sign-in. Once signed in, your workouts, settings and what Genome knows are saved to your account and come back on any phone where you sign in. The phone still works with no signal and catches up the next time the app opens online. **Sign out** stops syncing and keeps everything on this device. If someone else signs in on a phone that holds data, Genome asks first, then replaces that phone’s data with theirs. Nothing from the previous person is uploaded to the new account.

## Weekly review

The weekly review is optional and off until you turn it on. Once signed in, **Training settings → Weekly review** shows the switch. When it is on, once a week after the app opens online, a summary of your last four weeks is sent to a language model through OpenRouter: dates, routines, equipment, time limits, sets, readings and check-ins, plus your goal, aches and days, your usual session, saved routines, checks and the change log. Your name, email and account id are not sent.

It may suggest one change at a time from a short list: a time limit, equipment, one exercise swapped in a routine, or a check after sets or before training. Each suggestion is checked against your data and the safety rules before it is shown, and never adds load after a reading of 4 or more. It waits behind anything Genome finds on the phone, under the same one question a week. It shows on **Today** with its reason and the same question and buttons as any other change. In **Changes** it is marked as from the weekly review and can be undone or pinned. Turning it off, or signing out, stops the calls and clears any suggestion not yet shown.

## How it is built

One HTML file with no build step, plus a web app manifest, icons, [exercise illustrations](exercises/prompts.md) and a small service worker (`sw.js`) that caches the app so it opens without signal. GitHub Pages serves the `main` branch as is.

There is one dependency: the Supabase client, copied unchanged into `vendor/supabase.js` (supabase-js 2.109.0, the UMD build from the npm package). The app loads it only when someone opens sign-in or already has a session, and the service worker caches it, so the app starts and logs workouts without it. Each signed-in person’s data is one row per workout, plus one for the running workout and one for settings, in a `docs` table that only they can read or write.

The weekly review runs in a Supabase Edge Function, `supabase/functions/weekly-review`, which keeps a record of each review in a `reviews` table that only its owner can read. Its setup is in [its README](supabase/functions/weekly-review/README.md).

Run the planner, workout and weekly review tests with `node --test tests/`. For local testing, run `python3 -m http.server 8765 --bind 127.0.0.1` and open [the local app](http://127.0.0.1:8765).

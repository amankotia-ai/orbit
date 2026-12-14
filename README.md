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

## Review training

- After **Finish**, **Today** shows your latest workout until local midnight. Turn the body map or tap a muscle to see how many working sets used it. **View log** opens the full workout, including warm-ups. Use **Train** to start another session.
- **Today** summarizes the last seven days. Tap a recent workout to open its log.
- **Progress** shows recent records or top sets for the selected period. The strength chart tracks one exercise across all sessions.
- **History** lists workouts by month, newest first. Tap a workout to see its exercises or repeat the session. Each rep count is one set. Consecutive sets at the same weight share a line, with warm-ups listed separately.

## Your data

On the installed app and GitHub Pages, workouts and preferences stay in browser storage on this device. Charts show labeled sample history until your first workout. Only your own sets supply previous weights and reps. Use **Training settings → Back up** to save a copy as a file, and **Restore** to load it on another phone.

## How it is built

One HTML file with no build step and no dependencies, plus a web app manifest, icons, [exercise illustrations](exercises/prompts.md) and a small service worker (`sw.js`) that caches the app so it opens without signal. GitHub Pages serves the `main` branch as is.

Run the planner and workout tests with `node --test tests/plan.test.cjs`. For local testing, run `python3 -m http.server 8765 --bind 127.0.0.1` and open [the local app](http://127.0.0.1:8765).

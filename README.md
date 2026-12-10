# Genome

A calm workout tracker for logging sets live at the gym. Rest on the orb, see last session's numbers as you lift, and read your training back as a body map, strength trends, session bars and month strips.

**Open it:** https://amankotia-ai.github.io/orbit/

## Install on your phone

- **iPhone:** open the link in Safari, tap Share, then **Add to Home Screen**.
- **Android:** open the link in Chrome, then tap **Install app** (or the menu, then **Add to Home screen**).

Once installed it opens full screen and works offline.

## Your data

Workouts are saved on your device only, in the browser storage for this site. Nothing is sent anywhere. Use **Back up** at the bottom of any page to save a copy as a file, and **Restore** to load it on another phone.

## How it is built

One HTML file with no build step and no dependencies, plus a web app manifest, icons, and a small service worker (`sw.js`) that caches the app so it opens without signal. GitHub Pages serves the `main` branch as is.

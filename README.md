# Family Game Night

Pass-the-phone party games for every age, built for family parties and holiday get-togethers. Works with **no internet**: once the page has loaded once, every game runs offline, and the app can be added to a phone or tablet home screen.

## What's inside

**Party games (everyone plays)**
- **Act It Out** — charades with 11 word packs (Kids' Pick, Animals, Actions, Christmas, Thanksgiving & Fall, New Year's & Winter, Movies & Shows, and more). Forehead mode or classic charades, 30 s to 2 min rounds, tap or tilt to score.
- **Draw & Guess** — one person sketches on the screen, everyone guesses. Easy / medium / hard words worth 1–3 points, plus a Holiday pack.
- **Trivia** — 8 packs, about 120 questions (Little Kids, Family Mix, Animals, Food, Christmas & Holidays, Movies & Music, Around the World, Science). Tap-to-answer or host-reads-aloud mode; team turns rotate automatically.
- **Would You Rather** — 60 family-friendly prompts with a tap tally for a show of hands.
- **Bingo** — 75-ball number caller or picture bingo for little ones, optional read-aloud, and printable cards (1–12 per sheet).

**Two-player classics**
- **Tic-Tac-Toe** — two players or against the phone (easy or clever).
- **Four in a Row** — two players or against the phone.
- **Memory Match** — 12/16/24 tiles, four emoji themes, 1–4 players.

**Party tools**
- **Spin the Wheel** — names or game titles on a wheel; who goes first?
- **Team Maker** — type names, shuffle into 2–8 teams, save them for scoring.
- **Scoreboard** — shared scores all evening; games award points to it; "Crown the winner" with confetti.
- **Timer** — big digits, quick presets, buzzer.
- **Dice & Coin** — roll up to four dice or flip a coin.

Settings (gear icon): sounds, background snow, light/dark look, reset everything.

## Stack

Plain HTML, CSS and vanilla JavaScript. No build step, no framework, no dependencies, no fonts to download. One page (`index.html`) with hash routing; each game is a small script that registers itself with `FGN.register(id, { title, render, destroy })` in `js/app.js`.

```
index.html              App shell and script list
manifest.webmanifest    Installable PWA metadata
sw.js                   Service worker: caches every file for offline use (bump CACHE when files change)
css/app.css             Design tokens and all components (light + dark)
js/app.js               Core: router, storage, teams, sounds, confetti, snow, settings, shared widgets
js/home.js              Home screen
js/data/words.js        Charades, drawing, memory, and bingo picture packs
js/data/trivia.js       Trivia packs (first answer is the correct one; the app shuffles)
js/data/wyr.js          Would You Rather prompts
js/games/*.js           Act It Out, Draw & Guess, Trivia, Would You Rather, Bingo, Tic-Tac-Toe, Four in a Row, Memory
js/tools/*.js           Spinner, Team Maker, Scoreboard, Timer, Dice & Coin
icons/                  SVG + PNG icons for the home screen
```

## Running locally

The service worker needs `http://` (not `file://`), so serve the folder:

```sh
cd ~/"Claude Code Projects/family-game-night"
python3 -m http.server 8080
# visit http://localhost:8080
```

To test on a phone on the same Wi-Fi, open `http://<your Mac's IP>:8080` instead (System Settings → Wi-Fi → Details shows the IP). Note that offline install and the tilt sensor need `https://` or `localhost`, so on a phone those two features only work once the app is deployed.

Opening `index.html` directly also works for playing; only the offline install is skipped.

## Installing on a phone

1. Open the app URL in Safari (iPhone/iPad) or Chrome (Android).
2. iPhone: Share → **Add to Home Screen**. Android: menu → **Install app** / **Add to Home screen**.
3. Open it once while online. From then on it works with no connection.

## Editing content

- **Words:** `js/data/words.js`. Add a pack to `actout` with `{ id, name, emoji, hint, words }` and it shows up as a chip.
- **Trivia:** `js/data/trivia.js`. Keep the correct answer first in each `a` array.
- **Would You Rather:** `js/data/wyr.js`, one `[A, B]` pair per line.
- **Bingo pictures / memory themes:** also in `words.js`.
- **Colors and sizes:** tokens at the top of `css/app.css`.

After changing any file, bump `CACHE` in `sw.js` (for example `fgn-v2`) so installed phones pick up the new version.

## Deploying

This project lives on its own, separate from the CM Designs website. The folder is fully static, so copy it as-is to any static host (Netlify, GitHub Pages, Cloudflare Pages, or a subfolder on an existing site). No build step is needed.

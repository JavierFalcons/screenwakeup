# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ScreenWakeUp is a static HTML website. The core app is one self-contained file; there is no package manager, no bundler, and no runtime dependencies. The only build tooling is a Python script that generates the translated SEO landing pages and the sitemap (see Commands).

## Commands

There is no test/lint suite. The single build step regenerates the non-English SEO landing pages and rewrites `sitemap.xml`:

```bash
python3 scripts/generate_landing_pages.py   # run from repo root
```

- Source of truth for landing-page copy is `scripts/landing_content.py` (`CONTENT[slug][lang]` dicts).
- The script writes `<lang>/<slug>/index.html` for the 6 non-English languages, injects an idempotent hreflang block into the hand-written English landing pages, and rebuilds `sitemap.xml`.
- It also puts the on/off button (`#swuTool`, words in `TOOL_TEXT`) into all 28 guides, the hand-written English ones included; what the button does lives in `/guide-tool.js`.
- It covers **only** the 4 landing slugs: `prevent-teams-away`, `caffeine-alternative`, `keep-screen-awake-iphone`, `prevent-zoom-idle`. It does **not** touch the main app pages (`index.html` or `<lang>/index.html`).

To preview locally, serve the directory (e.g. `python3 -m http.server`) and open `index.html` — nothing to compile.

## Architecture

**Single-file app pattern:** `index.html` (~3,200 lines) combines everything:
- Inline `<style>` block with CSS custom properties (design tokens) for dark/light theming
- Inline `<script>` block at the bottom with all application logic

The file changes often, so locate code by grepping for the function names below.

**Localization:** All UI strings live in a `const LANG = { en, es, pt, fr, de, ja, ru, it, ko, zh }` object. `setLang(l)` applies translations by updating DOM element text. The `<lang>/index.html` app copies (e.g. `/es/index.html`) are separate hand-maintained files for SEO with their own hreflang metadata — **not** auto-generated (the landing-page script does not touch them).

**Core features and where they live (all in `index.html`):**
- **Wake Lock** (`activate` / `deactivate`): `navigator.wakeLock.request('screen')` with a hidden `<video>` fallback (`mkSilentVideo`) for browsers without the WakeLock API; re-acquires the lock on `visibilitychange`.
- **Picture-in-Picture mini-window** (`togglePiP`, `pipWarmup`): a canvas-driven `<video>` streamed into an always-on-top PiP clock. Safari-critical detail: the PiP video must be created and warmed up **before** the click (on hover/focus), because calling `play()` inside the click handler consumes the user-activation Safari needs to open the window. Do not move video creation back into `togglePiP`.
- **Pomodoro** (`togglePomodoro` / `tickPom`): 25-min work / 5-min break timer.
- **Fullscreen clock** (`enterFullscreen` / `exitFullscreen`): Fullscreen API, updates a `<div>` with the current time.
- **Custom timer** (`applyCustomTimer`): sets `selectedMin` / `durationMs`, drives the progress bar; `0` means run indefinitely.
- **Audio chime** (`playChime`): in-browser `AudioContext` oscillator, played at timer expiry.

Honesty positioning: the site deliberately does **not** simulate mouse/keyboard input (browsers block it, and the copy says so). Do not add fake-activity / jiggler code — it contradicts the product's stated stance in the FAQ and translations.

**Theming:** `data-theme="dark|light"` attribute on `<html>`, set by a small script in `<head>` before first paint: it follows the system setting until the visitor clicks the theme button, which stores `swu-theme` (and the older `ka-theme`). A lone `ka-theme=light` is not a choice: older versions stored it for everybody. CSS variables in `:root` and `[data-theme="light"]` drive all colors.

**Install row** (`swu-install-js`, six full pages): offers the browser's own install prompt (Chrome/Edge) or the iPhone steps (Safari 18.4+), only after the tool has been turned on. `swu-pwa-lang` makes the installed app open in the language it was installed from.

**English home layout** (`swu-home-2027`, `swu-home-js`, root `index.html` only): one labelled power button; Focus timer, custom minutes and chime sit under "More options"; on phones the donation bar appears after the first use.

**Page grid** (`swu-grid-2027`, six full pages; a short version on the four light pages): on computers, 528 px tool + 32 px gutter + 360 px side column = 920 px, and the header and footer use the same two outer edges. The side column (`#swuSide`) holds the donation card and the comment box; both scroll with the page, never sticky, no entrance animation. Spaces are 8/16/24/32. The comment form is one column with visible labels (`feedbackMsgLabel`, `feedbackEmailLabel`), not placeholders. `swu-equal-2027`: title row across both columns, then the tool card and the side column share top and bottom (grid stretch; the comment field takes up the slack) and the donation card has its own color (`--don-*`). `fit()` only scales the tool column below 900 px.

**Analytics:** Google Analytics 4 (`G-WKJ8R82KQZ`) is active; events go through a `track()` helper. There is no ad code anywhere in the site and there must not be: the copy promises "no ads" in several places (index.html and the donation strings), so do not add ad scaffolding.

**Feedback form:** Posts to Formspree (`https://formspree.io/f/xlgqdzqj`) via `fetch` in the `feedbackForm` submit handler (present on the main page and every `<lang>/index.html`). Success is shown only on HTTP 200; failures show the localized `feedbackErr` message.

## Page inventory

- `index.html` — the app (English / x-default).
- `<lang>/index.html` — app translations, hand-maintained: full pages in es, pt, fr, de, ja; light pages in ru, it, ko, zh.
- `<slug>/index.html` and `<lang>/<slug>/index.html` — SEO landing pages for the 4 slugs; non-English ones are generated (see Commands) for es/pt/fr/de/ja/ru only — it/ko/zh have the app page but no landing pages.
- `about/`, `privacy/`, `terms/` — static content pages.

## Editing Translations

To add or change an app UI string: update **both** the `LANG` object in the root `index.html` **and** the matching `<lang>/index.html`. These are not auto-generated and must be kept in sync manually. To change landing-page copy, edit `scripts/landing_content.py` and re-run the generator.

## Deployment

Static files — deploy by uploading the directory contents to any static host (Netlify, Vercel, GitHub Pages, etc.). Run the landing-page generator first if landing copy or the page set changed.

Production is Cloudflare Pages deploying the repo root on every push to `main`, so tooling files (`CLAUDE.md`, `scripts/`, `.gitignore`) are served publicly too. `_headers` marks `/*.md` and `/scripts/*` as `noindex` and de-indexes the `*.pages.dev` mirror; keep those rules if the site is ever moved into a dedicated output folder (the proper fix, which needs the Pages build-output setting changed).

## Working economically in this repo (token budget)

The owner's token budget runs out fast on this project. Default to the cheap path:

- **Work solo.** No multi-agent workflows, fan-outs or "verification swarms" unless the owner explicitly asks for agents in that message. One careful pass with scripts plus local checks is enough for a static site.
- **Never read `index.html` or a `<lang>/index.html` whole** (`index.html` ~270 KB; each `<lang>/index.html` 55-180 KB). `grep -n` the anchor, then read ±40 lines. Same for `scripts/landing_content.py` (~195 KB).
- **Edit with anchored scripts**, not by hand: exact-string replacements that abort unless the anchor matches exactly once, applied to every copy at the same time. Verify with `node --check` on the extracted `<script>` blocks and `json.loads` on every JSON-LD block, then `python3 scripts/generate_landing_pages.py` if landings changed.
- **Analytics and Search Console:** extract only the table you need, never the full page text; report numbers in a short table with time-on-site included.
- **Reports stay short.** The audit, roadmap and past readings live in the owner's memory notes and the published audit page; do not regenerate them.
- **One task per session.** Long sessions re-pay their whole history on every turn; the memory notes carry the state between sessions.

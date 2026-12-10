# Henson Juang: The Spy Who GPU’d Me

An original corporate-noir browser game. Trace an unreleased chip codename at a San Francisco keynote in Case 01, **The Woman in the Leather Jacket**, or investigate an unpublished valuation at a private Singapore dinner in Case 02, **The Billion-Dollar Dinner**.

## Play

Serve the directory over HTTP so the browser can load the case modules:

```sh
python3 -m http.server 8080
```

Visit <http://localhost:8080>. No build, account, or internet connection is needed. **Case files** opens the six-case campaign and lists which investigations are playable. The Executive Phone holds the case journal, optional agenda, and hints. Use Tab/Shift+Tab to navigate, Enter or Space to activate controls, and Escape to close panels. Dialogue has a Next line button, Skip, and a log. Settings provide text scaling, high contrast, an unlimited optional agenda, a voice toggle, and voice volume. The browser saves a current run and a replay checkpoint per case.

All six cases include pre-rendered dialogue voices that play without an ElevenLabs account or internet connection. Read the [case authoring guide](cases/README.md) for the dialogue manifest and how to add cases or clips.

## Test

```sh
npm ci
npx playwright install chromium
npm test
```

Playwright is only for tests. Set `CHROME_EXECUTABLE` to the path of a system Chrome executable instead of installing Chromium. Set `GAME_URL` to test an already running site; otherwise the tests start their own local server. Set `SCREENSHOT_DIR` to save title and investigation screenshots.

## Deploy

In the repository’s **Settings → Pages**, set **Source** to **GitHub Actions**. The Pages workflow publishes the playable files on pushes to `main`; it can also be run manually. The Pages deployment job reports the public URL.

All characters, companies, and incidents portrayed here are fictional. Original SVG artwork; no external asset dependencies.

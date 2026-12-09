# Henson Juang: The Spy Who GPU’d Me

An original corporate-noir browser game. Play Case 02, **The Billion-Dollar Dinner**: investigate the leak of an unpublished valuation during a private investor dinner in Singapore.

## Play

Open `index.html` in a browser, or serve the directory (recommended for reliable autosaving):

```sh
python3 -m http.server 8080
```

Visit <http://localhost:8080>. No build, account, or internet connection is needed. The Executive Phone holds the case journal, an optional agenda, and three progressive hints. Use Tab/Shift+Tab to navigate, Enter or Space to activate controls, and Escape to close panels. Settings provide text scaling, high contrast, and an unlimited optional agenda. The current run and one replay checkpoint are stored in the browser.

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

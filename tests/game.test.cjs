const assert = require("node:assert/strict");
const { execFile, execFileSync } = require("node:child_process");
const { createServer } = require("node:net");
const { join } = require("node:path");
const { before, after, test } = require("node:test");
const { chromium } = require("playwright");

let browser, server;
let url = process.env.GAME_URL;
const executablePath = process.env.CHROME_EXECUTABLE;
const screenshots = process.env.SCREENSHOT_DIR;

before(async () => {
  if (!url) {
    const port = await new Promise((resolve, reject) => {
      const probe = createServer().once("error", reject).listen(0, "127.0.0.1", () => {
        const { port } = probe.address();
        probe.close(() => resolve(port));
      });
    });
    server = execFile("python3", ["-u", "-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: join(__dirname, "..") });
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.once("exit", code => reject(new Error(`Test server exited with code ${code}`)));
      server.stdout.once("data", resolve);
    });
    url = `http://127.0.0.1:${port}`;
  }
  browser = await chromium.launch({ executablePath });
});

after(async () => {
  try { await browser?.close(); } finally { server?.kill(); }
});

function action(page, name, value) {
  return page.locator(`button[data-action="${name}"]${value === undefined ? "" : `[data-value="${value}"]`}`);
}

async function play(run, viewport, activeCase = "02") {
  const page = await browser.newPage({ viewport: viewport || { width: 1440, height: 980 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.setDefaultTimeout(5000);
  try {
    if (activeCase) await page.addInitScript(id => {
      if (!localStorage.getItem("novidia-campaign-v1")) {
        localStorage.setItem("novidia-campaign-v1", JSON.stringify({ activeCase: id }));
      }
    }, activeCase);
    await page.goto(url);
    await run(page);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function shareDinner(page, approach, objective = "integrity") {
  await action(page, "start").press("Enter");
  await action(page, "objective", objective).click();
  assert.equal(await action(page, "objective", objective).getAttribute("aria-pressed"), "true");
  await action(page, "advance", "dinner").click();
  assert.equal(await action(page, "approach", approach).evaluate(el => el.getBoundingClientRect().top < innerHeight), true);
  await action(page, "approach", approach).click();
  assert.equal(await action(page, "collect", "E").evaluate(el => el.getBoundingClientRect().top < innerHeight), true);
}

async function inspect(page, clues) {
  await action(page, "advance", "office").click();
  for (const id of clues) await action(page, "collect", id).click();
}

async function toVerdict(page) {
  await action(page, "advance", "board").click();
  await action(page, "advance", "verdict").click();
}

async function finish(page, { suspect, evidence = [], response = "refer", method, motive, confidence }) {
  await page.selectOption("#suspect", suspect);
  if (suspect !== "defer") {
    await page.selectOption("#method", method ?? (suspect === "isabella" ? "disclosure" : "panel"));
    await page.selectOption("#motive", motive ?? (suspect === "isabella" ? "leverage" : "research"));
    await page.selectOption("#response", response);
    for (const [index, id] of evidence.entries()) await page.selectOption(`#proof-${index}`, id);
    if (confidence) await action(page, "confidence", confidence).click();
  }
  await action(page, "review").click();
  if (confidence) assert.match(await page.locator("dialog").textContent(), new RegExp(`Confidence: ${confidence}\\.`, "i"));
  await action(page, "submit").click();
}

test("Anika route proves the leak, saves progress and carries the ORCHID lead forward", async () => {
  await play(async page => {
    if (screenshots) await page.screenshot({ path: join(screenshots, "henson-title.png") });
    await shareDinner(page, "friendly");
    if (screenshots) await page.screenshot({ path: join(screenshots, "henson-dinner-playtest.png") });
    await action(page, "collect", "E").click();
    await action(page, "optional", "toast").click();
    assert.equal(await page.locator("#optional-result-toast").evaluate(el => el === document.activeElement), true);
    assert.match(await page.locator("#announce").textContent(), /thanks you/);
    await action(page, "advance", "office").click();
    for (const id of ["A", "B", "C", "F"]) {
      await page.keyboard.press("Tab");
      assert.equal(await action(page, "collect", id).evaluate(el => el === document.activeElement), true);
    }
    for (const id of ["A", "B", "C", "F"]) await action(page, "collect", id).click();
    if (screenshots) {
      await action(page, "dismiss").click();
      await page.screenshot({ path: join(screenshots, "henson-office.png") });
    }
    await page.reload();
    assert.equal(await page.locator("h1").textContent(), "Hotel office");
    assert.match(await page.locator(".notice").textContent(), /Back on the case.*Collected:.*Next question:/s);
    await action(page, "dismiss").click();
    await page.goBack();
    await page.getByRole("heading", { name: "The dinner", exact: true }).waitFor();
    await page.goForward();
    await page.getByRole("heading", { name: "Hotel office", exact: true }).waitFor();
    assert.match(await action(page, "collect", "A").textContent(), /✓/);
    await action(page, "advance", "verify").click();
    await action(page, "verify", "security").click();
    await action(page, "phone").click();
    await action(page, "tab", "messages").click();
    assert.match(await page.locator("dialog").textContent(), /Portal review.*Rival reply.*authenticated D independently/s);
    await action(page, "close").click();
    await action(page, "advance", "board").click();
    await page.selectOption("#pair-first", "A");
    await page.selectOption("#pair-second", "C");
    await action(page, "pair").click();
    assert.match(await page.locator(".links").textContent(), /Access established/);
    await page.selectOption("#pair-first", "E");
    await page.selectOption("#pair-second", "A");
    await action(page, "pair").click();
    assert.match(await page.locator(".notice").textContent(), /don’t independently support/);
    await action(page, "advance", "verdict").click();
    await page.selectOption("#suspect", "isabella");
    assert.equal(await page.locator('#proof-0 option[value="E"]').count(), 0);
    assert.ok(await action(page, "review").isDisabled());
    await page.selectOption("#method", "disclosure");
    await page.selectOption("#motive", "leverage");
    await page.selectOption("#response", "refer");
    await page.selectOption("#proof-0", "A");
    await page.selectOption("#proof-1", "A");
    assert.match(await page.locator(".proof-error").textContent(), /only fill one proof slot/);
    assert.ok(await action(page, "review").isDisabled());
    await page.selectOption("#proof-1", "C");
    assert.equal(await page.locator(".proof-error").count(), 0);
    await finish(page, { suspect: "isabella", evidence: ["A", "C", "D"], confidence: "likely" });
    assert.equal(await page.locator("h1").textContent(), "Disclosure confirmed");
    assert.match(await page.locator(".recap").textContent(), /ConfidenceLikely/);
    assert.match(await page.locator(".dialogue-stage").textContent(), /Isabella Vale.*I sold them your ceiling.*The handler paid me/s);
    assert.match(await page.locator(".metrics").textContent(), /78.*68.*1.*4 authenticated/s);
    assert.match(await page.locator(".teaser").textContent(), /The season continues/);
    await page.goBack();
    assert.equal(await page.locator("h1").textContent(), "Disclosure confirmed");
    await action(page, "replay").click();
    await action(page, "start", "replay").click();
    assert.equal(await page.locator("h1").textContent(), "The Billion-Dollar Dinner");
    await page.getByRole("button", { name: "Novidia case files home" }).click();
    await page.reload();
    await action(page, "archive").click();
    await action(page, "restore").click();
    assert.equal(await page.locator("h1").textContent(), "Disclosure confirmed");
    await action(page, "campaign").first().click();
    assert.match(await page.locator(".campaign-screen").textContent(), /IP security: 78\/100 · Reputation: 68\/100 · ORCHID leads: 1\/4/);
    assert.equal(await action(page, "open-case", "02").textContent(), "Open completed case");
  });
});

test("The board doesn’t confirm the rival delivery without its authenticated receipt", async () => {
  await play(async page => {
    assert.match(await page.locator(".title-strip").textContent(), /A private dinner\. Public stakes/);
    await shareDinner(page, "friendly");
    await action(page, "collect", "E").click();
    await inspect(page, ["A", "B", "C", "F"]);
    await action(page, "optional", "timeline").click();
    assert.match(await page.locator(".notice").textContent(), /H \/ Fact \/ 16:26.*Bid revision memo/s);
    assert.equal(await page.locator("#announce").textContent(), "Source collected: bid revision memo");
    await action(page, "advance", "verify").click();
    await action(page, "advance", "board").click();
    assert.equal(await page.locator('#pair-first option[value="D"]').count(), 0);
    await action(page, "phone").click();
    await action(page, "tab", "journal").click();
    assert.match(await page.locator("dialog").textContent(), /Find out whether the unpublished valuation reached the rival/);
    await action(page, "close").click();
    for (const [first, second] of [["A", "C"], ["B", "F"], ["E", "G"]]) {
      await page.selectOption("#pair-first", first);
      await page.selectOption("#pair-second", second);
      await action(page, "pair").click();
    }
    assert.match(await page.locator(".links").textContent(), /Access established.*Competing theory weakened.*Account tested/s);
    await action(page, "board-followup").click();
    assert.match(await page.locator(".dialogue-stage").textContent(), /Why did you say billion/);
    assert.match(await page.locator("#main").textContent(), /still missing a source for at least one link/);
    assert.doesNotMatch(await page.locator("#main").textContent(), /deliver(?:y|ed)|rival received|rival’s intake desk/i);

    await action(page, "jump", "verify").click();
    await action(page, "verify", "security").click();
    await action(page, "phone").click();
    assert.match(await page.locator("dialog").textContent(), /The rival received NOV-A/);
    await action(page, "close").click();
    await action(page, "advance", "board").click();
    assert.match(await page.locator("#main").textContent(), /sources to test all three links/);
    await page.selectOption("#pair-first", "A");
    await page.selectOption("#pair-second", "D");
    await action(page, "pair").click();
    assert.match(await page.locator(".links").textContent(), /the rival received the exact deal-room copy/);
    await page.selectOption("#pair-first", "B");
    await action(page, "pair").click();
    assert.match(await page.locator(".notice").textContent(), /Lena’s research draft was NOV-B, but the rival’s receipt names NOV-A/);
    await page.selectOption("#pair-first", "D");
    await page.selectOption("#pair-second", "H");
    await action(page, "pair").click();
    assert.match(await page.locator(".notice").textContent(), /revised its bid 15 minutes after receiving NOV-A.*doesn’t establish Isabella’s reason/);
  });
});

test("Correct citations cannot confirm a disclosure with an incompatible method or motive", async () => {
  for (const theory of [{ method: "guess" }, { motive: "innocent" }]) {
    await play(async page => {
      await shareDinner(page, "direct");
      await inspect(page, ["A", "C"]);
      await action(page, "advance", "verify").click();
      await action(page, "verify", "security").click();
      await toVerdict(page);
      await finish(page, { suspect: "isabella", evidence: ["A", "C", "D"], response: "public", ...theory });
      assert.equal(await page.locator("h1").textContent(), "Suspicion unproven");
      assert.match(await page.locator("#main").textContent(), /proposed method or motive/);
      assert.match(await page.locator(".metrics").textContent(), /62.*45.*0.*4 authenticated/s);
      assert.match(await page.locator(".recap").textContent(), /Earn the board’s trust · Not met/);
    });
  }
});

test("A substantiated public finding explains how counsel authenticates the ORCHID link", async () => {
  await play(async page => {
    await shareDinner(page, "direct");
    await inspect(page, ["A", "C"]);
    await action(page, "advance", "verify").click();
    await action(page, "verify", "security").click();
    await toVerdict(page);
    await finish(page, { suspect: "isabella", evidence: ["A", "C", "D"], response: "public", motive: "unknown" });
    assert.equal(await page.locator("h1").textContent(), "Disclosure confirmed");
    assert.match(await page.locator("#main").textContent(), /Counsel independently recovers and authenticates the handler correspondence.*ORCHID/s);
    assert.match(await page.locator("#main").textContent(), /Our ORCHID client has authorized payment/);
    assert.match(await page.locator(".metrics").textContent(), /78.*68.*1.*4 authenticated/s);
  });
});

test("A public accusation of Lena continues the story with security, reputation and trust costs", async () => {
  await play(async page => {
    await shareDinner(page, "skeptical");
    await action(page, "dialogue-next", "dinner-skeptical").click();
    assert.match(await page.locator(".dialogue-stage").textContent(), /I guessed from the wine list/);
    await action(page, "phone").click();
    await action(page, "tab", "journal").click();
    assert.match(await page.locator("dialog").textContent(), /Isabella says the number was a guess based on the dessert wine/);
    await action(page, "close").click();
    await action(page, "jump", "briefing").click();
    assert.match(await page.locator("#main").textContent(), /Earn the board’s trust · Locked/);
    assert.equal(await action(page, "objective", "discretion").count(), 0);
    await action(page, "advance", "dinner").click();
    await inspect(page, ["B", "F"]);
    await action(page, "advance", "verify").click();
    assert.ok(await action(page, "verify", "security").isDisabled());
    await toVerdict(page);
    await finish(page, { suspect: "lena", evidence: ["B", "F"], response: "public" });
    assert.equal(await page.locator("h1").textContent(), "The wrong conclusion");
    assert.match(await page.locator(".metrics").textContent(), /58.*45/s);
    assert.match(await page.locator(".trust").textContent(), /Lena Hostile \(-2\)/);
  });
});

test("Responses fit the selected conclusion and switching clears an incompatible draft response", async () => {
  await play(async page => {
    await shareDinner(page, "direct");
    await inspect(page, []);
    await action(page, "advance", "verify").click();
    await toVerdict(page);
    await page.selectOption("#suspect", "isabella");
    await page.selectOption("#response", "cooperate");
    await page.selectOption("#suspect", "lena");
    assert.deepEqual(await page.locator("#response option").evaluateAll(options => options.map(option => option.value)), ["", "refer", "contain", "public"]);
    await page.selectOption("#response", "public");
    await page.selectOption("#suspect", "coincidence");
    assert.deepEqual(await page.locator("#response option").evaluateAll(options => options.map(option => option.value)), ["", "refer", "contain"]);
    assert.equal(await page.inputValue("#response"), "");
    await page.selectOption("#suspect", "isabella");
    await page.selectOption("#response", "public");
    await page.selectOption("#suspect", "defer");
    assert.equal(await page.locator("#response").count(), 0);
    await page.selectOption("#suspect", "isabella");
    assert.equal(await page.inputValue("#response"), "");
  });
});

test("Interview corroborates access and transfer; a finding without Version A is still unproven", async () => {
  await play(async page => {
    await shareDinner(page, "direct");
    assert.doesNotMatch(await page.locator(".dialogue").textContent(), /compliance contact/i);
    await action(page, "followup").click();
    await action(page, "dialogue-next", "followup").click();
    assert.match(await page.locator(".dialogue-stage").textContent(), /compliance contact/i);
    await action(page, "ask-anika").click();
    assert.match(await page.locator(".dialogue-stage").textContent(), /Anika Rao.*identifying stamp/s);
    await inspect(page, []);
    await action(page, "advance", "verify").click();
    await action(page, "verify", "interview").click();
    assert.match(await page.locator(".notice").textContent(), /Authenticated rival receipt/);
    assert.match(await page.locator(".notice").textContent(), /Version A.*unique ID stamped on this copy/s);
    await action(page, "dialogue-skip", "verify-interview").click();
    await page.locator(".dialogue-log summary").click();
    assert.match(await page.locator(".dialogue-log ol").textContent(), /Panel organizer:.*Compliance officer:.*intake log/s);
    await action(page, "advance", "board").click();
    await page.selectOption("#pair-first", "C");
    await page.selectOption("#pair-second", "D");
    await action(page, "pair").click();
    assert.match(await page.locator(".links").textContent(), /Neither record identifies what valuation NOV-A contained/);
    await action(page, "advance", "verdict").click();
    await finish(page, { suspect: "isabella", evidence: ["C", "D"], response: "confront" });
    assert.equal(await page.locator("h1").textContent(), "Suspicion unproven");
    assert.match(await page.locator("#main").textContent(), /missing Version A linking NOV-A to the confidential \$47B valuation/);
    assert.match(await page.locator(".metrics").textContent(), /62.*60/s);
  });
});

test("Optional agenda, keyboard hints, mobile accessibility settings and a deferred verdict", async () => {
  await play(async page => {
    await shareDinner(page, "friendly", "discretion");
    await action(page, "optional", "toast").click();
    await action(page, "phone").press("Enter");
    await action(page, "tab", "hints").press("Enter");
    await action(page, "hint").press("Enter");
    assert.equal(await action(page, "hint").evaluate(el => el === document.activeElement), true);
    await page.waitForFunction(() => document.querySelector("#hint-announcement").textContent.includes("Location:"));
    await action(page, "hint").press("Enter");
    await action(page, "hint").press("Enter");
    assert.equal(await page.locator("dialog li").count(), 3);
    assert.ok(await action(page, "hint").isDisabled());
    await page.keyboard.press("Escape");
    await inspect(page, []);
    await action(page, "optional", "timeline").click();
    await action(page, "advance", "verify").click();
    await action(page, "optional", "checkin").click();
    assert.ok(await action(page, "optional", "counsel").isDisabled());
    await action(page, "settings").press("Enter");
    await page.selectOption("#scale", "150");
    await page.check("#access");
    await page.check("#contrast");
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("html").evaluate(el => el.style.fontSize), "150%");
    assert.match(await page.locator(".rail-agenda").textContent(), /Unlimited/);
    assert.equal(await page.locator("html").evaluate(el => el.scrollWidth <= el.clientWidth), true);
    await action(page, "optional", "counsel").click();
    assert.match(await page.locator(".optional").filter({ hasText: "Counsel advises" }).textContent(), /NO COST/);
    await toVerdict(page);
    await page.selectOption("#suspect", "isabella");
    await page.selectOption("#response", "public");
    await page.selectOption("#proof-0", "H");
    const selectedSource = page.locator(".source-summary");
    assert.match(await selectedSource.textContent(), /H · Bid revision memo/);
    assert.equal(await selectedSource.evaluate(el => el.scrollWidth <= el.clientWidth), true);
    if (screenshots) await selectedSource.screenshot({ path: join(screenshots, "henson-proof-150-playtest.png") });
    await finish(page, { suspect: "defer" });
    assert.equal(await page.locator("h1").textContent(), "Verdict deferred");
    assert.match(await page.locator("#main").textContent(), /In a later incident, a compliance reviewer authenticates the NOV-A delivery/);
    assert.match(await page.locator(".recap").textContent(), /Keep it discreet · Met/);
  }, { width: 390, height: 844 });
});

test("A deferred verdict acknowledges an already-authenticated delivery", async () => {
  await play(async page => {
    await shareDinner(page, "direct");
    await inspect(page, ["A", "C"]);
    await action(page, "advance", "verify").click();
    await action(page, "verify", "security").click();
    await toVerdict(page);
    await finish(page, { suspect: "defer" });
    assert.match(await page.locator("#main").textContent(), /keeps the authenticated NOV-A delivery receipt on file/);
    assert.doesNotMatch(await page.locator("#main").textContent(), /in a later incident/i);
  });
});

for (const [width, height] of [[320, 568], [667, 375], [740, 360], [844, 390]]) {
  test(`Phone layout keeps clues and controls usable at ${width}×${height}`, async () => {
    await play(async page => {
      const fits = async () => {
        const size = await page.locator("html").evaluate(el => [el.scrollWidth, el.clientWidth]);
        assert.ok(size[0] <= size[1], `Page width ${size[0]} exceeds viewport ${size[1]}`);
      };
      const targets = async selector => {
        const controls = await page.locator(selector).evaluateAll(els => els.map(el => {
          const { width, height } = el.getBoundingClientRect();
          return { name: el.id || el.textContent.trim(), width, height };
        }));
        assert.ok(controls.length, selector);
        for (const control of controls) assert.ok(control.width >= 44 && control.height >= 44, JSON.stringify(control));
      };
      const visibleValue = async id => {
        const picker = page.locator(`#${id}`).locator("..");
        const selected = await picker.locator("select").evaluate(el => el.selectedOptions[0].textContent);
        const display = picker.locator(".picker-value");
        assert.equal(await display.textContent(), selected);
        assert.ok(await display.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight));
      };
      await targets(".masthead button");
      await action(page, "settings").click();
      await targets("dialog .close, #scale, #contrast");
      await page.selectOption("#scale", "150");
      await visibleValue("scale");
      await fits();
      await action(page, "close").click();
      await fits();
      const start = action(page, "start");
      await start.evaluate(el => el.scrollIntoView({ block: "center" }));
      const button = await start.boundingBox();
      const stamp = await page.locator(".title-stamp").boundingBox();
      assert.ok(stamp.y >= button.y + button.height, "The title stamp must be below the start button");
      await page.mouse.click(button.x + button.width / 2, button.y + button.height / 2);
      await action(page, "objective", "integrity").click();
      await action(page, "advance", "dinner").click();
      await targets('[data-action="approach"]');
      await action(page, "phone").click();
      await targets(".phone-tabs button");
      await action(page, "close").click();
      await action(page, "approach", "direct").click();
      await inspect(page, []);
      await fits();
      if (width > height) assert.equal(await page.locator(".case-rail").evaluate(el => getComputedStyle(el).position), "static");
      const hotspots = page.locator(".hotspot");
      await targets(".hotspot");
      const boxes = await hotspots.evaluateAll(els => els.map(el => el.getBoundingClientRect().toJSON()));
      assert.equal(boxes.length, 4);
      for (const [i, a] of boxes.entries()) {
        for (const b of boxes.slice(i + 1)) assert.ok(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
      }
      await action(page, "collect", "A").click();
      assert.match(await page.locator(".notice").textContent(), /Term sheet · Version A/);
      await targets(".notice button");
      await action(page, "dismiss").click();
      await action(page, "collect", "F").click();
      await action(page, "dismiss").click();
      await action(page, "advance", "verify").click();
      await action(page, "advance", "board").click();
      await page.selectOption("#pair-first", "F");
      await visibleValue("pair-first");
      await fits();
      await action(page, "advance", "verdict").click();
      await page.selectOption("#suspect", "isabella");
      await page.selectOption("#method", "disclosure");
      await page.selectOption("#motive", "leverage");
      await page.selectOption("#proof-0", "F");
      for (const id of ["method", "motive", "proof-0"]) await visibleValue(id);
      await targets("#main select");
      await fits();
    }, { width, height });
  });
}

test("A two-clue discovery scrolls independently at large phone text sizes", async () => {
  await play(async page => {
    await action(page, "start").click();
    await action(page, "objective", "integrity").click();
    await action(page, "advance", "dinner").click();
    await action(page, "approach", "direct").click();
    await inspect(page, ["C"]);
    await action(page, "advance", "verify").click();
    await action(page, "settings").click();
    await page.selectOption("#scale", "150");
    await action(page, "close").click();
    await action(page, "verify", "security").click();
    const content = page.locator(".notice-content");
    const cards = content.locator(".evidence-card");
    assert.equal(await cards.count(), 2);
    assert.match(await cards.last().textContent(), /Term sheet · Version A/);
    assert.ok(await content.evaluate(el => el.scrollHeight > el.clientHeight));
    const before = await page.evaluate(() => scrollY);
    assert.ok(await page.evaluate(() => scrollY + innerHeight < document.documentElement.scrollHeight));
    const { x, y, width, height } = await content.boundingBox();
    await page.mouse.move(x + width / 3, y + height / 2);
    await page.mouse.wheel(0, 1000);
    await page.waitForFunction(() => {
      const el = document.querySelector(".notice-content");
      return el.scrollHeight - el.clientHeight - el.scrollTop <= 1;
    });
    await page.mouse.wheel(0, 1000);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await page.evaluate(() => scrollY), before);
    await action(page, "dismiss").click();
    assert.equal(await content.count(), 0);
  }, { width: 320, height: 568 });
});

test("Settings cannot save zero-sized text, and a legacy invalid size recovers on reload", async () => {
  await play(async page => {
    await page.evaluate(() => localStorage.setItem("novidia-case-02-v1", JSON.stringify({ settings: { scale: 0 } })));
    await page.reload();
    assert.equal(await page.locator("html").evaluate(el => el.style.fontSize), "100%");
    await action(page, "settings").click();
    assert.equal(await page.locator('#scale option[value=""]').count(), 0);
    assert.equal(await page.inputValue("#scale"), "100");
    await page.selectOption("#scale", "130");
    await page.reload();
    assert.equal(await page.locator("html").evaluate(el => el.style.fontSize), "130%");
  });
});

test("Campaign lists all six cases and restores the selected case’s progress", async () => {
  const { cases } = await import("../cases/registry.js");
  const playable = [...cases.values()].filter(entry => entry.load).length;
  await play(async page => {
    await action(page, "campaign").click();
    const files = page.locator(".campaign-cases li");
    assert.deepEqual(await files.locator("h3").allTextContents(), [
      "The Woman in the Leather Jacket", "The Billion-Dollar Dinner", "The Professor’s Paradox",
      "The Woman Who Knew Too Much", "The Summit of Secrets", "The Final Keynote",
    ]);
    for (const id of ["01", "02", "03", "04", "05", "06"]) assert.equal(await action(page, "open-case", id).count(), 1);
    assert.equal(await files.filter({ hasText: "Locked · Coming soon" }).count(), cases.size - playable);
    assert.equal(await action(page, "open-case").count(), playable);
    await action(page, "open-case", "02").click();
    await action(page, "objective", "connections").click();
    await action(page, "campaign").click();
    await page.reload();
    await action(page, "open-case", "02").click();
    assert.equal(await action(page, "objective", "connections").getAttribute("aria-pressed"), "true");
  });
});

async function openVenice(page) {
  await action(page, "campaign").click();
  await action(page, "open-case", "04").click();
  await action(page, "advance", "gala").click();
}

test("Case 04 stages the Venice investigation and authenticates the shared ORCHID intermediary", async () => {
  await play(async page => {
    await openVenice(page);
    const dialogue = page.locator(".dialogue");
    assert.match(await dialogue.locator(".dialogue-stage").textContent(), /Sofia Marin.*Marghera/s);
    const portrait = dialogue.locator(".character-art");
    assert.equal(await portrait.isVisible(), true);
    assert.equal(await portrait.locator("use").getAttribute("href"), "cases/case04-portraits.svg#sofia");
    await action(page, "dialogue-next", "gala").press("Enter");
    assert.match(await dialogue.locator(".dialogue-stage").textContent(), /Henson Juang.*sealed invitation/s);
    await page.reload();
    assert.match(await dialogue.locator(".dialogue-stage").textContent(), /sealed invitation/);
    await action(page, "dialogue-skip", "gala").click();
    await dialogue.getByText("Dialogue log").click();
    assert.match(await dialogue.locator("ol").innerText(), /Night Heron.*person it helps/s);
    await action(page, "collect", "E").click();
    await action(page, "advance", "archive").click();
    for (const id of ["A", "B", "C"]) await action(page, "collect", id).click();
    await action(page, "advance", "verify").click();
    await action(page, "verify-broker", "archive").click();
    assert.match(await dialogue.locator(".dialogue-stage").textContent(), /Lucia Bellini.*original receipt/s);
    await action(page, "advance", "board").click();
    await page.selectOption("#pair-first", "C");
    await page.selectOption("#pair-second", "E");
    await action(page, "pair").click();
    assert.match(await page.locator(".links").textContent(), /Neither copy names Marghera/);
    await page.selectOption("#pair-first", "B");
    await page.selectOption("#pair-second", "D");
    await action(page, "pair").click();
    assert.match(await page.locator(".links").textContent(), /sending it to the broker for a fee/);
    await action(page, "advance", "verdict").click();
    await page.selectOption("#suspect", "sofia");
    assert.equal(await page.locator('#proof-0 option[value="E"]').count(), 0);
    await finish(page, { suspect: "sofia", method: "transfer", motive: "payment", evidence: ["A", "B", "D"], response: "exchange" });
    assert.equal(await page.locator("h1").textContent(), "Supervised exchange");
    await action(page, "dialogue-skip", "exchange").click();
    assert.match(await dialogue.locator(".dialogue-stage").textContent(), /ORCHID intermediary paid you and Isabella Vale/);
    const completed = () => page.evaluate(() => JSON.parse(localStorage.getItem("novidia-campaign-v1")).completed["04"]);
    const firstResult = await completed();
    assert.equal(firstResult.security, 8);
    assert.equal(firstResult.trust.Sofia, 1);
    assert.equal(firstResult.orchid.length, 1);
    assert.match(firstResult.orchid[0], /ledger.*authenticated by Novidia counsel.*Sofia Marin and Isabella Vale/);
    await action(page, "replay").click();
    await action(page, "start", "replay").click();
    await action(page, "advance", "gala").click();
    await action(page, "advance", "archive").click();
    await action(page, "advance", "verify").click();
    await toVerdict(page);
    await finish(page, { suspect: "defer" });
    assert.equal(await page.locator("h1").textContent(), "Verdict deferred");
    assert.deepEqual(await completed(), firstResult);
  });
});

test("Case 04 requires the full evidence chain and keeps containment distinct from a debrief", async () => {
  for (const { evidence, title, trust, leads } of [
    { evidence: ["A", "B"], title: "Suspicion unproven", trust: -2, leads: 0 },
    { evidence: ["A", "B", "C"], title: "Suspicion unproven", trust: -2, leads: 0 },
    { evidence: ["A", "B", "D"], title: "Leak contained", trust: -1, leads: 1 },
  ]) {
    await play(async page => {
      await openVenice(page);
      await action(page, "advance", "archive").click();
      for (const id of ["A", "B", "C"]) await action(page, "collect", id).click();
      await action(page, "advance", "verify").click();
      await action(page, "verify-broker", "anika").click();
      assert.match(await page.locator(".dialogue-stage").textContent(), /broker says Sofia sent V-04/);
      await toVerdict(page);
      await page.selectOption("#suspect", "sofia");
      const proofSlots = page.getByRole("group", { name: /cite all three records to prove a paid transfer/i });
      assert.equal(await proofSlots.locator("#proof-2").evaluate(el => el.closest("label").firstChild.textContent), "Source 3");
      assert.match(await proofSlots.textContent(), /submit with two sources, but a paid transfer finding will remain unproven/);
      await finish(page, { suspect: "sofia", method: "transfer", motive: "unknown", evidence, response: "contain" });
      assert.equal(await page.locator("h1").textContent(), title);
      if (!leads) assert.match(await page.locator(".case-main").textContent(), /Missing citations: Authenticated broker message/);
      const result = await page.evaluate(() => JSON.parse(localStorage.getItem("novidia-campaign-v1")).completed["04"]);
      assert.equal(result.trust.Sofia, trust);
      assert.equal(result.orchid.length, leads);
    });
  }
});

test("Reopening the active case keeps progress when browser storage is blocked", async () => {
  await play(async page => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", { get() { throw new DOMException("Storage blocked", "SecurityError"); } });
    });
    await page.reload();
    await action(page, "campaign").click();
    await action(page, "open-case", "02").click();
    await action(page, "objective", "connections").click();
    await action(page, "advance", "dinner").click();
    await action(page, "campaign").click();
    await action(page, "open-case", "02").click();
    assert.equal(await page.locator("h1").textContent(), "The dinner");
    assert.match(await page.locator(".rail-agenda").textContent(), /Save unavailable/);
  }, undefined, null);
});

test("Switching cases keeps each investigation and replay checkpoint when storage is blocked", async () => {
  await play(async page => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", { get() { throw new DOMException("Storage blocked", "SecurityError"); } });
    });
    await page.reload();
    await openVenice(page);
    await action(page, "collect", "E").click();
    await action(page, "advance", "archive").click();
    await action(page, "collect", "A").click();
    await page.getByRole("button", { name: "Novidia case files home" }).click();
    await action(page, "replay").click();
    await action(page, "start", "replay").click();
    await action(page, "advance", "gala").click();
    await action(page, "campaign").click();
    await action(page, "open-case", "02").click();
    await action(page, "objective", "connections").click();
    await action(page, "advance", "dinner").click();
    await action(page, "campaign").click();
    await action(page, "open-case", "04").click();
    await page.getByRole("heading", { name: "Charity gala", exact: true }).waitFor();
    assert.equal(await action(page, "collect", "E").isEnabled(), true);
    await page.getByRole("button", { name: "Novidia case files home" }).click();
    await action(page, "archive").click();
    await action(page, "restore").click();
    assert.equal(await page.locator("h1").textContent(), "Auction archive");
    assert.equal(await action(page, "collect", "A").isDisabled(), true);
    await action(page, "campaign").click();
    await action(page, "open-case", "02").click();
    await page.getByRole("heading", { name: "The dinner", exact: true }).waitFor();
  }, undefined, null);
});

test("A campaign-only write failure does not cache a case over newer progress from another tab", async () => {
  await play(async page => {
    await page.evaluate(() => {
      const setItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        if (key === "novidia-campaign-v1") throw new DOMException("Campaign save blocked", "QuotaExceededError");
        return setItem.call(this, key, value);
      };
    });
    const caseState = () => page.evaluate(() => JSON.parse(localStorage.getItem("novidia-case-04-v1")).state);
    await openVenice(page);
    assert.equal((await caseState()).stage, "gala");
    assert.match(await page.locator(".rail-agenda").textContent(), /Save unavailable/);
    await action(page, "campaign").click();
    await action(page, "open-case", "02").click();
    await page.locator(".case-id strong").filter({ hasText: "CASE 02" }).waitFor();

    const [secondTab] = await Promise.all([
      page.waitForEvent("popup"),
      page.evaluate(target => { window.open(target); }, url),
    ]);
    try {
      await action(secondTab, "campaign").click();
      await action(secondTab, "open-case", "04").click();
      await action(secondTab, "advance", "archive").click();
      await action(secondTab, "collect", "A").click();
      const newer = await caseState();
      assert.equal(newer.stage, "archive");
      assert.ok(newer.evidence.includes("A"));

      await action(page, "campaign").click();
      await action(page, "open-case", "04").click();
      await page.locator(".case-id strong").filter({ hasText: "CASE 04" }).waitFor();
      const reopened = await caseState();
      assert.equal(reopened.stage, "archive");
      assert.ok(reopened.evidence.includes("A"));
      assert.equal(await action(page, "collect", "A").isDisabled(), true);
    } finally {
      await secondTab.close();
    }
  });
});

test("A stale tab save preserves another tab’s campaign credit and ORCHID lead", async () => {
  await play(async page => {
    await action(page, "campaign").click();
    await action(page, "open-case", "02").click();
    await action(page, "objective", "integrity").click();
    await action(page, "advance", "dinner").click();
    await action(page, "approach", "direct").click();
    const [secondTab] = await Promise.all([
      page.waitForEvent("popup"),
      page.evaluate(() => { window.open("about:blank"); }),
    ]);
    secondTab.setDefaultTimeout(5000);
    try {
      await secondTab.goto(url);
      await openVenice(secondTab);
      await action(secondTab, "advance", "archive").click();
      for (const id of ["A", "B"]) await action(secondTab, "collect", id).click();
      await action(secondTab, "advance", "verify").click();
      await action(secondTab, "verify-broker", "anika").click();
      await toVerdict(secondTab);
      await finish(secondTab, { suspect: "sofia", method: "transfer", motive: "payment", evidence: ["A", "B", "D"], response: "contain" });
      assert.equal(await secondTab.locator("h1").textContent(), "Leak contained");

      await action(page, "collect", "E").click();
      await page.reload();
      await action(page, "campaign").click();
      assert.match(await page.locator(".campaign-screen").textContent(), /IP security: 78\/100 · Reputation: 60\/100 · ORCHID leads: 1\/4/);
      assert.equal(await action(page, "open-case", "04").textContent(), "Open completed case");
      await action(page, "open-case", "02").click();
      await action(page, "advance", "office").click();
      await action(page, "advance", "verify").click();
      await toVerdict(page);
      await finish(page, { suspect: "defer" });
      const completed = await page.evaluate(() => JSON.parse(localStorage.getItem("novidia-campaign-v1")).completed);
      assert.deepEqual(Object.keys(completed).sort(), ["02", "04"]);
      assert.match(completed["04"].orchid[0], /V-04 payment ledger/);
    } finally {
      await secondTab.close();
    }
  });
});

test("A legacy Case 02 save resumes its active beat", async () => {
  await play(async page => {
    await action(page, "start").waitFor();
    await page.evaluate(async () => {
      const { default: episode } = await import(new URL("cases/case02.js", location.href));
      const state = episode.fresh({ security: 70, reputation: 60, trust: {}, orchid: [] });
      Object.assign(state, { stage: "office", unlocked: "office", evidence: ["A"] });
      localStorage.setItem("novidia-case-02-v1", JSON.stringify({ state, settings: { scale: 130 }, atTitle: false }));
    });
    await page.reload();
    await page.getByRole("heading", { name: "Hotel office", exact: true }).waitFor();
    assert.match(await action(page, "collect", "A").textContent(), /✓/);
    assert.equal(await page.locator("html").evaluate(el => el.style.fontSize), "130%");
  }, undefined, null);
});

test("All six cases play shipped voices and every dialogue MP3 is served", async () => {
  const manifest = JSON.parse(execFileSync(process.execPath, [join(__dirname, "../scripts/voice-manifest.mjs")], { encoding: "utf8" }));
  await play(async page => {
    const failedAudioResponses = [];
    page.on("response", response => {
      if (response.status() >= 400 && new URL(response.url()).pathname.includes("/audio/")) {
        failedAudioResponses.push(`${response.status()} ${response.url()}`);
      }
    });
    await page.addInitScript(() => {
      const BrowserAudio = window.Audio;
      window.voiceRequests = [];
      window.Audio = function(path) {
        const clip = new BrowserAudio(path);
        window.voiceRequests.push({ path, clip });
        return clip;
      };
    });
    await page.reload();
    await action(page, "settings").click();
    await page.check("#voice");
    await page.locator("#voice-volume").press("Home");
    for (let step = 0; step < 7; step++) await page.locator("#voice-volume").press("ArrowRight");
    assert.equal(await page.inputValue("#voice-volume"), "35");
    if (screenshots) await page.screenshot({ path: join(screenshots, "voice-settings.png") });
    await action(page, "close").click();
    await action(page, "campaign").click();
    const playableIds = await action(page, "open-case").evaluateAll(buttons => buttons.map(button => button.dataset.value));
    assert.deepEqual(playableIds, ["01", "02", "03", "04", "05", "06"]);
    for (const id of playableIds) {
      const paths = manifest.filter(line => line.case === id).slice(0, 2).map(line => line.audio);
      await action(page, "open-case", id).click();
      await page.locator(".dialogue-stage").waitFor();
      for (const [index, path] of paths.entries()) {
        if (index) await action(page, "dialogue-next").click();
        await page.waitForFunction(expected => {
          const current = window.voiceRequests.at(-1);
          return current?.path === expected && !current.clip.paused && current.clip.currentTime > 0;
        }, path);
        assert.equal(await page.evaluate(() => window.voiceRequests.at(-1).clip.volume), 0.35);
      }
      if (id === "06") {
        if (screenshots) await page.screenshot({ path: join(screenshots, "voice-case06-playing.png") });
        await action(page, "settings").click();
        assert.equal(await page.evaluate(() => window.voiceRequests.at(-1).clip.paused), true);
        await page.uncheck("#voice");
        await action(page, "close").click();
        await action(page, "dialogue-next").click();
        assert.match(await page.locator(".dialogue-stage").textContent(), /bring me a signed approval/);

        await action(page, "settings").click();
        await page.check("#voice");
        await page.locator("#voice-volume").press("Home");
        assert.equal(await page.inputValue("#voice-volume"), "0");
        await action(page, "close").click();
        await action(page, "jump", "briefing").click();
      }
      await action(page, "campaign").click();
      assert.equal(await page.evaluate(() => window.voiceRequests.at(-1).clip.paused), true);
    }
    assert.deepEqual(await page.evaluate(() => window.voiceRequests.map(({ path }) => path)),
      playableIds.flatMap(id => manifest.filter(line => line.case === id).slice(0, 2).map(line => line.audio)));

    const shipped = await page.evaluate(async () => (await import("./audio/clips.js")).default);
    assert.deepEqual(shipped, manifest.map(line => line.audio));
    for (const path of shipped) {
      const response = await page.request.get(new URL(path, url).href);
      assert.equal(response.status(), 200, path);
      assert.match(response.headers()["content-type"], /^audio\/mpeg\b/, path);
      assert.ok((await response.body()).length > 0, path);
      await response.dispose();
    }
    assert.deepEqual(failedAudioResponses, []);
  });
});

test("Dialogue advances by click, Enter, or Space and keeps a readable log if audio is missing", async () => {
  await play(async page => {
    await page.route("**/audio/clips.js", route => route.fulfill({
      contentType: "text/javascript",
      body: 'export default ["audio/case02/briefing-warning.mp3", "audio/case02/briefing-job.mp3"];',
    }));
    await page.addInitScript(() => {
      window.voices = [];
      window.Audio = class {
        constructor(path) { this.path = path; }
        pause() {}
        play() {
          window.voices.push({ path: this.path, volume: this.volume });
          return Promise.reject(new DOMException("Missing clip", "NotSupportedError"));
        }
      };
    });
    await page.reload();
    await action(page, "settings").click();
    await page.locator("#voice-volume").evaluate(el => {
      el.value = "35";
      el.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await action(page, "close").click();
    await action(page, "start").click();
    assert.match(await page.locator(".dialogue-stage").textContent(), /Anika Rao.*confidential purchase estimate/s);
    assert.match(await page.locator(".character-art use").getAttribute("href"), /#anika$/);
    await action(page, "dialogue-next", "briefing").press("Enter");
    assert.match(await page.locator("#announce").textContent(), /^Henson Juang:/);
    assert.deepEqual(await page.evaluate(() => voices.slice(0, 2)), [
      { path: "audio/case02/briefing-warning.mp3", volume: 0.35 },
      { path: "audio/case02/briefing-job.mp3", volume: 0.35 },
    ]);
    await page.reload();
    await page.locator(".dialogue-log summary").click();
    assert.equal(await page.locator(".dialogue-log li").count(), 2);
    await action(page, "settings").click();
    assert.equal(await page.inputValue("#voice-volume"), "35");
    await page.uncheck("#voice");
    await action(page, "close").click();
    await action(page, "objective", "integrity").click();
    await action(page, "advance", "dinner").click();
    await action(page, "approach", "direct").click();
    await action(page, "dialogue-next", "dinner-direct").press("Space");
    assert.match(await page.locator(".dialogue-stage").textContent(), /I guessed from the wine list/);
    await action(page, "dialogue-next", "dinner-direct").click();
    assert.match(await page.locator(".dialogue-stage").textContent(), /ask Anika/);
    await action(page, "followup").click();
    await action(page, "dialogue-skip", "followup").click();
    assert.match(await page.locator("#announce").textContent(), /Dialogue skipped/);
    await page.locator(".dialogue-log summary").click();
    assert.match(await page.locator(".dialogue-log li").nth(-2).textContent(), /Who can check what happened/);
    assert.match(await page.locator(".dialogue-log li").last().textContent(), /Ask the panel organizer/);
    assert.deepEqual(await page.evaluate(() => voices), []);
  });
});

test("The dinner log keeps all chosen conversations in order after reloading", async () => {
  await play(async page => {
    await shareDinner(page, "direct");
    await action(page, "ask-anika").click();
    await action(page, "followup").click();
    await action(page, "dialogue-next", "followup").click();
    await page.reload();
    await action(page, "dismiss").click();
    await page.locator(".dialogue-log summary").click();
    const log = await page.locator(".dialogue-log ol").textContent();
    assert.match(log, /Forty-seven billion seems a little ambitious.*I guessed from the wine list.*Isabella opened the copy marked NOV-A.*Ask the panel organizer/s);
    assert.doesNotMatch(log, /the bottle ought to come with a board seat/);
  });
});

test("The open dialogue log scrolls without pushing the speaker off a short landscape screen", async () => {
  await play(async page => {
    await action(page, "settings").click();
    await page.selectOption("#scale", "150");
    await action(page, "close").click();
    await action(page, "start").click();
    await action(page, "objective", "integrity").click();
    await action(page, "advance", "dinner").click();
    await action(page, "approach", "direct").click();
    await action(page, "dialogue-next", "dinner-direct").click();
    await page.locator(".dialogue-log summary").click();
    assert.ok(await page.locator(".dialogue").evaluate(el => el.getBoundingClientRect().height <= innerHeight));
    const log = page.locator(".dialogue-log ol");
    assert.ok(await log.evaluate(el => el.scrollHeight > el.clientHeight));
    await log.press("End");
    await page.waitForFunction(() => {
      const log = document.querySelector(".dialogue-log ol");
      return log.scrollHeight - log.clientHeight - log.scrollTop <= 1;
    });
  }, { width: 844, height: 390 });
});

test("Picking up a clue reads it in place without scrolling away", async () => {
  await play(async page => {
    await shareDinner(page, "direct");
    await inspect(page, []);
    const folder = action(page, "collect", "A");
    await folder.evaluate(el => el.scrollIntoView({ block: "center" }));
    const scroll = await page.evaluate(() => scrollY);
    assert.ok(scroll > 0);
    await folder.click();
    assert.equal(await page.evaluate(() => scrollY), scroll);
    assert.equal(await action(page, "dismiss").evaluate(el => el === document.activeElement), true);
    assert.match(await page.locator(".notice").textContent(), /Term sheet · Version A/);
    await action(page, "dismiss").click();
    assert.equal(await page.evaluate(() => scrollY), scroll);
  }, { width: 850, height: 620 });
});

test("The evidence board is available at briefing without bypassing the investigation", async () => {
  await play(async page => {
    await action(page, "start").click();
    await page.locator("nav").locator(action(page, "jump", "board")).click();
    assert.equal(await page.locator("h1").textContent(), "Evidence board");
    assert.match(await page.locator(".roster").textContent(), /Isabella Vale.*Dr. Lena Park/s);
    assert.equal(await action(page, "advance", "verdict").count(), 0);
    await page.getByRole("button", { name: "Return to investigation" }).click();
    assert.ok(await action(page, "advance", "dinner").isDisabled());
  });
});

async function openFinalKeynote(page, objective = "protect") {
  await action(page, "campaign").click();
  await action(page, "open-case", "06").click();
  await page.getByRole("heading", { level: 1, name: "The Final Keynote" }).waitFor();
  await action(page, "objective", objective).click();
}

async function investigateFinalKeynote(page, { approval = "A", interview = "private" } = {}) {
  await action(page, "collect", "H").click();
  await action(page, "advance", "rehearsal").click();
  await action(page, "interview", interview).click();
  await action(page, "collect", "B").click();
  await action(page, "optional", "rehearsal").click();
  await action(page, "advance", "command").click();
  for (const id of [approval, "C", "D", "E"]) await action(page, "collect", id).click();
  await action(page, "advance", "board").click();
}

test("The Final Keynote stages portraits and dialogue and corroborates the Tess red herring", async () => {
  await play(async page => {
    await page.evaluate(() => localStorage.setItem("novidia-campaign-v1", JSON.stringify({
      completed: {
        "02": { security: 0, reputation: 0, trust: {}, orchid: ["Intermediary · Verified handler records"] },
        "03": { security: 0, reputation: 0, trust: {}, orchid: ["Benchmark · Verified revision leak"] },
        "05": { security: 0, reputation: 0, trust: {}, orchid: ["Service account · Verified Geneva approval"] },
      },
    })));
    await page.reload();
    await openFinalKeynote(page);
    const stage = page.locator(".dialogue-stage");
    assert.equal(await stage.locator("use").getAttribute("href"), "cases/case06-portraits.svg#anika");
    assert.match(await stage.textContent(), /ORCHID.*publish the whole thing/s);
    if (screenshots) await page.screenshot({ path: join(screenshots, "case06-briefing.png") });
    await action(page, "dialogue-next", "briefing").press("Enter");
    assert.equal(await stage.locator("use").getAttribute("href"), "cases/case06-portraits.svg#henson");
    await page.reload();
    assert.match(await stage.textContent(), /Henson Juang.*hologram/s);

    await investigateFinalKeynote(page);
    await page.selectOption("#pair-first", "G");
    await page.selectOption("#pair-second", "B");
    await action(page, "pair").click();
    assert.match(await page.locator(".links").textContent(), /a rehearsal video was removed, not a design file/);
    await page.selectOption("#pair-first", "C");
    await page.selectOption("#pair-second", "D");
    await action(page, "pair").click();
    assert.match(await page.locator(".links").textContent(), /independent acknowledgment confirms/);
    await action(page, "phone").click();
    await action(page, "tab", "journal").click();
    assert.match(await page.locator("dialog").textContent(), /Broker payment ledger/);
    await action(page, "close").click();

    await action(page, "advance", "verdict").click();
    await finish(page, { suspect: "adrian", method: "export", motive: "licensing", response: "expose", evidence: ["A", "C", "D"] });
    assert.equal(await page.locator("h1").textContent(), "The Golden Parachute");
    assert.match(await page.locator(".lede").textContent(), /ORCHID partially contained/);
    assert.match(await page.locator(".metrics").textContent(), /AUTHENTICATED ORCHID TRAIL3 \/ 4/);
    assert.match(await page.locator("main").textContent(), /public-only keynote went ahead/);
    assert.match(await page.locator(".trust").textContent(), /Tess Receptive/);
  });
});

test("Independent escrow and earlier authenticated leads can dismantle ORCHID without paying out on replay", async () => {
  await play(async page => {
    const earlier = [
      "Intermediary · Isabella’s handler correspondence (verified by Novidia counsel)",
      "Broker payment · Venice ledger (verified by outside counsel)",
      "Service account · Geneva approval (verified by Anika)",
    ];
    await page.evaluate(leads => localStorage.setItem("novidia-campaign-v1", JSON.stringify({
      completed: Object.fromEntries(["02", "04", "05"].map((id, i) =>
        [id, { security: -3, reputation: 0, trust: {}, orchid: [leads[i]] }])),
    })), earlier);
    await page.reload();
    await openFinalKeynote(page, "cooperate");
    await investigateFinalKeynote(page, { approval: "F", interview: "formal" });
    await action(page, "advance", "verdict").click();
    await finish(page, { suspect: "adrian", method: "export", motive: "licensing", response: "cooperate", evidence: ["F", "C", "D"], confidence: "confident" });
    assert.equal(await page.locator("h1").textContent(), "The King of Chips");
    assert.match(await page.locator("main").textContent(), /ORCHID dismantled.*without promising immunity/s);
    if (screenshots) await page.screenshot({ path: join(screenshots, "case06-dismantled.png") });

    const savedCase = () => page.evaluate(() => JSON.parse(localStorage.getItem("novidia-case-06-v1")));
    const completion = () => page.evaluate(() => JSON.parse(localStorage.getItem("novidia-campaign-v1")).completed["06"]);
    const { state } = await savedCase();
    assert.deepEqual(state.campaign.orchid.slice(0, 3), earlier);
    assert.equal(state.campaign.security, 73);
    const first = await completion();
    assert.deepEqual(first.orchid, [state.campaign.orchid[3]]);
    assert.match(first.orchid[0], /^Executive approval.*verified/);

    await action(page, "replay").click();
    await action(page, "start", "replay").click();
    await action(page, "objective", "protect").click();
    await action(page, "advance", "rehearsal").click();
    await action(page, "advance", "command").click();
    await action(page, "advance", "board").click();
    await action(page, "advance", "verdict").click();
    await finish(page, { suspect: "defer" });
    assert.equal(await page.locator("h1").textContent(), "The Spy Who Got Away");
    assert.deepEqual(await completion(), first);
    const { state: replay, archive } = await savedCase();
    assert.deepEqual(replay.campaign.orchid, earlier);
    assert.equal(archive.outcome, "dismantled");
  });
});

test("A correct name without the intermediary receipt leaves ORCHID active", async () => {
  await play(async page => {
    await openFinalKeynote(page);
    await investigateFinalKeynote(page);
    await action(page, "advance", "verdict").click();
    await finish(page, { suspect: "adrian", method: "export", motive: "licensing", response: "refer", evidence: ["A", "C", "E"] });
    assert.equal(await page.locator("h1").textContent(), "The Spy Who Got Away");
    assert.match(await page.locator("main").textContent(), /didn’t establish the independent delivery acknowledgment/);
    const { state } = await page.evaluate(() => JSON.parse(localStorage.getItem("novidia-case-06-v1")));
    assert.deepEqual(state.campaign.orchid, []);
  });
});

test("A public accusation of Tess sends a low-reputation campaign to The Wrong Woman", async () => {
  await play(async page => {
    await page.evaluate(() => localStorage.setItem("novidia-campaign-v1", JSON.stringify({
      completed: { "02": { security: 0, reputation: -10, trust: {}, orchid: [] } },
    })));
    await page.reload();
    await openFinalKeynote(page);
    await investigateFinalKeynote(page, { interview: "formal" });
    await action(page, "advance", "verdict").click();
    await finish(page, { suspect: "tess", method: "production", motive: "embarrass", response: "expose", evidence: ["B", "G"] });
    assert.equal(await page.locator("h1").textContent(), "The Wrong Woman");
    assert.match(await page.locator("main").textContent(), /ORCHID still active.*withdrew the public accusation/s);
    assert.match(await page.locator(".trust").textContent(), /Tess Hostile/);
  });
});

async function openSummit(page) {
  await action(page, "campaign").click();
  await action(page, "open-case", "05").click();
  await page.getByRole("heading", { level: 1, name: "The Summit of Secrets", exact: true }).waitFor();
}

async function reachSummitRecords(page, approach = "private") {
  await action(page, "objective", "protect").click();
  await action(page, "advance", "corridor").click();
  await action(page, "interview", approach).click();
  await action(page, "advance", "records").click();
  await action(page, "collect", "A").click();
  await action(page, "collect", "C").click();
  await action(page, "advance", "verify").click();
}

test("Case 05 stages the summit dialogue and carries a verified Strategy lead forward only once", async () => {
  await play(async page => {
    await openSummit(page);
    assert.equal(await page.locator(".dialogue-line b").textContent(), "Anika Rao");
    await action(page, "dialogue-next", "briefing").press("Enter");
    assert.equal(await page.locator(".dialogue-line b").textContent(), "Henson Juang");
    await action(page, "objective", "protect").click();
    await action(page, "advance", "corridor").click();
    assert.equal(await page.locator(".dialogue-line b").textContent(), "Clara Weiss");
    const portrait = page.locator(".character-art use");
    assert.equal(await portrait.getAttribute("href"), "cases/case05-portraits.svg#clara");
    await page.waitForFunction(() => document.querySelector(".character-art use").getBBox().width > 0);
    await action(page, "interview", "private").click();
    await action(page, "dialogue-next", "corridor-private").click();
    await page.reload();
    assert.match(await page.locator(".dialogue-line blockquote").textContent(), /I’m an intelligence liaison/);
    assert.match(await page.locator(".notice").textContent(), /Clara has explained her access\. Check the official distribution manifest/);
    await page.getByText("Dialogue log", { exact: true }).click();
    assert.match(await page.locator(".dialogue-log ol").textContent(), /Which one sent you.*I’m an intelligence liaison/s);
    await action(page, "optional", "privacy").click();
    await action(page, "advance", "records").click();
    await action(page, "collect", "A").click();
    await action(page, "collect", "C").click();
    await action(page, "advance", "verify").click();
    await action(page, "verify", "liaison").click();
    assert.match(await page.locator(".notice").textContent(), /Validated liaison authorization.*Authenticated transfer record/s);
    const notice = await page.locator(".notice").boundingBox();
    const dialogue = await page.locator(".dialogue-stage").boundingBox();
    assert.ok(notice.y + notice.height <= dialogue.y, "Verification notice must sit above Clara’s dialogue");
    await action(page, "advance", "board").click();
    await page.selectOption("#pair-first", "D");
    await page.selectOption("#pair-second", "C");
    await action(page, "pair").click();
    assert.match(await page.locator(".notice").textContent(), /matches the copy the ORCHID service account delivered/);
    await action(page, "advance", "verdict").click();
    await finish(page, { suspect: "orchid", method: "transfer", motive: "unknown", response: "cooperate", evidence: ["B", "C", "D"], confidence: "likely" });
    assert.equal(await page.locator("h1").textContent(), "The transfer traced");
    assert.match(await page.getByRole("listitem").textContent(), /ORCHID approval signed by Novidia Strategy/);
    const firstResult = () => page.evaluate(() => JSON.parse(localStorage.getItem("novidia-campaign-v1")).completed["05"]);
    const completed = await firstResult();
    assert.equal(completed.security, 8);
    assert.equal(completed.trust.Clara, 2);
    assert.equal(completed.orchid.length, 1);
    await action(page, "replay").click();
    await action(page, "start", "replay").click();
    assert.match(await page.locator(".section .note").textContent(), /Authenticated ORCHID leads: 0/);
    await reachSummitRecords(page, "direct");
    await toVerdict(page);
    await finish(page, { suspect: "defer" });
    assert.equal(await page.locator("h1").textContent(), "Finding deferred");
    assert.deepEqual(await firstResult(), completed);
    await page.getByRole("button", { name: "Return to title", exact: true }).click();
    assert.match(await page.locator(".title-strip").textContent(), /GENEVA.*A restricted memo/);
    const background = () => page.locator(".title-hero").evaluate(el => getComputedStyle(el).backgroundImage);
    assert.match(await background(), /cases\/case05-geneva\.svg/);
    await action(page, "campaign").click();
    await action(page, "open-case", "02").click();
    await page.getByRole("heading", { level: 1, name: "The Billion-Dollar Dinner", exact: true }).waitFor();
    const start = await page.evaluate(() => JSON.parse(localStorage.getItem("novidia-case-02-v1")).state.campaignStart);
    assert.deepEqual(start.orchid, completed.orchid);
    await page.getByRole("button", { name: "Novidia case files home" }).click();
    assert.match(await background(), /\/skyline\.svg/);
  });
});

test("Case 05 does not authenticate the ORCHID lead from incomplete citations", async () => {
  await play(async page => {
    await openSummit(page);
    await reachSummitRecords(page);
    await action(page, "verify", "counsel").click();
    await toVerdict(page);
    await page.selectOption("#suspect", "orchid");
    assert.equal(await page.getByLabel("Source 3 (required for a confirmed finding)").count(), 1);
    await finish(page, { suspect: "orchid", method: "transfer", motive: "broker", response: "restrict", evidence: ["B", "C"] });
    assert.equal(await page.locator("h1").textContent(), "The account is not proven");
    assert.match(await page.locator(".section").textContent(), /Missing citations: Authenticated transfer record/);
    assert.match(await page.locator(".section").textContent(), /No authenticated ORCHID leads on file/);
  });
});

test("Case 05 penalizes publicly accusing Clara even when she knew the memo", async () => {
  await play(async page => {
    await openSummit(page);
    await reachSummitRecords(page, "direct");
    await action(page, "advance", "board").click();
    await page.selectOption("#pair-first", "A");
    await page.selectOption("#pair-second", "C");
    const pair = action(page, "pair");
    await pair.scrollIntoViewIfNeeded();
    assert.ok(await page.locator(".case-banner").evaluate(el => el.getBoundingClientRect().bottom < 0));
    await pair.click();
    const notice = page.getByRole("region", { name: "Latest update" });
    assert.match(await notice.textContent(), /The leaked fingerprint belongs to Novidia Strategy/);
    assert.ok(await notice.evaluate(el => {
      const { top, bottom } = el.getBoundingClientRect();
      return top >= 0 && bottom <= innerHeight;
    }), "The connection result must be visible in the phone viewport");
    await action(page, "advance", "verdict").click();
    await finish(page, { suspect: "clara", method: "liaison", motive: "government", response: "public", evidence: ["A", "E"] });
    assert.equal(await page.locator("h1").textContent(), "The wrong target");
    assert.match(await page.locator(".dialogue-line blockquote").textContent(), /exposed my role/);
    const { campaign } = await page.evaluate(() => JSON.parse(localStorage.getItem("novidia-case-05-v1")).state);
    assert.equal(campaign.reputation, 45);
    assert.equal(campaign.security, 58);
    assert.equal(campaign.trust.Clara, -2);
    assert.deepEqual(campaign.orchid, []);
  }, { width: 390, height: 844 });
});

async function openZurich(page, objective = "credit") {
  await action(page, "campaign").click();
  await action(page, "open-case", "03").click();
  await action(page, "objective", objective).click();
  await action(page, "advance", "reception").click();
}

async function readZurichSave(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem("novidia-case-03-v1")).state);
}

async function inspectZurich(page, clues) {
  await action(page, "advance", "institute").click();
  for (const id of clues) await action(page, "collect", id).click();
}

test("Zurich portraits and voice cues lead to an independently verified credit correction", async () => {
  await play(async page => {
    await page.route("**/audio/clips.js", route => route.fulfill({
      contentType: "text/javascript",
      body: 'export default ["audio/case03/reception-introduction.mp3", "audio/case03/reception-result.mp3"];',
    }));
    await page.addInitScript(() => {
      window.voices = [];
      window.Audio = class {
        constructor(path) { this.path = path; }
        pause() {}
        play() {
          window.voices.push(this.path);
          return Promise.reject(new DOMException("Missing clip", "NotSupportedError"));
        }
      };
    });
    await page.reload();
    await openZurich(page);
    assert.equal(await page.locator(".dialogue-stage b").textContent(), "Clara Weiss");
    assert.equal(await page.locator(".character-art use").getAttribute("href"), "cases/case03-portraits.svg#clara");
    await action(page, "dialogue-next", "reception").press("Enter");
    assert.equal(await page.locator(".dialogue-stage b").textContent(), "Dr. Lena Park");
    assert.equal(await page.locator(".character-art use").getAttribute("href"), "cases/case03-portraits.svg#lena");
    assert.deepEqual(await page.evaluate(() => voices.slice(-2)), [
      "audio/case03/reception-introduction.mp3", "audio/case03/reception-result.mp3",
    ]);
    await action(page, "approach", "respectful").click();
    await action(page, "dialogue-skip", "reception-respectful").click();
    await page.getByText("Dialogue log", { exact: true }).click();
    assert.match(await page.locator(".dialogue-log ol").textContent(), /Clara Weiss.*Novidia’s research director.*mistakes included/s);
    await action(page, "optional", "invitation").click();
    await inspectZurich(page, ["A", "C"]);
    await action(page, "optional", "consent").click();
    await action(page, "optional", "audit").click();
    await action(page, "advance", "board").click();
    await page.selectOption("#pair-first", "C");
    await page.selectOption("#pair-second", "E");
    await action(page, "pair").click();
    await action(page, "briefing-followup").click();
    await action(page, "dialogue-next", "board-invitation").click();
    assert.match(await page.locator(".dialogue-stage").textContent(), /Clara Weiss.*ground rules/s);
    await action(page, "advance", "verify").click();
    assert.ok(await action(page, "optional", "counsel").isDisabled());
    await action(page, "verify", "university").click();
    assert.match(await page.locator(".notice").textContent(), /Corroborating university archive/);
    assert.equal(await page.locator(".character-art use").getAttribute("href"), "cases/case03-portraits.svg#eva");
    await page.reload();
    assert.match(await page.locator(".notice").textContent(), /Back on the case.*authenticate the dates/s);
    await action(page, "jump", "board").filter({ hasText: "Return to the evidence board" }).click();
    await page.selectOption("#pair-first", "D");
    await page.selectOption("#pair-second", "C");
    await action(page, "pair").click();
    assert.match(await page.locator(".links").textContent(), /before Novidia’s first run|before Novidia's first run/);
    await action(page, "advance", "verify").click();
    await action(page, "advance", "verdict").click();
    await finish(page, { suspect: "independent", method: "public", evidence: ["A", "C", "D"], response: "credit", confidence: "confident" });
    assert.equal(await page.locator("h1").textContent(), "Independent research confirmed");
    assert.match(await page.locator(".dialogue-stage").textContent(), /ORCHID document.*revision/s);
    const { outcome, campaign } = await readZurichSave(page);
    assert.equal(outcome, "confirmed");
    assert.equal(campaign.reputation, 68);
    assert.equal(campaign.trust.Lena, 2);
    assert.deepEqual(campaign.orchid, []);
  });
});

for (const [response, reputation, consequence] of [
  ["collaborate", 65, /Lena agrees to discuss a joint replication/],
  ["bury", 52, /Researchers lose confidence/],
]) {
  test(`Zurich can substantiate the notebook route and choose to ${response}`, async () => {
    await play(async page => {
      await openZurich(page, "collaborate");
      await action(page, "approach", "direct").click();
      await inspectZurich(page, ["B", "C"]);
      await action(page, "advance", "board").click();
      await action(page, "advance", "verify").click();
      await action(page, "verify", "security").click();
      assert.equal(await page.locator(".dialogue-stage b").textContent(), "Anika Rao");
      await action(page, "advance", "verdict").click();
      await finish(page, { suspect: "independent", method: "public", evidence: ["B", "C", "D"], response });
      assert.equal(await page.locator("h1").textContent(), "Independent research confirmed");
      assert.match(await page.locator("#main").textContent(), consequence);
      assert.equal((await readZurichSave(page)).campaign.reputation, reputation);
    });
  });
}

for (const [verdict, title, reputation] of [
  [{ suspect: "independent", method: "public", evidence: ["A", "C"], response: "credit" }, "Finding not substantiated", 60],
  [{ suspect: "lena", method: "copied", motive: "state", evidence: ["A", "C"], response: "public" }, "The wrong conclusion", 45],
  [{ suspect: "defer" }, "Verdict deferred", 60],
]) {
  test(`Zurich distinguishes ${title.toLowerCase()} from a supported finding`, async () => {
    await play(async page => {
      await openZurich(page);
      await action(page, "approach", "direct").click();
      await inspectZurich(page, ["A", "C"]);
      await action(page, "advance", "board").click();
      await action(page, "advance", "verify").click();
      await action(page, "advance", "verdict").click();
      await finish(page, verdict);
      assert.equal(await page.locator("h1").textContent(), title);
      const { campaign } = await readZurichSave(page);
      assert.equal(campaign.reputation, reputation);
      if (verdict.suspect === "lena") assert.equal(campaign.trust.Lena, -2);
      assert.match(await page.locator("#main").textContent(), /does not identify a sender/);
    });
  });
}

async function investigateCaption(page, route) {
  if (await action(page, "start", "").isVisible()) await action(page, "start", "").click();
  await action(page, "objective", "candor").click();
  await action(page, "advance", "afterparty").click();
  await action(page, "approach", "private").click();
  await action(page, "dialogue-next", "maya-private").click();
  assert.match(await page.locator(".dialogue-stage").textContent(), /Maya Voss.*sponsor’s captions/s);
  assert.equal(await page.locator(".character-art use").getAttribute("href"), "cases/case01-portraits.svg#maya");
  if (screenshots && route === "sponsor") await page.screenshot({ path: join(screenshots, "case01-maya.png"), fullPage: true });
  await action(page, "collect", "C").click();
  await action(page, "collect", "E").click();
  await action(page, "advance", "rehearsal").click();
  if (route === "sponsor") {
    await action(page, "collect", "A").click();
    await action(page, "collect", "B").click();
  }
  await action(page, "advance", "board").click();
  if (route === "sponsor") {
    await page.selectOption("#pair-first", "C");
    await page.selectOption("#pair-second", "B");
    await action(page, "pair").click();
    assert.match(await page.locator(".links").textContent(), /public twelve minutes before Maya’s request/);
  }
  await action(page, "advance", "verify").click();
  await action(page, "verify", route).click();
  assert.match(await page.locator(".notice").textContent(), /Design-room access log/);
  await action(page, "advance", "verdict").click();
}

async function captionFinding(page, { response, source, proof }) {
  await page.selectOption("#suspect", "exposure");
  await page.selectOption("#method", "captions");
  await page.selectOption("#motive", "accident");
  await page.selectOption("#response", response);
  for (const [index, id] of proof.entries()) await page.selectOption(`#proof-${index}`, id);
  assert.ok(await action(page, "review").isDisabled());
  await action(page, "source-choice", source).click();
}

test("Case 01 proves accidental caption exposure, protects Maya and carries consequences into Case 02", async () => {
  await play(async page => {
    assert.match(await page.locator(".title-strip").textContent(), /SAN FRANCISCO.*unreleased codename/);
    if (screenshots) await page.screenshot({ path: join(screenshots, "case01-title.png") });
    await investigateCaption(page, "sponsor");
    await captionFinding(page, { response: "acknowledge", source: "protect", proof: ["B", "C", "D"] });
    if (screenshots) await page.screenshot({ path: join(screenshots, "case01-verdict.png"), fullPage: true });
    await page.reload();
    await page.locator(".recap-title").waitFor();
    assert.equal(await page.inputValue("#proof-2"), "D");
    assert.equal(await action(page, "source-choice", "protect").getAttribute("aria-pressed"), "true");
    await action(page, "review").click();
    assert.match(await page.locator("dialog").textContent(), /Acknowledge the leak publicly/);
    await action(page, "submit").click();
    assert.equal(await page.locator("h1").textContent(), "Caption leak confirmed");
    assert.match(await page.locator(".dialogue-stage").textContent(), /no evidence she stole a design/);
    assert.match(await page.locator(".metrics").textContent(), /78 \/ 100.*68 \/ 100.*\+1/s);
    assert.match(await page.locator(".teaser").textContent(), /UNVERIFIED.*ORCHID.*Authenticated campaign links: 0/s);
    await action(page, "replay").click();
    await action(page, "start", "replay").click();
    assert.equal(await page.locator("h1").textContent(), "The Woman in the Leather Jacket");
    await action(page, "title").click();
    await action(page, "archive").click();
    await action(page, "restore").click();
    assert.equal(await page.locator("h1").textContent(), "Caption leak confirmed");
    await action(page, "campaign").first().click();
    await action(page, "open-case", "02").click();
    await page.getByRole("heading", { name: "The Billion-Dollar Dinner", exact: true, level: 1 }).waitFor();
    assert.match(await page.locator("#main").textContent(), /security is 78\/100 and its reputation is 68\/100/);
  }, undefined, null);
});

test("Case 01 distinguishes a quiet correction from a finding without the access log", async () => {
  await play(async page => {
    await investigateCaption(page, "security");
    await captionFinding(page, { response: "quiet", source: "demand", proof: ["B", "C", "E"] });
    await action(page, "review").click();
    await action(page, "submit").click();
    assert.equal(await page.locator("h1").textContent(), "Finding not supported");
    assert.match(await page.locator(".metrics").textContent(), /66 \/ 100.*60 \/ 100.*-1/s);
    await action(page, "replay").click();
    await action(page, "start", "replay").click();
    await investigateCaption(page, "security");
    await captionFinding(page, { response: "quiet", source: "demand", proof: ["B", "C", "D"] });
    await action(page, "review").click();
    await action(page, "submit").click();
    assert.equal(await page.locator("h1").textContent(), "Caption leak confirmed");
    assert.match(await page.locator("#main").textContent(), /Tess removes the preview.*Maya refuses to name a source/s);
    assert.match(await page.locator(".metrics").textContent(), /78 \/ 100.*60 \/ 100.*-1/s);
    await action(page, "campaign").first().click();
    assert.match(await page.locator(".campaign-screen").textContent(), /IP security: 66\/100 · Reputation: 60\/100 · ORCHID leads: 0\/4/);
  }, undefined, null);
});

test("The voice manifest includes stable Case 01 lines and clip paths for every scene", () => {
  const manifest = JSON.parse(execFileSync(process.execPath, [join(__dirname, "../scripts/voice-manifest.mjs")], { encoding: "utf8" }));
  const lines = manifest.filter(line => line.case === "01");
  assert.deepEqual(new Set(lines.map(line => line.speaker)), new Set(["Anika Rao", "Henson Juang", "Maya Voss", "Tess Morgan", "Robin Chen · Sponsor producer"]));
  assert.ok(lines.some(line => line.id === "afterparty-question" && line.text.includes("LANTERN")));
  assert.ok(lines.some(line => line.id === "supported-orchid" && line.text.includes("ORCHID")));
  assert.equal(new Set(lines.map(line => line.id)).size, lines.length);
  for (const line of lines) assert.equal(line.audio, `audio/case01/${line.id}.mp3`);
});

// Called only by the production browser smoke in GitHub CI. These checks use
// rendered controls and the scene's public evidence attributes, never an
// injected passage state or a mocked visibility flag.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { WORLD_PASSAGES, WORLD_THRESHOLDS, getPortal } from '../src/world-passages.js';
import { CHAPTER_BOOKMARK_KEY } from '../src/chapter-bookmarks.js';
import { nativeTabTarget, activateNativeTab } from './native-tab-activation.mjs';

const PROGRESS_KEYS = ['hadesrealm.world.v1', 'hadesrealm.atlas.v3', CHAPTER_BOOKMARK_KEY];
const near = (a, b, tolerance = .00006) => a.length === b.length && a.every((value, i) => Math.abs(value - b[i]) <= tolerance);
const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

export async function verifyPassages({ page, mode, ready, evidence = { captures: 0, routes: [] } }) {
  const player = page.locator('#passage-player'), canvas = page.locator('#world-canvas');
  const control = action => player.locator('[data-passage-control="' + action + '"]');
  const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const progressStorage = () => page.evaluate(keys => Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)])), PROGRESS_KEYS);
  const state = () => page.evaluate(() => {
    const player = document.querySelector('#passage-player'), canvas = document.querySelector('#world-canvas');
    return {
      id: player?.dataset.passage, mode: player?.dataset.mode, progress: Number(player?.dataset.progress), playing: player?.dataset.playing,
      canvasId: canvas?.dataset.passage, canvasMode: canvas?.dataset.passageMode,
      canvasProgress: Number(canvas?.dataset.passageProgress), floor: canvas?.dataset.passageFloor?.split(',').map(Number),
    };
  });
  const waitState = async (id, view) => {
    await page.waitForFunction(({ id, view }) => {
      const player = document.querySelector('#passage-player'), canvas = document.querySelector('#world-canvas');
      return !player?.hidden && player?.dataset.passage === id && player?.dataset.mode === view && canvas?.dataset.passage === id && canvas?.dataset.passageMode === view;
    }, { id, view });
    await ready(); await settle();
    const actual = await state();
    assert.ok(actual.floor?.length === 3 && actual.floor.every(Number.isFinite), 'Passage floor evidence must come from a finite scene sample');
    assert.ok(Math.abs(actual.progress - actual.canvasProgress) <= .00011, 'Player and rendered passage progress must agree');
    return actual;
  };
  const modeButton = view => player.locator('[data-passage-control="mode"][data-passage-mode="' + view + '"]');
  const setMode = async (route, view) => {
    await modeButton(view).focus(); await modeButton(view).press('Enter');
    const actual = await waitState(route.id, view);
    assert.equal(await modeButton(view).getAttribute('aria-pressed'), 'true');
    assert.equal(await modeButton(view).evaluate(element => document.activeElement === element), true,
      'Changing passage mode must retain keyboard focus on the replacement mode button');
    return actual;
  };
  const endpointNames = async (route, reverse = false) => {
    const names = await player.locator('.passage-endpoints span').allTextContents();
    assert.equal(names[0], getPortal(reverse ? route.to : route.from).title.fa);
    assert.equal(names.at(-1), getPortal(reverse ? route.from : route.to).title.fa);
  };
  const capture = async (route, view, record) => {
    const file = mode.id + '-passage-' + route.id + '-' + view + '.png';
    await ready(); await settle();
    if (mode.fallback) assert.ok(await page.locator('.realm-svg-renderer path').count() > 20, route.id + ': passage SVG must contain rendered geometry');
    await page.screenshot({ path: 'browser-qa/' + file, timeout: 90000 });
    evidence.captures++; record.views.push({ file, ...(await state()) });
  };
  const checkPlayerLayout = async () => {
    const measured = await player.evaluate(element => {
      const rect = node => {
        const { left, right, top, bottom, width, height } = node.getBoundingClientRect();
        return { left, right, top, bottom, width, height };
      };
      const box = rect(element), header = rect(document.querySelector('.hud-header')), dock = rect(document.querySelector('.game-dock'));
      const overlap = other => Math.min(box.right, other.right) - Math.max(box.left, other.left) > .5 && Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top) > .5;
      return { viewport: { width: innerWidth, height: innerHeight }, player: box, header, dock,
        inside: box.left >= -1 && box.right <= innerWidth + 1 && box.top >= -1 && box.bottom <= innerHeight + 1,
        horizontalOverflow: element.scrollWidth > element.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth + 1,
        headerOverlap: overlap(header), dockOverlap: overlap(dock) };
    });
    assert.equal(measured.inside, true, 'Passage player must stay within the viewport');
    assert.equal(measured.horizontalOverflow, false, 'Passage controls must not overflow horizontally');
    assert.equal(measured.headerOverlap, false, 'Passage player must not cover the header controls');
    assert.equal(measured.dockOverlap, false, 'Passage player must not cover the site navigation');
    for (const locator of [control('exit'), modeButton('walk'), page.locator('#passage-progress'), control('reverse'), control('read')]) {
      await locator.scrollIntoViewIfNeeded();
      assert.equal(await locator.evaluate(element => {
        const box = element.getBoundingClientRect(), hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        return box.left >= -1 && box.right <= innerWidth + 1 && box.top >= -1 && box.bottom <= innerHeight + 1 && (element === hit || element.contains(hit));
      }), true, 'Every passage action must remain reachable through its actual scrolling container');
    }
    return measured;
  };
  const checkPausedVisibility = async () => {
    const original = await state(), browserType = page.context().browser().browserType();
    assert.equal(original.playing, 'false');
    const record = evidence.visibility = { context: 'separate-genuine-visibility', mechanism: 'foreground-tab-switch',
      focusEmulation: false, activation: 'Target.activateTarget', renderer: mode.renderer, events: [], passed: false };
    let host, browser, inspector, observer, nativePage;
    try {
      // Ordinary Playwright pages enable focus emulation on their own CDP
      // session. Chromium retains a visible capture handle for that session;
      // freezing the page, or changing a second session, cannot test hiding.
      // Use the official noDefaults/default-context pattern from Playwright's
      // CD-034 test. Full headless Chrome supplies real foreground/background
      // tabs. Playwright owns this temporary browser and profile for cleanup.
      // https://playwright.dev/docs/api/class-browsertype#browser-type-connect-over-cdp
      // https://github.com/microsoft/playwright/blob/main/tests/library/chromium/connect-over-cdp.spec.ts
      // Browser.getBrowserCommandLine requires this explicit automation flag;
      // it does not enable the page focus emulation excluded by noDefaults.
      host = await browserType.launch({ ...(process.env.REALM_QA_BROWSER ? { executablePath: process.env.REALM_QA_BROWSER } : { channel: 'chromium' }), headless: true, timeout: 30000,
        args: ['--enable-automation', '--remote-debugging-port=0', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'] });
      inspector = await host.newBrowserCDPSession();
      const { arguments: args } = await inspector.send('Browser.getBrowserCommandLine');
      const profile = args.find(argument => argument.startsWith('--user-data-dir='))?.slice('--user-data-dir='.length);
      assert.ok(profile, 'The dedicated browser must expose its temporary profile through the public CDP command');
      let endpoint;
      const deadline = Date.now() + 10000;
      while (!endpoint && Date.now() < deadline) {
        try {
          const [port, socket] = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).trim().split(/\r?\n/);
          if (/^\d+$/.test(port) && socket?.startsWith('/devtools/browser/')) endpoint = 'http://127.0.0.1:' + port;
        } catch (error) { if (error.code !== 'ENOENT') throw error; }
        if (!endpoint) await delay(100);
      }
      assert.ok(endpoint, 'The genuine-visibility browser must start its CDP endpoint within ten seconds');
      // Keep the browser-level session for actual top-level tab activation.
      browser = await browserType.connectOverCDP(endpoint, { noDefaults: true, timeout: 30000 });
      record.browser = browser.version();
      const context = browser.contexts()[0];
      assert.ok(context, 'noDefaults must operate on the existing default context');
      // Do not create a new context: those receive Playwright focus overrides.
      nativePage = context.pages()[0] || await context.newPage();
      const background = await context.newPage(), errors = [];
      nativePage.on('pageerror', error => errors.push(String(error)));
      nativePage.setDefaultTimeout(90000);
      await nativePage.setViewportSize(mode.viewport);
      await nativePage.emulateMedia({ reducedMotion: 'reduce' });
      if (mode.fallback) await nativePage.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          if (['webgl', 'webgl2', 'experimental-webgl'].includes(type)) return null;
          return original.call(this, type, ...args);
        };
      });
      const nativeTarget = await nativeTabTarget(context, nativePage);
      const backgroundTarget = await nativeTabTarget(context, background);
      assert.notEqual(nativeTarget, backgroundTarget, 'Visibility requires two distinct native tabs');
      await activateNativeTab(inspector, nativeTarget);
      await nativePage.goto(page.url(), { waitUntil: 'domcontentloaded' });
      await nativePage.waitForFunction(() => document.querySelector('#world-canvas')?.getAttribute('aria-busy') === 'false' && document.querySelector('#loading')?.hidden);
      assert.equal(await nativePage.locator('#world-canvas').getAttribute('data-renderer'), mode.renderer);
      assert.equal(await nativePage.locator('#render-notice').evaluate(element => element.hidden), true);
      await nativePage.locator('#passages-open').click();
      await nativePage.locator('#panel-body [data-action="passage-start"][data-passage="' + original.id + '"]').click();
      await nativePage.locator('#passage-player [data-passage-mode="walk"]').click();
      await nativePage.locator('#passage-player [data-passage-control="next"]').click();
      const read = () => nativePage.evaluate(() => {
        const player = document.querySelector('#passage-player'), canvas = document.querySelector('#world-canvas');
        return { id: canvas.dataset.passage, mode: canvas.dataset.passageMode, progress: Number(canvas.dataset.passageProgress),
          floor: canvas.dataset.passageFloor.split(',').map(Number), playing: player.dataset.playing, hidden: document.hidden };
      });
      const play = nativePage.locator('#passage-player [data-passage-control="play"]');
      const runThenPause = async () => {
        const start = await read();
        await play.click();
        await nativePage.waitForFunction(progress => Number(document.querySelector('#world-canvas')?.dataset.passageProgress) > progress + .004, start.progress);
        await play.click();
        await nativePage.waitForFunction(() => document.querySelector('#passage-player')?.dataset.playing === 'false');
        return read();
      };
      const before = await runThenPause();
      assert.equal(before.hidden, false); assert.equal(before.playing, 'false');
      assert.equal(before.id, original.id); assert.equal(before.mode, 'walk');
      assert.ok(before.progress > 0 && before.progress < 1 && before.floor.every(Number.isFinite));
      observer = await nativePage.evaluateHandle(() => {
        const events = [];
        const listen = event => events.push({ trusted: event.isTrusted, hidden: document.hidden,
          visibilityState: document.visibilityState, progress: Number(document.querySelector('#world-canvas')?.dataset.passageProgress) });
        document.addEventListener('visibilitychange', listen);
        return { events, stop: () => document.removeEventListener('visibilitychange', listen) };
      });
      const switchTab = async hidden => {
        try {
          await activateNativeTab(inspector, hidden ? backgroundTarget : nativeTarget);
          // requestAnimationFrame is intentionally suspended in a real hidden
          // tab, so visibility polling must use a timer rather than rAF.
          await nativePage.waitForFunction(expected => document.hidden === expected, hidden, { polling: 50, timeout: 10000 });
          record.events = await observer.evaluate(value => value.events);
        } catch (error) {
          // Retain actual lifecycle evidence even when the gate fails.
          // This is diagnostic only; never substitute an emulated event or pass.
          const detail = await Promise.race([
            Promise.all([
              nativePage.evaluate(() => ({ hidden: document.hidden, visibilityState: document.visibilityState, focus: document.hasFocus() })),
              observer.evaluate(value => value.events),
            ]).then(([documentState, events]) => ({ documentState, events }), failure => ({ diagnosticError: String(failure) })),
            delay(2000).then(() => ({ diagnosticError: 'Visibility evidence unavailable within two seconds' })),
          ]);
          console.error('native passage visibility failure', JSON.stringify({ browser: record.browser, renderer: mode.renderer, expectedHidden: hidden, ...detail }));
          throw error;
        }
      };
      await switchTab(true);
      assert.equal((await read()).hidden, true, 'The browser must actually enter its hidden lifecycle');
      await delay(350);
      const hidden = await read();
      assert.equal(hidden.progress, before.progress); assert.equal(hidden.playing, 'false');
      assert.ok(near(hidden.floor, before.floor), 'Hidden paused passage must not advance');
      await switchTab(false); await delay(250);
      const after = await read();
      assert.equal(after.progress, before.progress); assert.equal(after.playing, 'false');
      assert.ok(near(after.floor, before.floor), 'Foregrounding must preserve the user’s paused passage');
      record.pausedProgress = before.progress;

      // Also prove that hiding stops a running route and returning resumes it,
      // rather than merely observing an already-paused route stay still.
      await play.click();
      await nativePage.waitForFunction(progress => Number(document.querySelector('#world-canvas')?.dataset.passageProgress) > progress + .004, after.progress);
      await switchTab(true);
      const suspended = await read();
      assert.equal(suspended.hidden, true);
      await delay(350);
      const held = await read();
      assert.equal(held.hidden, true);
      assert.equal(held.id, suspended.id); assert.equal(held.mode, suspended.mode);
      assert.equal(held.progress, suspended.progress, 'A genuinely hidden running passage must hold its progress');
      assert.deepEqual(held.floor, suspended.floor, 'A genuinely hidden running passage must hold its physical floor');
      await switchTab(false);
      await nativePage.waitForFunction(progress => Number(document.querySelector('#world-canvas')?.dataset.passageProgress) > progress + .004, suspended.progress);
      await play.click();
      await nativePage.waitForFunction(() => document.querySelector('#passage-player')?.dataset.playing === 'false');
      record.runningProgress = { hidden: suspended.progress, resumed: (await read()).progress };
      assert.ok(record.events.filter(event => event.hidden).length >= 2 && record.events.filter(event => !event.hidden).length >= 2);
      assert.ok(record.events.every(event => event.trusted && event.visibilityState === (event.hidden ? 'hidden' : 'visible')), 'Lifecycle proof must use native visibility events');
      assert.deepEqual(errors, []);
      await page.bringToFront();
      await page.waitForFunction(() => !document.hidden, undefined, { polling: 50, timeout: 10000 });
      await settle();
      assert.deepEqual(await state(), original, 'The separate lifecycle check must leave the screenshot context unchanged');
      record.native = true; record.passed = true;
      return record;
    } finally {
      // The CDP connection does not own Chrome; close it, then close the
      // launching Playwright Browser so its process and temporary profile go.
      if (observer && nativePage && !nativePage.isClosed()) {
        await observer.evaluate(value => value.stop()).catch(() => {}); await observer.dispose().catch(() => {});
      }
      try { await browser?.close(); }
      finally { try { await inspector?.detach(); } finally { await host?.close(); } }
      await page.bringToFront();
    }
  };

  for (const [index, route] of WORLD_PASSAGES.entries()) {
    if (await page.locator('.navigator-toggle').getAttribute('aria-expanded') === 'false') await page.locator('.navigator-toggle').click();
    const before = await progressStorage(), record = { id: route.id, views: [] };
    evidence.routes.push(record);
    await page.locator('#passages-open').click();
    await page.waitForFunction(() => document.body.dataset.panel === 'passages');
    assert.equal(await page.locator('#panel-body [data-action="passage-start"]').count(), WORLD_PASSAGES.length);
    const catalogueText = await page.locator('#panel-body').textContent();
    for (const threshold of WORLD_THRESHOLDS) assert.ok(catalogueText.includes(threshold.note.fa), 'Literary threshold distinction must be visible');
    await page.locator('[data-action="passage-study"][data-passage="' + route.id + '"]').click();
    await page.waitForFunction(() => document.body.dataset.panel === 'passage-study');
    const study = await page.locator('#panel-body').textContent();
    assert.ok(study.includes(route.notes.fa), route.id + ': route-specific provenance caveat must be readable');
    for (const source of route.sourcePassages) assert.ok(study.includes(source.passage), route.id + ': exact route passage must accompany the source');
    await page.locator('#panel-body [data-action="passage-start"][data-passage="' + route.id + '"]').click();
    await waitState(route.id, 'section'); await endpointNames(route);
    await setMode(route, 'surface');
    assert.equal(await page.locator('#passage-progress').isDisabled(), true);
    assert.equal(await control('play').isDisabled(), true);
    await capture(route, 'surface', record);

    await setMode(route, 'section');
    await control('next').click(); await waitState(route.id, 'section');
    assert.ok(Math.abs((await state()).progress - route.checkpoints[1].progress) <= .00011);
    await capture(route, 'section', record);
    const atSection = await state();
    const atWalk = await setMode(route, 'walk');
    assert.ok(near(atSection.floor, atWalk.floor), 'Changing presentation must preserve physical route position');
    assert.equal(atSection.progress, atWalk.progress);

    // Native keyboard range input exercises actual endpoint controls. This
    // never assigns scene internals or fabricates a completion event.
    const slider = page.locator('#passage-progress');
    await slider.focus(); await slider.press('Home'); await waitState(route.id, 'walk');
    assert.equal((await state()).progress, 0);
    assert.ok(near((await state()).floor, getPortal(route.from).position), route.id + ': first sample must meet its entrance landing');
    await slider.press('End'); await waitState(route.id, 'walk');
    assert.equal((await state()).progress, 1);
    assert.ok(near((await state()).floor, getPortal(route.to).position), route.id + ': last sample must meet its destination landing');
    assert.equal(await control('next').isDisabled(), true);
    await slider.press('Home'); await control('next').click(); await waitState(route.id, 'walk');
    await capture(route, 'walk', record);
    const forward = await state();
    await control('reverse').focus(); await control('reverse').press('Enter');
    await waitState(route.id, 'walk'); await endpointNames(route, true);
    assert.equal(await control('reverse').evaluate(element => document.activeElement === element), true,
      'Reversing the route must retain keyboard focus on its replacement control');
    const backward = await state();
    assert.ok(Math.abs(backward.progress - (1 - forward.progress)) <= .00011);
    assert.ok(near(backward.floor, forward.floor), 'Reversing direction must keep the physical floor position');
    await control('reverse').click(); await waitState(route.id, 'walk'); await endpointNames(route);
    record.reversePreservesPosition = true;
    record.keyboardFocusPreserved = true;
    record.layouts = [await checkPlayerLayout()];

    if (index === 0) {
      const originalViewport = page.viewportSize();
      try {
        for (const viewport of [{ width: 320, height: 568 }, { width: 844, height: 390 }]) {
          await page.setViewportSize(viewport); await settle(); await ready();
          record.layouts.push(await checkPlayerLayout());
        }
      } finally { await page.setViewportSize(originalViewport); await settle(); await ready(); }

      const start = await state();
      await control('play').click();
      await page.waitForFunction(progress => Number(document.querySelector('#passage-player')?.dataset.progress) > progress + .004, start.progress);
      assert.equal((await state()).playing, 'true', 'Explicit playback must work after reduced-motion startup');
      await control('atlas').click();
      await page.waitForFunction(() => document.querySelector('#atlas-dialog')?.open);
      assert.equal(await page.locator('#atlas-dialog').isVisible(), true);
      const held = await state();
      assert.equal(held.playing, 'false');
      await delay(350);
      assert.deepEqual(await state(), held, 'An open atlas must freeze route progress and camera floor');
      await page.locator('#atlas-close').click();
      await page.waitForFunction(() => !document.querySelector('#atlas-dialog')?.open);
      await settle();
      assert.equal(await page.evaluate(() => document.activeElement?.dataset.passageControl), 'atlas', 'Atlas dismissal must return focus to its passage opener');
      await page.waitForFunction(progress => Number(document.querySelector('#passage-player')?.dataset.progress) > progress + .004, held.progress);
      await control('play').click();
      await page.waitForFunction(() => document.querySelector('#passage-player')?.dataset.playing === 'false');
      const paused = await state();
      await delay(300); assert.deepEqual(await state(), paused, 'Pause must stop actual route progress');
      await canvas.focus(); await page.keyboard.press('g');
      await page.waitForFunction(() => document.querySelector('#atlas-dialog')?.open);
      await page.locator('#atlas-close').click();
      await page.waitForFunction(() => !document.querySelector('#atlas-dialog')?.open);
      await settle(); assert.deepEqual(await state(), paused, 'Atlas dismissal must not resume an explicitly paused route');
      evidence.visibility = await checkPausedVisibility();
      evidence.atlasPause = true;
    }

    assert.deepEqual(await progressStorage(), before, 'Passage sources, previews, modes, direction and playback must not record one of the 42 place visits or bookmarks');
    record.previewStorageUnchanged = true;
    // Exit near the destination, then near the start on the next route. These
    // are real named places, not a blank section left in the primary world.
    await slider.focus(); await slider.press(index % 2 ? 'Home' : 'End'); await waitState(route.id, 'walk');
    const destination = getPortal(index % 2 ? route.from : route.to).regionId;
    await control('exit').click();
    await page.waitForFunction(id => document.querySelector('#passage-player')?.hidden && !document.querySelector('#world-canvas')?.dataset.passage && document.querySelector('[data-map-region="' + id + '"]')?.classList.contains('is-current'), destination);
    await ready(); record.exitRegion = destination;
    assert.equal(await canvas.getAttribute('data-passage-mode'), null);
    if (await canvas.getAttribute('data-motion') === 'playing') { await page.locator('#motion-toggle').click(); await ready(); }
    assert.equal(await canvas.getAttribute('data-motion'), 'paused');
  }
  assert.equal(evidence.captures, 15);
  evidence.passed = true; return evidence;
}

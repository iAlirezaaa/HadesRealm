// Called only by the production browser smoke in GitHub CI. These checks use
// rendered controls and the scene's public evidence attributes, never an
// injected passage state or a mocked visibility flag.
import assert from 'node:assert/strict';
import { WORLD_PASSAGES, WORLD_THRESHOLDS, getPortal } from '../src/world-passages.js';
import { CHAPTER_BOOKMARK_KEY } from '../src/chapter-bookmarks.js';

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
    const before = await state(), cdp = await page.context().newCDPSession(page);
    assert.equal(before.playing, 'false');
    const observer = await page.evaluateHandle(() => {
      const events = [];
      const listen = event => events.push({ trusted: event.isTrusted, hidden: document.hidden,
        progress: Number(document.querySelector('#world-canvas')?.dataset.passageProgress) });
      document.addEventListener('visibilitychange', listen);
      return { events, stop: () => document.removeEventListener('visibilitychange', listen) };
    });
    try {
      // Chromium's native handler calls WasHidden before freezing. Unfreezing
      // alone leaves the document hidden; foregrounding restores visibility.
      await cdp.send('Page.setWebLifecycleState', { state: 'frozen' });
      await delay(300);
      await cdp.send('Page.setWebLifecycleState', { state: 'active' });
      assert.equal(await page.evaluate(() => document.hidden), true, 'The browser must actually enter its hidden lifecycle');
      await delay(300);
      const hidden = await state();
      assert.equal(hidden.progress, before.progress); assert.equal(hidden.playing, 'false');
      assert.ok(near(hidden.floor, before.floor), 'Hidden paused passage must not advance');
      await page.bringToFront();
      await page.waitForFunction(() => !document.hidden);
      await settle();
      const after = await state(), events = await observer.evaluate(record => record.events);
      assert.equal(after.progress, before.progress); assert.equal(after.playing, 'false');
      assert.ok(near(after.floor, before.floor), 'Foregrounding must preserve the user’s paused passage');
      assert.ok(events.some(event => event.hidden) && events.some(event => !event.hidden));
      assert.ok(events.every(event => event.trusted), 'Lifecycle proof must use native visibility events');
      return { native: true, pausedProgress: before.progress, events };
    } finally {
      await cdp.send('Page.setWebLifecycleState', { state: 'active' });
      await page.bringToFront();
      await observer.evaluate(record => record.stop()); await observer.dispose(); await cdp.detach();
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

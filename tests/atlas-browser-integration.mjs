// Browser integration contract, called by realm-browser-smoke.mjs for both
// actual WebGL desktop and forced SVG mobile. No DOM or renderer is mocked.
import assert from 'node:assert/strict';
import { WORLD_PLACES } from '../src/world-plan.js';
import { REGIONS, WORLD_BOUNDS } from '../src/world-layout.js';
import { atlasViewBox } from '../src/atlas-model.js';
import { CHAPTER_ROUTES, CHAPTER_BOOKMARK_KEY } from '../src/chapter-bookmarks.js';
import { ATLAS_CATEGORIES, categoryForAtlasPlace } from '../src/atlas-search.js';
import { WORLD_PASSAGES, getPortal } from '../src/world-passages.js';

const WORLD_KEY = 'hadesrealm.world.v1';
const PROGRESS_KEY = 'hadesrealm.atlas.v3';

export async function verifyAtlasExplorer({ page, mode, ready }) {
  const dialog = page.locator('#atlas-dialog');
  const search = page.locator('#atlas-explorer-search');
  const stage = page.locator('#atlas-map-stage');
  const list = page.locator('#atlas-place-list [data-atlas-place]');
  let captures = 0;
  const capture = async name => {
    await page.screenshot({ path: 'browser-qa/' + mode.id + '-atlas-' + name + '.png', timeout: 90000 });
    captures++;
  };
  const snapshot = () => page.evaluate(() => ({
    current: document.querySelector('[data-map-region].is-current')?.dataset.mapRegion ?? null,
    camera: document.querySelector('#minimap-camera')?.getAttribute('transform') ?? null,
    view: document.querySelector('[data-place-view][aria-current="step"]')?.dataset.placeView ?? null,
    storage: Object.fromEntries(Object.keys(localStorage).sort().map(key => [key, localStorage.getItem(key)])),
  }));
  const assertUnchanged = async (before, message) => assert.deepEqual(await snapshot(), before, message);
  const ids = () => list.evaluateAll(nodes => nodes.map(node => node.dataset.atlasPlace));
  // Flush resize layout and the native dialog's queued close event. Immediate
  // assertions can miss a late focus steal or inspect the previous viewport.
  const settleUi = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const viewBox = async () => (await page.locator('#atlas-map-svg').getAttribute('viewBox')).split(/\s+/).map(Number);
  const mapPainted = () => page.waitForFunction(() => {
    const box = document.querySelector('#atlas-map-svg')?.viewBox.baseVal;
    return document.querySelector('#atlas-dialog')?.open && box?.width > 0 && box?.height > 0;
  });
  const changeMap = async action => {
    // Selection, resize and previous gestures can queue a map paint. A change
    // from that earlier action must not be credited to the next input.
    await settleUi();
    const before = await page.locator('#atlas-map-svg').getAttribute('viewBox');
    await action();
    await page.waitForFunction(previous => document.querySelector('#atlas-map-svg')?.getAttribute('viewBox') !== previous, before);
    const after = await viewBox();
    assert.ok(after.every(Number.isFinite) && after[2] > 0 && after[3] > 0, 'Atlas viewport must stay finite');
    return after;
  };
  const checkTouchGestures = async () => {
    const cdp = await page.context().newCDPSession(page);
    const originalTouchPoints = await page.evaluate(() => navigator.maxTouchPoints);
    const observed = await stage.evaluateHandle(element => {
      const events = [], types = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'];
      const record = event => { if (event.pointerType === 'touch') events.push({ type: event.type, id: event.pointerId, trusted: event.isTrusted, x: event.clientX, y: event.clientY }); };
      types.forEach(type => element.addEventListener(type, record, { passive: true }));
      return { events, stop: () => types.forEach(type => element.removeEventListener(type, record)) };
    });
    let active = false;
    const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    try {
      await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
      const bounds = await stage.boundingBox(), cx = bounds.x + bounds.width / 2, cy = bounds.y + bounds.height / 2;
      const half = Math.min(40, bounds.width * .15);
      const fingers = scale => [{ id: 1, x: cx - half * scale, y: cy }, { id: 2, x: cx + half * scale, y: cy }];
      const initial = await viewBox();
      await touch('touchStart', fingers(1)); active = true;
      const down = await observed.evaluate(state => state.events.filter(event => event.type === 'pointerdown'));
      assert.equal(down.length, 2, 'The map must receive two actual touch pointers');
      assert.equal(new Set(down.map(event => event.id)).size, 2, 'The pinch must hold two distinct pointer IDs');
      assert.ok(down.every(event => event.trusted), 'Pinch input must be browser-trusted');
      const expanded = await changeMap(async () => {
        for (let step = 1; step <= 4; step++) await touch('touchMove', fingers(1 + .35 * step / 4));
        await settleUi();
      });
      assert.ok(expanded[2] < initial[2] * .95, 'Spreading two fingers must zoom into the map');
      const contracted = await changeMap(async () => {
        for (let step = 1; step <= 4; step++) await touch('touchMove', fingers(1.35 - .25 * step / 4));
        await settleUi();
      });
      assert.ok(contracted[2] > expanded[2] * 1.05, 'Bringing two fingers together must zoom out');
      const [remaining, lifted] = fingers(1.1);
      // Chromium's default CreateWebTouchEvents path releases the listed ID;
      // an empty touchEnd releases every ID. Keep the left pointer held down.
      // https://chromium.googlesource.com/chromium/src/+/refs/heads/main/content/browser/devtools/protocol/input_handler.cc
      await touch('touchEnd', [lifted]);
      await settleUi();
      const afterLift = await observed.evaluate(state => state.events.filter(event => event.type === 'pointerup'));
      assert.equal(afterLift.length, 1, 'Lifting one finger must leave the other pointer active');
      assert.equal(afterLift[0].id, down.find(event => event.x > cx).id);
      const released = await viewBox();
      assert.ok(released.every((value, index) => Math.abs(value - contracted[index]) < .01), 'Lifting one finger must not jump the map');
      const panned = await changeMap(async () => {
        for (let step = 1; step <= 3; step++) await touch('touchMove', [{ ...remaining, x: remaining.x - 24 * step / 3, y: remaining.y + 18 * step / 3 }]);
        await settleUi();
      });
      assert.ok(Math.hypot(panned[0] - released[0], panned[1] - released[1]) > 1, 'The remaining finger must continue panning without a new touchStart');
      assert.ok(Math.abs(panned[2] - released[2]) < .01 && Math.abs(panned[3] - released[3]) < .01, 'One-finger continuation must preserve zoom');
      await touch('touchEnd', []); active = false;
      const events = await observed.evaluate(state => state.events);
      assert.equal(events.filter(event => event.type === 'pointerdown').length, 2);
      assert.equal(events.filter(event => event.type === 'pointerup').length, 2);
      assert.equal(events.filter(event => event.type === 'pointercancel').length, 0);
      assert.ok(events.every(event => event.trusted));
      assert.equal(await page.locator('[data-atlas-place="palace"]').getAttribute('aria-pressed'), 'true', 'A pinch or continuing drag must not select a new place');
      assert.equal(await page.locator('#atlas-candidates').isVisible(), false);
      return { trusted: true, pointers: 2, zoomWidths: [initial[2], expanded[2], contracted[2]], remainingPointerPan: true };
    } finally {
      if (active) await touch('touchCancel', []).catch(() => {});
      await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: originalTouchPoints > 0, maxTouchPoints: originalTouchPoints || 1 });
      await observed.evaluate(state => state.stop());
      await observed.dispose();
      await cdp.detach();
      assert.equal(await page.evaluate(() => navigator.maxTouchPoints), originalTouchPoints, 'Temporary touch emulation must be restored');
    }
  };
  const open = async () => {
    await page.locator('#atlas-open').click();
    await mapPainted();
    assert.equal(await dialog.evaluate(el => el.matches(':modal')), true, 'Atlas must use a modal dialog');
    assert.equal(await dialog.evaluate(el => el.contains(document.activeElement)), true);
  };
  const closeWithEscape = async () => {
    await stage.focus();
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#atlas-dialog')?.open);
    await page.waitForFunction(() => document.activeElement?.id === 'atlas-open');
  };
  const checkBounds = async () => {
    const measured = await dialog.evaluate(el => {
      const rect = el.getBoundingClientRect();
      const tooSmall = [...el.querySelectorAll('button,input,select')].filter(node => {
        const box = node.getBoundingClientRect();
        return node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden' && (box.width < 43.5 || box.height < 43.5);
      }).map(node => node.id || node.dataset.atlasMarker || node.dataset.atlasPlace || node.outerHTML.slice(0, 100));
      return {
        withinViewport: rect.left >= -1 && rect.top >= -1 && rect.right <= innerWidth + 1 && rect.bottom <= innerHeight + 1,
        overflow: el.scrollWidth > el.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth + 1,
        tooSmall,
      };
    });
    assert.equal(measured.withinViewport, true, 'Atlas must fit the actual viewport');
    assert.equal(measured.overflow, false, 'Expanded atlas must not create horizontal overflow');
    assert.deepEqual(measured.tooSmall, [], 'Atlas controls must preserve 44px touch targets');
  };
  const checkResponsiveLayouts = async () => {
    const original = page.viewportSize();
    try {
      for (const viewport of [{ width: 320, height: 568 }, { width: 1024, height: 600 }, { width: 844, height: 390 }, { width: 640, height: 360 }]) {
        await page.setViewportSize(viewport);
        await settleUi();
        await checkBounds();
        const layout = await dialog.evaluate(el => {
          const map = el.querySelector('.atlas-map-panel').getBoundingClientRect();
          const stage = el.querySelector('#atlas-map-stage').getBoundingClientRect();
          const legend = el.querySelector('#atlas-legend').getBoundingClientRect();
          const sidebar = el.querySelector('.atlas-sidebar');
          const side = sidebar.getBoundingClientRect();
          const overlapX = Math.min(legend.right, side.right) - Math.max(legend.left, side.left);
          const overlapY = Math.min(legend.bottom, side.bottom) - Math.max(legend.top, side.top);
          return {
            legendOverlapsSidebar: overlapX > 1 && overlapY > 1,
            legendBelowStage: legend.top >= stage.bottom - 1,
            legendInsideMap: legend.top >= map.top - 1 && legend.bottom <= map.bottom + 1 && legend.left >= map.left - 1 && legend.right <= map.right + 1,
            sidebarOverflow: sidebar.scrollWidth > sidebar.clientWidth + 1,
          };
        });
        const size = viewport.width + '×' + viewport.height;
        assert.equal(layout.legendOverlapsSidebar, false, size + ': map legend must not cover the sidebar');
        assert.equal(layout.legendBelowStage, true, size + ': legend must remain below the map stage');
        assert.equal(layout.legendInsideMap, true, size + ': map children must fit their allocated panel');
        assert.equal(layout.sidebarOverflow, false, size + ': sidebar must not overflow horizontally');
        for (const id of ['atlas-fit', 'atlas-locate']) {
          assert.ok((await page.locator('#' + id).getAttribute('aria-label'))?.trim(), size + ': icon-only map controls need accessible names');
        }
        // On small screens the source preview and place list legitimately
        // scroll. Check their actual reachable hit areas instead of requiring
        // every item to be onscreen at once.
        for (const control of [page.locator('#atlas-travel'), page.locator('#atlas-read'), list.last()]) {
          await control.scrollIntoViewIfNeeded();
          assert.equal(await control.evaluate(el => {
            const r = el.getBoundingClientRect();
            const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && (hit === el || el.contains(hit));
          }), true, size + ': scrolled sidebar control must remain reachable without a covering legend');
        }
      }
    } finally {
      await page.setViewportSize(original);
      await settleUi();
    }
  };
  const checkWorldLevelsAndPassages = async () => {
    const before = await snapshot();
    await open();
    if (await page.locator('#atlas-clear-filters').isVisible()) await page.locator('#atlas-clear-filters').click();
    const level = page.locator('#atlas-world-level');
    await level.selectOption('surface'); await settleUi();
    assert.deepEqual(await ids(), ['taenarum', 'avernus']);
    assert.equal(await page.locator('[data-atlas-marker]:visible').count(), 2);
    for (const id of ['taenarum', 'avernus']) {
      const portal = getPortal(id + '-surface');
      const actual = await page.locator('[data-atlas-marker="' + id + '"]').evaluate(element => {
        const box = document.querySelector('#atlas-map-svg').viewBox.baseVal, stage = document.querySelector('#atlas-map-stage');
        return { x: box.x + parseFloat(element.style.left) / stage.clientWidth * box.width,
          z: box.y + parseFloat(element.style.top) / stage.clientHeight * box.height, label: element.getAttribute('aria-label') };
      });
      assert.ok(Math.abs(actual.x - portal.position[0]) < .01 && Math.abs(actual.z - portal.position[2]) < .01, 'Surface pin must use its real upper port, not the lower tableau centre');
      assert.equal(actual.label, portal.title.fa);
    }
    await level.selectOption('underworld');
    assert.deepEqual(await ids(), WORLD_PLACES.filter(place => !['tartarus', 'titan-prison'].includes(place.id)).map(place => place.id));
    await level.selectOption('tartarus');
    assert.deepEqual(await ids(), ['tartarus', 'titan-prison']);
    assert.equal(await page.locator('#atlas-passage-list [data-atlas-passage]').count(), 1);
    await level.selectOption('all');
    assert.deepEqual(await ids(), WORLD_PLACES.map(place => place.id));
    const directory = page.locator('details.atlas-passage-directory');
    if (!await directory.evaluate(element => element.open)) await directory.locator('summary').click();
    assert.equal(await page.locator('#atlas-passage-list [data-atlas-passage]').count(), 5);
    const profiles = [];
    for (const route of WORLD_PASSAGES) {
      const button = page.locator('#atlas-passage-list [data-atlas-passage="' + route.id + '"]');
      await button.focus(); await button.press('Enter'); await settleUi();
      assert.equal(await button.getAttribute('aria-pressed'), 'true');
      assert.equal(await button.evaluate(element => document.activeElement === element), true,
        'A keyboard passage preview must keep focus on the replacement directory button');
      assert.ok((await page.locator('#atlas-place-preview').textContent()).includes(route.notes.fa));
      assert.ok((await page.locator('#atlas-place-preview h3').textContent()).includes(route.title.fa));
      const profile = await page.locator('.atlas-passage-profile').evaluate(svg => ({
        path: svg.querySelector('path:not(.atlas-profile-axis)')?.getAttribute('d'),
        ends: [...svg.querySelectorAll('circle')].map(circle => [Number(circle.getAttribute('cx')), Number(circle.getAttribute('cy'))]),
      }));
      assert.ok(profile.path?.startsWith('M') && !/NaN|Infinity/.test(profile.path));
      assert.equal(profile.ends.length, 2); assert.ok(profile.ends.flat().every(Number.isFinite));
      const from = getPortal(route.from), to = getPortal(route.to);
      assert.ok((profile.ends[0][1] - profile.ends[1][1]) * (to.position[1] - from.position[1]) > 0, 'Profile endpoints must depict the actual rise or descent');
      profiles.push({ id: route.id, fromElevation: from.position[1], toElevation: to.position[1], ends: profile.ends });
      await assertUnchanged(before, 'World-level filters and physical passage profiles must not travel or record progress');
    }
    // A new compact query must escape the last atlas level and route preview.
    await level.selectOption('surface');
    await page.locator('#atlas-passage-list [data-atlas-passage="taenarum-descent"]').click();
    assert.equal(await page.locator('.atlas-passage-profile').count(), 1);
    await closeWithEscape();
    if (await page.locator('.navigator-toggle').getAttribute('aria-expanded') === 'false') await page.locator('.navigator-toggle').click();
    await page.locator('#atlas-search').fill('Psyche');
    await open(); await settleUi();
    assert.equal(await level.inputValue(), 'all', 'A fresh compact query must reset the stale world-level filter');
    assert.equal(await search.inputValue(), 'Psyche');
    assert.deepEqual(await ids(), ['psyche-descent']);
    assert.equal(await page.locator('.atlas-passage-profile').count(), 0, 'A fresh compact query must clear the old passage preview');
    assert.equal(await page.locator('[data-atlas-marker="psyche-descent"]').isVisible(), true);
    await assertUnchanged(before, 'Recovering a fresh search from a stale level must not travel or record progress');
    await page.locator('#atlas-clear-filters').click();
    assert.equal(await search.inputValue(), '', 'Show all clears the full atlas query');
    assert.deepEqual(await ids(), WORLD_PLACES.map(place => place.id));
    await closeWithEscape();
    assert.equal(await page.locator('#atlas-search').inputValue(), '', 'Show all must also clear the compact query that seeded the atlas');
    assert.equal(await page.locator('#atlas-search-results').isVisible(), false);
    await page.locator('#atlas-search').fill('');
    await open(); await settleUi();
    assert.equal(await search.inputValue(), '', 'Reopening after Show all must not resurrect the compact query');
    assert.deepEqual(await ids(), WORLD_PLACES.map(place => place.id));
    // Exercise the two explicit entry actions without adding another image:
    // surface-place Travel opens its upper precinct; a profile opens a section.
    await level.selectOption('surface'); await settleUi();
    assert.deepEqual(await ids(), ['taenarum', 'avernus'], 'Surface entry must stay reachable after clearing a transferred search');
    await page.locator('[data-atlas-place="taenarum"]').click();
    await page.locator('#atlas-travel').click();
    await page.waitForFunction(() => !document.querySelector('#atlas-dialog')?.open && document.querySelector('#world-canvas')?.dataset.passage === 'taenarum-descent' && document.querySelector('#world-canvas')?.dataset.passageMode === 'surface');
    await ready();
    assert.deepEqual((await snapshot()).storage, before.storage, 'Opening an upper entrance must not record a lower-region visit or bookmark');
    await page.locator('#passage-player [data-passage-control="exit"]').click();
    await page.waitForFunction(() => !document.querySelector('#world-canvas')?.dataset.passage && document.querySelector('[data-map-region="taenarum"]')?.classList.contains('is-current'));
    await ready();
    const beforeSection = await snapshot();
    await open(); await level.selectOption('all');
    if (!await directory.evaluate(element => element.open)) await directory.locator('summary').click();
    await page.locator('#atlas-passage-list [data-atlas-passage="orpheus-return"]').click();
    await page.locator('#atlas-enter-passage').click();
    await page.waitForFunction(() => !document.querySelector('#atlas-dialog')?.open && document.querySelector('#world-canvas')?.dataset.passage === 'orpheus-return' && document.querySelector('#world-canvas')?.dataset.passageMode === 'section');
    await ready();
    assert.deepEqual((await snapshot()).storage, beforeSection.storage, 'Explicit section entry remains separate from place visits and chapter bookmarks');
    await page.locator('#passage-player [data-passage-control="exit"]').click();
    await page.waitForFunction(() => !document.querySelector('#world-canvas')?.dataset.passage && document.querySelector('[data-map-region="orpheus-ascent"]')?.classList.contains('is-current'));
    await ready();
    // Leave the full atlas in its normal 42-place context for following checks.
    await open();
    if (await page.locator('#atlas-clear-filters').isVisible()) await page.locator('#atlas-clear-filters').click();
    await level.selectOption('all');
    await page.locator('[data-atlas-place="orpheus-ascent"]').click();
    await closeWithEscape();
    return { counts: { all: 42, surface: 2, underworld: 40, tartarus: 2 }, profiles, previewIsolation: true, passageKeyboardFocus: true, freshQueryResetsLevel: true, surfaceEntry: true, explicitSectionEntry: true };
  };

  // Start at a known interior place. Closing the chart must not reset this
  // camera, and browsing must not alter any local progress or chapter record.
  if (await page.locator('.navigator-toggle').getAttribute('aria-expanded') === 'false') await page.locator('.navigator-toggle').click();
  await page.locator('#realm-travel').selectOption('palace');
  await page.waitForFunction(() => document.querySelector('[data-map-region="palace"]')?.classList.contains('is-current'));
  await ready();
  if (await page.locator('.navigator-toggle').getAttribute('aria-expanded') === 'true') await page.locator('.navigator-toggle').click();
  assert.equal(await page.locator('#atlas-open').isVisible(), true, 'Fullscreen map opener must survive compact-navigation collapse');
  const before = await snapshot();
  await open();
  if (await page.locator('#atlas-clear-filters').isVisible()) await page.locator('#atlas-clear-filters').click();
  await page.locator('#atlas-fit').click();
  await mapPainted();
  assert.equal(await dialog.getAttribute('dir'), 'rtl');
  assert.deepEqual(await ids(), WORLD_PLACES.map(place => place.id));
  assert.equal(await page.locator('[data-atlas-marker]').count(), WORLD_PLACES.length);
  await checkBounds();
  await capture('overview');

  // Native modal focus must contain both tab directions and reject an attempt
  // to focus the underlying world toolbar.
  for (const reverse of [false, true]) {
    await dialog.evaluate((el, backwards) => {
      const nodes = [...el.querySelectorAll('button,input,select,a[href],[tabindex]')].filter(node => node.tabIndex >= 0 && !node.disabled && node.getClientRects().length);
      (backwards ? nodes[0] : nodes.at(-1)).focus();
    }, reverse);
    await page.keyboard.press(reverse ? 'Shift+Tab' : 'Tab');
    assert.equal(await dialog.evaluate(el => el.contains(document.activeElement)), true, 'Tab must stay inside the atlas');
  }
  assert.equal(await page.evaluate(() => {
    document.querySelector('#language').focus();
    return document.querySelector('#atlas-dialog').contains(document.activeElement);
  }), true, 'The underlying toolbar must stay inert while the chart is open');

  // Resolve a real crowded pair at its true projected coordinates. This uses
  // physical mouse input, so it catches stacked targets and pointer capture.
  const crowded = await page.locator('[data-atlas-marker]').evaluateAll(nodes => {
    const visible = nodes.filter(node => !node.hidden).map(node => {
      const r = node.getBoundingClientRect();
      return { id: node.dataset.atlasMarker, x: r.x + r.width / 2, y: r.y + r.height / 2 };
    });
    let best = null;
    for (let i = 0; i < visible.length; i++) for (let j = i + 1; j < visible.length; j++) {
      const a = visible[i], b = visible[j], distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (!best || distance < best.distance) best = { ids: [a.id, b.id], x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance };
    }
    return best;
  });
  assert.ok(crowded && crowded.distance < 49, 'Full map fixture should contain an actual overlapping pair');
  await page.mouse.click(crowded.x, crowded.y);
  await page.locator('#atlas-candidates').waitFor({ state: 'visible' });
  const candidates = await page.locator('[data-atlas-candidate]').evaluateAll(nodes => nodes.map(node => node.dataset.atlasCandidate));
  assert.ok(crowded.ids.every(id => candidates.includes(id)), 'Overlap chooser must retain both nearby places');
  await page.locator('[data-atlas-candidate="' + crowded.ids[0] + '"]').click();
  assert.equal(await page.locator('[data-atlas-place="' + crowded.ids[0] + '"]').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#atlas-candidates').isVisible(), false);
  await assertUnchanged(before, 'Choosing a crowded map marker must only open a preview');

  const fitted = await viewBox();
  const zoomed = await changeMap(() => page.locator('#atlas-zoom-in').click());
  assert.ok(zoomed[2] < fitted[2], 'Zoom in must enlarge the map');
  const zoomedOut = await changeMap(() => page.locator('#atlas-zoom-out').click());
  assert.ok(zoomedOut[2] > zoomed[2], 'Zoom out must reveal more of the map');
  await changeMap(() => page.locator('#atlas-zoom-in').click());
  await changeMap(() => page.locator('#atlas-zoom-in').click());
  await page.locator('[data-atlas-place="palace"]').click();
  await stage.focus();
  // The directory click recentres asynchronously. Wait for that specific
  // projection, not merely any different viewBox, before sending a key.
  await settleUi();
  const stageSize = await stage.evaluate(el => ({ width: el.clientWidth, height: el.clientHeight }));
  const palaceBox = atlasViewBox({ centerX: REGIONS.palace.x, centerZ: REGIONS.palace.z, zoom: 1.4 ** 2 }, stageSize, WORLD_BOUNDS);
  const same = (a, b) => Math.abs(a - b) < 1e-6;
  await page.waitForFunction(expected => {
    const values = document.querySelector('#atlas-map-svg')?.getAttribute('viewBox')?.split(/\s+/).map(Number);
    return values?.length === 4 && values.every((value, i) => Math.abs(value - expected[i]) < 1e-6);
  }, palaceBox);
  const beforeEast = await viewBox();
  const east = await changeMap(() => page.keyboard.press('ArrowRight'));
  assert.ok(east[0] > beforeEast[0], 'Right must pan east in RTL as well as LTR: ' + JSON.stringify({ beforeEast, east }));
  assert.ok([1, 2, 3].every(i => same(east[i], beforeEast[i])), 'Right must preserve Z and zoom');
  const south = await changeMap(() => page.keyboard.press('ArrowDown'));
  assert.ok(south[1] > east[1], 'Down must pan south in RTL as well as LTR: ' + JSON.stringify({ east, south }));
  assert.ok([0, 2, 3].every(i => same(south[i], east[i])), 'Down must preserve X and zoom');
  await changeMap(() => page.keyboard.press('+'));
  const box = await stage.boundingBox();
  const pointer = { x: box.x + box.width * .55, y: box.y + box.height * .45 };
  await page.mouse.move(pointer.x, pointer.y);
  const wheelBefore = await viewBox();
  const wheelAfter = await changeMap(() => page.mouse.wheel(0, -100));
  assert.ok(wheelAfter[2] < wheelBefore[2], 'Wheel must zoom the atlas');
  await changeMap(async () => {
    await page.mouse.move(pointer.x, pointer.y);
    await page.mouse.down();
    await page.mouse.move(pointer.x - 55, pointer.y + 35, { steps: 5 });
    await page.mouse.up();
  });
  assert.equal(await page.locator('[data-atlas-place="palace"]').getAttribute('aria-pressed'), 'true', 'Dragging the chart must not select a new place');
  const touchInput = await checkTouchGestures();
  await assertUnchanged(before, 'Two-finger zoom and remaining-finger pan must not travel or change storage');
  await page.locator('#atlas-locate').click();
  await page.waitForFunction(() => {
    const svg = document.querySelector('#atlas-map-svg'), transform = document.querySelector('#atlas-camera-indicator')?.getAttribute('transform');
    const target = transform?.match(/translate\(([^ ]+) ([^)]+)\)/);
    if (!target) return false;
    const b = svg.viewBox.baseVal;
    return Math.abs(Number(target[1]) - (b.x + b.width / 2)) < b.width * .12 && Math.abs(Number(target[2]) - (b.y + b.height / 2)) < b.height * .12;
  });
  await capture('zoom');
  await stage.focus();
  for (const key of ['1', 'm', 'r']) await page.keyboard.press(key);
  await assertUnchanged(before, 'Atlas keyboard/pointer actions must not leak into world navigation or progress');
  await changeMap(() => page.keyboard.press('Home'));
  assert.equal(await page.locator('#atlas-zoom-out').isDisabled(), true);
  assert.ok((await viewBox()).every((value, index) => Math.abs(value - fitted[index]) < .01), 'Home must restore the whole-world frame');

  for (const layer of ['water', 'roads', 'relief', 'labels']) {
    const control = page.locator('[data-explorer-layer="' + layer + '"]');
    assert.equal(await control.getAttribute('aria-pressed'), 'true');
    await control.click();
    assert.equal(await control.getAttribute('aria-pressed'), 'false');
    if (layer === 'labels') {
      await page.waitForFunction(() => !document.querySelector('[data-atlas-marker].show-name:not(.is-selected)'));
    } else {
      const groups = await page.locator('[data-explorer-map-layer="' + layer + '"]').evaluateAll(nodes => nodes.map(el => getComputedStyle(el).display));
      assert.ok(groups.length > 0 && groups.every(display => display === 'none'), 'Every ' + layer + ' group must hide together');
    }
    await control.click();
    assert.equal(await control.getAttribute('aria-pressed'), 'true');
  }
  for (const category of ATLAS_CATEGORIES.filter(item => item.id !== 'all')) {
    await page.locator('#atlas-category').selectOption(category.id);
    assert.deepEqual(await ids(), WORLD_PLACES.filter(place => categoryForAtlasPlace(place) === category.id).map(place => place.id));
  }
  await page.locator('#atlas-category').selectOption('all');
  await page.locator('#atlas-route').selectOption('remaining');
  assert.deepEqual(await ids(), [...CHAPTER_ROUTES.remaining], 'Route list must preserve all fifteen ordered stops');
  await page.waitForFunction(() => Boolean(document.querySelector('#atlas-route-polyline')?.getAttribute('d')));
  const routePath = await page.locator('#atlas-route-polyline').getAttribute('d');
  assert.equal((routePath.match(/[ML]/g) || []).length, CHAPTER_ROUTES.remaining.length);
  await checkBounds();
  await capture('remaining-route');
  await page.locator('#atlas-route').selectOption('none');
  await search.fill('definitely-no-such-realm-987654');
  assert.equal(await list.count(), 0);
  assert.equal(await page.locator('.atlas-empty').isVisible(), true);
  assert.equal(await page.locator('#atlas-travel').count(), 0, 'A vanished selection must not leave a stale Travel action');
  await page.locator('#atlas-clear-filters').click();
  assert.equal(await list.count(), WORLD_PLACES.length);

  await search.fill('تيرسياس');
  assert.deepEqual(await ids(), ['tiresias-precinct']);
  await search.press('ArrowDown');
  assert.equal(await page.evaluate(() => document.activeElement?.dataset.atlasPlace), 'tiresias-precinct');
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('[data-atlas-place="tiresias-precinct"]').getAttribute('aria-pressed'), 'true');
  await search.fill('Psyche');
  assert.deepEqual(await ids(), ['psyche-descent']);
  await page.locator('[data-atlas-place="psyche-descent"]').click();
  assert.ok((await page.locator('#atlas-place-preview h3').textContent()).includes(WORLD_PLACES.find(place => place.id === 'psyche-descent').title.fa));
  assert.ok((await page.locator('#atlas-place-preview > p').textContent()).trim().length > 40);
  await checkBounds();
  await capture('psyche-preview');
  await assertUnchanged(before, 'Filters, route previews and bilingual search must not travel or record visits');
  await search.focus();
  await page.keyboard.press('Escape');
  assert.equal(await search.inputValue(), '');
  assert.equal(await dialog.evaluate(el => el.open), true, 'First Escape in a populated search clears it');
  await closeWithEscape();
  await assertUnchanged(before, 'Closing the atlas must preserve the world camera and all storage');

  // Resize checks are separate from the chart-action camera invariants:
  // resizing may legitimately reframe the underlying 3D camera.
  await open();
  await checkResponsiveLayouts();
  await closeWithEscape();
  await page.locator('#language').click();
  assert.equal(await page.locator('html').getAttribute('dir'), 'ltr');
  await open();
  assert.equal(await dialog.getAttribute('dir'), 'ltr');
  assert.ok((await page.locator('#atlas-dialog-title').textContent()).includes('Atlas'));
  assert.equal(await list.count(), WORLD_PLACES.length);
  await page.locator('#atlas-fit').click();
  await checkBounds();
  await capture('english');
  await page.locator('#atlas-close').click();
  await page.waitForFunction(() => !document.querySelector('#atlas-dialog')?.open);
  await settleUi();
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'atlas-open');
  await page.locator('#language').click();
  assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');

  // Travel may update the camera bookmark; only the separate Read action may
  // record a region visit. Neither action selects an external destination.
  const beforeTravel = await snapshot();
  await open();
  await search.fill('Psyche');
  await page.locator('[data-atlas-place="psyche-descent"]').click();
  await page.locator('#atlas-travel').click();
  await page.waitForFunction(() => !document.querySelector('#atlas-dialog')?.open && document.querySelector('[data-map-region="psyche-descent"]')?.classList.contains('is-current'));
  await ready();
  await settleUi();
  assert.equal(await page.evaluate(() => document.querySelector('#place-explorer')?.contains(document.activeElement)), true, 'Travel must leave focus in the destination controls, not steal it back to the atlas opener');
  const afterTravel = await snapshot();
  assert.equal(afterTravel.storage[WORLD_KEY], beforeTravel.storage[WORLD_KEY], 'Travel must not record a visit');
  assert.equal(afterTravel.storage[PROGRESS_KEY], beforeTravel.storage[PROGRESS_KEY], 'Travel must not select a destination link');
  assert.equal(JSON.parse(afterTravel.storage[CHAPTER_BOOKMARK_KEY]).bookmarks.remaining.regionId, 'psyche-descent');
  await open();
  await page.locator('#atlas-read').click();
  await page.waitForFunction(() => !document.querySelector('#atlas-dialog')?.open && document.body.dataset.panel === 'myth');
  await settleUi();
  assert.equal(await page.locator('#detail-panel').isVisible(), true);
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'detail-panel', 'Read must leave focus in the opened source panel');
  const afterRead = await snapshot();
  const visits = value => JSON.parse(value || '{"visited":[]}').visited;
  assert.deepEqual([...visits(afterRead.storage[WORLD_KEY])].sort(), [...new Set([...visits(afterTravel.storage[WORLD_KEY]), 'psyche-descent'])].sort());
  assert.equal(afterRead.storage[PROGRESS_KEY], afterTravel.storage[PROGRESS_KEY], 'Opening sources must not select external links');
  assert.equal(afterRead.storage[CHAPTER_BOOKMARK_KEY], afterTravel.storage[CHAPTER_BOOKMARK_KEY], 'Reading sources must not rewrite the camera bookmark');
  assert.equal(afterRead.camera, afterTravel.camera);
  await page.locator('#close-panel').click();
  await ready();
  const worldLevels = await checkWorldLevelsAndPassages();

  return {
    captures, places: WORLD_PLACES.length, routeStops: CHAPTER_ROUTES.remaining.length,
    modalFocus: true, touchTargets: true, pointerZoomPan: true, touchInput, keyboardIsolation: true,
    overlapChooser: true, layers: true, categoryCoverage: true, orderedRoute: true,
    bilingualSearch: true, emptyRecovery: true, rtlLtr: true, selectionIsolation: true,
    smallMobile: true, shortDesktop: true, shortLandscape: true, travelWithoutVisit: true, explicitSourceVisit: true, worldLevels, passed: true,
  };
}

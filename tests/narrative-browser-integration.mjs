// Real player/scene integration. Camera views and performed moments are
// independent; the existing six opening images and camera variants remain in
// the main smoke. Eight images expose retained action beats, twenty-four
// cover every new story moment, and sixteen
// separate images verify the refitted Orpheus/Sisyphus cameras at held cues.
import assert from 'node:assert/strict';
import { MYTH_EPISODES } from '../src/myth-episodes.js';

const CAPTURE_BEATS = {
  persephone: ['barren', 'growth'], orpheus: ['ascent', 'loss'],
  sisyphus: ['push', 'fall'], tantalus: ['drink', 'branch-loss'],
  ...Object.fromEntries(MYTH_EPISODES.filter(episode => episode.shots.every(shot => shot.bounds))
    .map(episode => [episode.id, episode.narrative.beats.map(beat => beat.id)])),
};
const FRAMING_BEATS = { orpheus: 'ascent', sisyphus: 'push' };
const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

export async function verifyMythNarratives({ page, mode, ready, evidence = { captures: 0, episodes: [], framingCaptures: 0, framingViews: [] } }) {
  const player = page.locator('#myth-player'), canvas = page.locator('#world-canvas');
  const control = name => player.locator('[data-myth-control="' + name + '"]');
  const chapter = index => player.locator('[data-myth-control="chapter"][data-chapter="' + index + '"]');
  const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const state = () => player.evaluate(element => ({
    id: element.dataset.mythId, shot: Number(element.dataset.shotIndex),
    beat: element.dataset.beatId, beatIndex: Number(element.dataset.beatIndex),
    time: Number(element.dataset.storyTime), progress: Number(element.dataset.storyProgress), playing: element.dataset.playing,
  }));
  const verifyMoment = async (episode, index, shot, language = 'fa') => {
    const beat = episode.narrative.beats[index];
    await page.waitForFunction(({ id, beat }) => {
      const element = document.querySelector('#myth-player');
      return !element?.hidden && element?.dataset.mythId === id && element?.dataset.beatId === beat;
    }, { id: episode.id, beat: beat.id });
    await ready();
    const actual = await state();
    assert.equal(actual.shot, shot, 'Selecting a performed moment must retain the selected camera');
    assert.equal(actual.beatIndex, index);
    assert.equal(actual.playing, 'false');
    assert.ok(Number.isFinite(actual.time) && actual.time >= beat.start - .001 && actual.time < beat.end);
    assert.ok(Math.abs(actual.progress - actual.time / episode.narrative.duration) < .001);
    assert.equal(await page.locator('#myth-beat-title').textContent(), beat.title[language]);
    assert.equal(await page.locator('#myth-beat-text').textContent(), beat.text[language]);
    assert.equal(await page.locator('#myth-shot-title').textContent(), episode.shots[shot].title[language]);
    assert.equal(await chapter(shot).getAttribute('aria-current'), 'step');
    return actual;
  };
  const measure = async () => {
    await settle();
    return player.evaluate(element => {
      const rectOf = node => {
        const { left, right, top, bottom, width, height } = node.getBoundingClientRect();
        return { left, right, top, bottom, width, height };
      };
      const box = rectOf(element), panels = {};
      for (const [id, selector] of Object.entries({ header: '.hud-header', cameraTools: '.camera-tools', worldNavigation: '#world-navigation', storyCard: '#myth-player', navigation: '.game-dock' })) {
        const node = document.querySelector(selector), style = node && getComputedStyle(node);
        if (node && !node.hidden && node.getClientRects().length && style.display !== 'none' && style.visibility !== 'hidden') panels[id] = rectOf(node);
      }
      const title = rectOf(element.querySelector('#myth-beat-title')), text = rectOf(element.querySelector('#myth-beat-text'));
      return { viewport: { width: innerWidth, height: innerHeight }, language: document.documentElement.lang,
        direction: document.documentElement.dir, panels, title, text,
        inside: box.left >= -1 && box.right <= innerWidth + 1 && box.top >= -1 && box.bottom <= innerHeight + 1,
        horizontalOverflow: element.scrollWidth > element.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth + 1,
        readableMoment: title.width > 0 && title.height > 0 && text.width > 0 && text.height > 0 && title.left >= box.left && title.right <= box.right + 1 && title.top >= box.top - 1 && text.bottom <= box.bottom + 1 };
    });
  };
  const assertLayout = measured => {
    assert.equal(measured.inside, true, 'Narrative player must fit the actual viewport');
    assert.equal(measured.horizontalOverflow, false, 'Narrative player must not overflow horizontally');
    assert.equal(measured.readableMoment, true, 'The action title and caption must be readable together in the scrolled story panel');
    const names = ['cameraTools', 'worldNavigation', 'storyCard'].filter(name => measured.panels[name]);
    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
      const a = measured.panels[names[i]], b = measured.panels[names[j]];
      assert.ok(Math.min(a.right, b.right) - Math.max(a.left, b.left) <= .5 || Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) <= .5,
        'Story moment HUD overlaps: ' + names[i] + ' / ' + names[j]);
    }
  };
  const revealMoment = async () => {
    await page.locator('#myth-beat-text').scrollIntoViewIfNeeded();
    await settle();
    const measured = await measure(); assertLayout(measured); return measured;
  };
  const setLanguage = async language => {
    if (await page.locator('html').getAttribute('lang') !== language) await page.locator('#language').click();
    await page.waitForFunction(language => document.documentElement.lang === language, language);
    await ready();
  };
  const settleFraming = async () => {
    await page.evaluate(async () => { await document.fonts.ready; });
    await settle(); await ready();
  };
  const captureFramingVariants = async (episode, beatIndex) => {
    const original = await state(), originalViewport = page.viewportSize();
    const originalLanguage = await page.locator('html').getAttribute('lang');
    const beat = episode.narrative.beats[beatIndex], initialCount = evidence.framingViews.length;
    assert.equal(original.playing, 'false');
    assert.equal(original.beat, FRAMING_BEATS[episode.id]);
    const variants = [
      { id: 'normal-fa', language: 'fa', viewport: originalViewport, shots: [1, 2] },
      { id: 'normal-en', language: 'en', viewport: originalViewport, shots: [0, 1, 2] },
      { id: 'fa-320x568', language: 'fa', viewport: { width: 320, height: 568 }, shots: [0, 1, 2] },
    ];
    try {
      for (const variant of variants) {
        const beforeLayout = await state();
        await page.setViewportSize(variant.viewport); await setLanguage(variant.language); await settleFraming();
        assert.deepEqual(await state(), beforeLayout, 'Language and viewport refitting must retain the held moment, time and camera selection');
        for (const shot of variant.shots) {
          const beforeCamera = await state();
          await chapter(shot).click(); await ready(); await settleFraming();
          const current = await verifyMoment(episode, beatIndex, shot, variant.language);
          assert.deepEqual(current, { ...beforeCamera, shot }, 'Changing the fitted camera must not advance or seek the held narrative cue');
          const hud = await revealMoment();
          assert.deepEqual(hud.viewport, variant.viewport);
          assert.equal(hud.language, variant.language);
          assert.equal(hud.direction, variant.language === 'fa' ? 'rtl' : 'ltr');
          for (const name of ['header', 'cameraTools', 'storyCard', 'navigation']) {
            assert.ok(hud.panels[name]?.width > 0 && hud.panels[name]?.height > 0, 'The fitted camera evidence must contain actual ' + name + ' bounds');
          }
          const file = mode.id + '-framing-' + episode.id + '-' + beat.id + '-' + shot + '-' + variant.id + '.png';
          await page.screenshot({ path: 'browser-qa/' + file, timeout: 90000 });
          evidence.framingCaptures++;
          evidence.framingViews.push({ file, myth: episode.id, variant: variant.id, ...current, ...hud });
        }
      }
    } finally {
      await page.setViewportSize(originalViewport); await setLanguage(originalLanguage);
      await chapter(original.shot).click(); await ready(); await settleFraming();
    }
    assert.deepEqual(await state(), original, 'Restoring language, viewport and camera must preserve the original held story state');
    assert.deepEqual(page.viewportSize(), originalViewport);
    const restored = await revealMoment();
    assert.deepEqual(restored.viewport, originalViewport);
    assert.equal(restored.language, originalLanguage);
    assert.equal(restored.direction, originalLanguage === 'fa' ? 'rtl' : 'ltr');
    assert.equal(evidence.framingViews.length - initialCount, 8);
    return true;
  };

  for (const episode of MYTH_EPISODES) {
    assert.equal(await canvas.getAttribute('data-motion'), 'paused');
    if (await page.locator('.navigator-toggle').getAttribute('aria-expanded') === 'false') await page.locator('.navigator-toggle').click();
    await page.locator('.navigator-myths').click();
    await page.locator('.myth-card[data-myth="' + episode.id + '"]').click(); await ready();
    const record = { id: episode.id, beats: [], views: [] }; evidence.episodes.push(record);
    await control('replay').click(); await ready();
    let actual = await verifyMoment(episode, 0, 0);
    assert.equal(actual.time, 0, 'Replay must reset the active story to its beginning');
    assert.equal(await control('beat-previous').isDisabled(), true);

    // Enter the first readable action cue through the actual moment controls.
    await control('beat-next').click(); await verifyMoment(episode, 1, 0);
    await control('beat-previous').click(); actual = await verifyMoment(episode, 0, 0);
    const readableTime = actual.time;
    await chapter(2).click(); await ready();
    actual = await verifyMoment(episode, 0, 2);
    assert.equal(actual.time, readableTime, 'Changing a paused camera must not seek or restart the story');
    const shot = ['persephone', 'orpheus'].includes(episode.id) ? 1 : 0;
    await chapter(shot).click(); await ready();
    actual = await verifyMoment(episode, 0, shot);
    assert.equal(actual.time, readableTime);
    record.cameraIndependent = true;

    for (const [index, beat] of episode.narrative.beats.entries()) {
      if (index) await control('beat-next').click();
      const current = await verifyMoment(episode, index, shot);
      assert.ok(Math.abs(current.time - beat.seekTime) < .002, 'Moment navigation must reach its authored readable cue');
      record.beats.push({ id: beat.id, time: current.time, shot: current.shot });
      if (CAPTURE_BEATS[episode.id]?.includes(beat.id)) {
        const hud = await revealMoment(), file = mode.id + '-moment-' + episode.id + '-' + beat.id + '.png';
        await page.screenshot({ path: 'browser-qa/' + file, timeout: 90000 });
        evidence.captures++; record.views.push({ file, ...current, ...hud });
      }
      if (FRAMING_BEATS[episode.id] === beat.id) record.framingVariantsRestored = await captureFramingVariants(episode, index);
    }
    assert.equal(await control('beat-next').isDisabled(), true, 'The last moment must not silently wrap to the first');
    const held = await state(); await delay(250);
    assert.deepEqual(await state(), held, 'Paused narrative time must remain stable without an independent timer');
    record.pausedTimeStable = true;

    if (episode.id === 'persephone') {
      const original = page.viewportSize();
      try {
        await page.setViewportSize({ width: 320, height: 568 }); await ready();
        record.smallScreen = await revealMoment();
        for (const locator of [control('motion'), control('replay'), control('beat-previous'), chapter(0), control('exit')]) {
          await locator.scrollIntoViewIfNeeded();
          assert.equal(await locator.evaluate(element => {
            const rect = element.getBoundingClientRect(), hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
            return rect.left >= -1 && rect.right <= innerWidth + 1 && rect.top >= -1 && rect.bottom <= innerHeight + 1 && (element === hit || element.contains(hit));
          }), true, 'Small-screen narrative controls must remain reachable');
        }
        const beforeLanguage = await state();
        await page.locator('#language').click(); await page.waitForFunction(() => document.documentElement.lang === 'en'); await ready();
        const english = await verifyMoment(episode, beforeLanguage.beatIndex, shot, 'en');
        assert.equal(english.time, beforeLanguage.time, 'Translation must not restart the performed moment');
        record.english = await revealMoment();
        await page.locator('#language').click(); await page.waitForFunction(() => document.documentElement.lang === 'fa'); await ready();
      } finally { await page.setViewportSize(original); await ready(); }
    }
    if (episode.id === 'orpheus') {
      await control('replay').click(); await ready();
      const paused = await state(); assert.equal(paused.time, 0); assert.equal(paused.playing, 'false');
      await control('motion').click();
      await page.waitForFunction(() => Number(document.querySelector('#myth-player')?.dataset.storyTime) > .02 && document.querySelector('#myth-player')?.dataset.playing === 'true');
      await control('motion').click();
      await page.waitForFunction(() => document.querySelector('#myth-player')?.dataset.playing === 'false');
      await ready();
      const stopped = await state(); await delay(300);
      assert.deepEqual(await state(), stopped, 'The shared motion control must freeze the actual narrative clock');
      record.playback = { advanced: stopped.time > 0, stoppedAt: stopped.time };
    }
    await control('exit').click(); await ready();
    assert.equal(await player.isVisible(), false);
    assert.equal(await canvas.getAttribute('data-motion'), 'paused');
  }
  assert.equal(evidence.episodes.reduce((sum, item) => sum + item.beats.length, 0), 60);
  assert.equal(evidence.captures, 32);
  assert.equal(evidence.framingCaptures, 16);
  assert.equal(evidence.framingViews.length, 16);
  evidence.passed = true; return evidence;
}

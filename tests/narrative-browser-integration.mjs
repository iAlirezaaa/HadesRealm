// Real player/scene integration. Camera views and performed moments are
// independent; the existing six opening images and camera variants remain in
// the main smoke, while these eight images expose the changed action beats.
import assert from 'node:assert/strict';
import { MYTH_EPISODES } from '../src/myth-episodes.js';

const CAPTURE_BEATS = {
  persephone: ['barren', 'growth'], orpheus: ['ascent', 'loss'],
  sisyphus: ['push', 'fall'], tantalus: ['drink', 'branch-loss'],
};
const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

export async function verifyMythNarratives({ page, mode, ready, evidence = { captures: 0, episodes: [] } }) {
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
      return { viewport: { width: innerWidth, height: innerHeight }, panels, title, text,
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
  assert.equal(evidence.episodes.reduce((sum, item) => sum + item.beats.length, 0), 36);
  assert.equal(evidence.captures, 8);
  evidence.passed = true; return evidence;
}

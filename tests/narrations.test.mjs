import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { NARRATIONS, renderNarration, formatNarrationDuration } from '../src/narrations.js';
const root = new URL('../public/codex/audio/', import.meta.url);
test('Styx narration matches approved bytes, metadata and duration limit', async () => {
 const item = NARRATIONS.styx;
 const bytes = await readFile(new URL(item.file, root));
 const meta = JSON.parse(await readFile(new URL('styx-2026-12-02.fa.json', root), 'utf8'));
 assert.deepEqual(meta, item);
 assert.equal(bytes.length, item.bytes);
 assert.equal(createHash('sha256').update(bytes).digest('hex'), item.sha256);
 assert.ok(item.durationSeconds > 0 && item.durationSeconds <= 120);
 assert.equal(item.regionId, 'styx');
 assert.equal(item.language, 'fa');
});
test('player has manual playback, transcript and correct regional path', async () => {
 const player = renderNarration(NARRATIONS.styx, './codex/audio/');
 assert.match(player, /<audio controls preload="none"/);
 assert.ok(!player.includes('autoplay'));
 assert.ok(player.includes('./codex/audio/styx-2026-12-02.fa.mp3'));
 assert.ok(player.includes(NARRATIONS.styx.transcript.split('\n\n')[0]));
 assert.equal(renderNarration(NARRATIONS.acheron, './'), '');
 const page = await readFile(new URL('styx-2026-12-02.fa.html', root), 'utf8');
 assert.ok(page.includes(renderNarration(NARRATIONS.styx, './')));
 assert.ok(page.includes('../#region-styx'));
});

test('metadata duration and English UI', () => {
 assert.equal(formatNarrationDuration(91.92), '1:32');
 assert.equal(formatNarrationDuration(73.4), '1:13');
 const html = renderNarration({...NARRATIONS.styx,durationSeconds:73.4}, './', 'en');
 assert.ok(html.includes('<bdi>1:13</bdi>') && html.includes('Download MP3') && html.includes('Transcript (Persian)') && html.includes(NARRATIONS.styx.title));
});

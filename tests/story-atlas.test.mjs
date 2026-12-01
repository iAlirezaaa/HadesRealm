import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { storyAtlasEntry, atlasStoriesAt, pendingStoryEntries } from '../src/story-atlas.js';
import { MYTH_EPISODES } from '../src/myth-episodes.js';
const knowledge=JSON.parse(readFileSync(new URL('../src/mythology/knowledge.json',import.meta.url)));
test('every unstaged codex story has a translated account and valid navigable atlas stops',()=>{
  const staged=new Set(MYTH_EPISODES.map(e=>e.storyId).filter(Boolean));
  const pending=knowledge.stories.filter(s=>!staged.has(s.id));
  assert.deepEqual(pendingStoryEntries(knowledge.stories,MYTH_EPISODES).map(s=>s.id),pending.map(s=>s.id));
  const regionIds=new Set(knowledge.regions.map(r=>r.id));
  for(const s of pending){
    const e=storyAtlasEntry(s.id);
    assert.ok(e.summaryEn.length>40 && e.designEn.length>40 && e.beats.split('؛').length===3,s.id);
    assert.ok(e.regions.length>0);
    assert.equal(new Set(e.regions).size,e.regions.length);
    for(const r of e.regions){assert.ok(regionIds.has(r),r);assert.ok(atlasStoriesAt(r).includes(s.id));}
  }
  assert.equal(storyAtlasEntry('unknown'),null);
  assert.deepEqual(atlasStoriesAt('unknown'),[]);
});
test('a newly staged story disappears from the pending catalogue without losing map links',()=>{
  const id='odysseus-nekyia';
  assert.ok(storyAtlasEntry(id));
  assert.ok(!pendingStoryEntries(knowledge.stories,[...MYTH_EPISODES,{storyId:id}]).some(s=>s.id===id));
  assert.ok(atlasStoriesAt('tiresias-precinct').includes(id));
});

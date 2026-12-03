import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STORY_ATLAS, storyAtlasEntry, atlasStoriesAt, pendingStoryEntries } from '../src/story-atlas.js';
import { MYTH_EPISODES } from '../src/myth-episodes.js';
const knowledge=JSON.parse(readFileSync(new URL('../src/mythology/knowledge.json',import.meta.url)));
test('all eight expanded stories retain29 valid bidirectional contextual map links after staging',()=>{
  assert.deepEqual(Object.keys(STORY_ATLAS).sort(),[
    'odysseus-nekyia','hermes-procession','heracles-cerberus','chair-forgetfulness',
    'alcestis-return','psyche-descent','titan-war','plato-judgment',
  ].sort());
  assert.equal(Object.values(STORY_ATLAS).reduce((sum,entry)=>sum+entry.regions.length,0),29);
  assert.deepEqual(pendingStoryEntries(knowledge.stories,MYTH_EPISODES),[]);
  const regionIds=new Set(knowledge.regions.map(r=>r.id));
  for(const id of Object.keys(STORY_ATLAS)){
    const s=knowledge.stories.find(story=>story.id===id),e=storyAtlasEntry(id);
    assert.ok(s.summaryEn.length>40 && s.designNoteEn.length>40,id);
    assert.equal('summaryEn' in e,false,'Navigation must not introduce an abbreviated second account');
    assert.equal(MYTH_EPISODES.filter(episode=>episode.storyId===id).length,1);
    assert.ok(e.regions.length>0);
    assert.equal(new Set(e.regions).size,e.regions.length);
    for(const r of e.regions){assert.ok(regionIds.has(r),r);assert.ok(atlasStoriesAt(r).includes(id));}
  }
  assert.equal(storyAtlasEntry('unknown'),null);
  assert.deepEqual(atlasStoriesAt('unknown'),[]);
});
test('pending coverage follows actual episode membership without losing contextual links',()=>{
  const id='odysseus-nekyia';
  assert.ok(storyAtlasEntry(id));
  assert.deepEqual(pendingStoryEntries(knowledge.stories,MYTH_EPISODES.filter(episode=>episode.storyId!==id)).map(story=>story.id),[id]);
  assert.ok(!pendingStoryEntries(knowledge.stories,MYTH_EPISODES).some(s=>s.id===id));
  assert.ok(atlasStoriesAt('tiresias-precinct').includes(id));
});

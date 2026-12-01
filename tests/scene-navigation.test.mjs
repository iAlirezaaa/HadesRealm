import test from 'node:test';
import assert from 'node:assert/strict';
import { createSceneNavigation } from '../src/scene-navigation.js';
import { CHAPTER_BOOKMARK_KEY, createChapterBookmarks } from '../src/chapter-bookmarks.js';
import { regionExploration, regionView } from '../src/region-explorations.js';

function renderer(onView = () => {}) {
  const calls = [];
  return {
    calls,
    focus(id) { calls.push(['place',id]); onView(id,regionExploration(id)?0:null); },
    focusRegionView(id,index) {
      if(!regionView(id,index))return false;
      calls.push(['view',id,index]);onView(id,index);return true;
    },
    resetCamera() { calls.push(['overview']); onView(null,null); },
  };
}

test('the last early travel survives lazy renderer loading and saves only the applied exact view',()=>{
  const original={version:1,bookmarks:{depths:{regionId:'tantalus-pool',viewId:'fruit'},memory:{regionId:'lethe',viewId:'overview'}}};
  const values=new Map([[CHAPTER_BOOKMARK_KEY,JSON.stringify(original)],['hadesrealm.world.v1','{"visited":["palace"]}']]);
  let writes=0;
  const bookmarks=createChapterBookmarks({storage:{getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value);writes++;}}});
  const navigation=createSceneNavigation();
  assert.equal(navigation.travel('night-house'),true);
  assert.equal(navigation.travel('mnemosyne',2),true);
  assert.equal(writes,0,'requesting a camera before it exists must not claim that view was applied');
  assert.deepEqual(bookmarks.getState(),original);
  const copy=navigation.getPending();copy.id='avernus';
  assert.deepEqual(navigation.getPending(),{kind:'place',id:'mnemosyne',index:2});
  const scene=renderer((id,index)=>{if(id)bookmarks.remember(id,index);});
  assert.equal(navigation.connect(scene),true);
  assert.deepEqual(scene.calls,[['view','mnemosyne',2]],'the abandoned initial stop must not render or overwrite its chapter');
  assert.equal(navigation.getPending(),null);assert.equal(writes,1);
  assert.deepEqual(bookmarks.get('memory'),{regionId:'mnemosyne',viewId:'detail',index:2});
  assert.deepEqual(bookmarks.getState().bookmarks.depths,original.bookmarks.depths);
  assert.equal(values.get('hadesrealm.world.v1'),'{"visited":["palace"]}');
  assert.equal(navigation.connect(scene),false);assert.equal(scene.calls.length,1,'startup callbacks must not replay a consumed request');
});

test('early view changes keep the last requested view and blocked storage remains usable',()=>{
  const original={version:1,bookmarks:{depths:{regionId:'tartarus',viewId:'descent'},shades:{regionId:'styx',viewId:'oath'}}};
  const bookmarks=createChapterBookmarks({storage:{getItem:()=>JSON.stringify(original),setItem(){throw new Error('quota');}}});
  const navigation=createSceneNavigation();
  navigation.travel('night-house');navigation.travel('night-house',1);navigation.travel('night-house',2);
  const scene=renderer((id,index)=>{if(id)bookmarks.remember(id,index);});navigation.connect(scene);bookmarks.refresh();
  assert.deepEqual(scene.calls,[['view','night-house',2]]);
  assert.deepEqual(bookmarks.get('memory'),{regionId:'night-house',viewId:'detail',index:2});
  for(const [chapter,value]of Object.entries(original.bookmarks))assert.deepEqual(bookmarks.getState().bookmarks[chapter],value,'a failed new-chapter write must not erase a prior chapter');
  navigation.travel('lethe',1);bookmarks.refresh();
  assert.deepEqual(bookmarks.get('memory'),{regionId:'lethe',viewId:'action',index:1});
});

test('a later overview/reset supersedes early travel instead of unexpectedly moving after load',()=>{
  const navigation=createSceneNavigation();navigation.travel('avernus',1);navigation.overview();
  const scene=renderer();navigation.connect(scene);
  assert.deepEqual(scene.calls,[['overview']]);assert.equal(navigation.getPending(),null);
  navigation.travel('mourning-fields',2);
  assert.deepEqual(scene.calls,[['overview'],['view','mourning-fields',2]],'ready navigation applies immediately');
});

test('invalid requests cannot replace a valid early destination and unselected startup preserves the arrival view',()=>{
  const navigation=createSceneNavigation();navigation.travel('oceanus',1);
  for(const id of ['unknown','__proto__','https://example.com',null])assert.equal(navigation.travel(id,0),false);
  const scene=renderer();navigation.connect(scene);assert.deepEqual(scene.calls,[['view','oceanus',1]]);
  navigation.travel('palace',2);assert.deepEqual(scene.calls.at(-1),['place','palace'],'a place without regional views still focuses normally');
  navigation.travel('lethe',99);assert.deepEqual(scene.calls.at(-1),['place','lethe'],'an invalid view index falls back to the place, never to an arbitrary view');
  const untouched=renderer();assert.equal(createSceneNavigation().connect(untouched),false);assert.deepEqual(untouched.calls,[],'loading alone does not travel or invent a resumed chapter');
});

test('teardown cancels delayed navigation without waking a disposed page',()=>{
  const navigation=createSceneNavigation();navigation.travel('mnemosyne',2);navigation.dispose();
  const scene=renderer();assert.equal(navigation.connect(scene),false);
  assert.equal(navigation.travel('night-house'),false);assert.equal(navigation.overview(),false);
  assert.equal(navigation.getPending(),null);assert.deepEqual(scene.calls,[]);
});

test('early passage selection and later world travel share one latest camera intent',()=>{
  const navigation=createSceneNavigation(),calls=[];
  navigation.travel('palace');navigation.passage('taenarum-descent',{mode:'walk'});
  navigation.passage('invalid');
  const scene=renderer();scene.focusPassage=(id,options)=>calls.push([id,options]);navigation.connect(scene);
  assert.deepEqual(calls,[['taenarum-descent',{mode:'walk'}]]);assert.deepEqual(scene.calls,[]);
  const next=createSceneNavigation();next.passage('avernus-descent');next.travel('lethe',1);next.connect(scene);
  assert.deepEqual(scene.calls,[['view','lethe',1]]);assert.equal(calls.length,1,'abandoned passage requests do not replay');
});

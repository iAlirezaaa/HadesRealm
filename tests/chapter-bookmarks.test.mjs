import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTER_BOOKMARK_KEY, CHAPTER_ROUTES, normalizeChapterBookmarks, resolveChapterBookmark, createChapterBookmarks } from '../src/chapter-bookmarks.js';
import { regionExploration } from '../src/region-explorations.js';

function memory(initial = {}) {
  const values=new Map(Object.entries(initial));let writes=0;
  return {getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value);writes++;},removeItem:key=>values.delete(key),get writes(){return writes;},values};
}

test('a bookmark resumes an exact authored view without recording visits or chosen links',()=>{
  const unrelated={'hadesrealm.world.v1':'{"version":1,"visited":["palace"]}','hadesrealm.atlas.progress.v3':'{"saved":["example"]}'},storage=memory(unrelated),store=createChapterBookmarks({storage});
  assert.equal(store.remember('tantalus-pool',2),true);
  assert.deepEqual(createChapterBookmarks({storage}).get('depths'),{regionId:'tantalus-pool',viewId:'fruit',index:2});
  assert.equal(store.remember('tantalus-pool',2),false);
  assert.equal(storage.writes,1,'no repeated storage write for an unchanged camera view');
  for(const [key,value]of Object.entries(unrelated))assert.equal(storage.getItem(key),value);
  assert.deepEqual(Object.keys(JSON.parse(storage.getItem(CHAPTER_BOOKMARK_KEY))).sort(),['bookmarks','version']);
});

test('every chapter stop and every authored camera view can be resumed by stable ID',()=>{
  const store=createChapterBookmarks();
  for(const [chapter,route]of Object.entries(CHAPTER_ROUTES))for(const regionId of route){
    const views=regionExploration(regionId)?.views;
    if(!views){store.remember(regionId,null);assert.deepEqual(store.get(chapter),{regionId,viewId:null,index:null});continue;}
    for(const [index,view]of views.entries()){
      store.remember(regionId,index);
      const bookmark=store.get(chapter);
      assert.deepEqual(bookmark,{regionId,viewId:view.id,index});
      assert.deepEqual(resolveChapterBookmark(store.getState(),chapter),bookmark);
    }
  }
});

test('untrusted state cannot redirect a bookmark outside its chapter or invent a view',()=>{
  for(const value of [null,[],{version:99,bookmarks:{depths:{regionId:'tartarus',viewId:'overview'}}},{version:1,bookmarks:[]},JSON.parse('{"version":1,"bookmarks":{"__proto__":{"regionId":"tartarus","viewId":"overview"}}}')])assert.deepEqual(normalizeChapterBookmarks(value),{version:1,bookmarks:{}});
  for(const bookmark of [{regionId:'https://example.com',viewId:'overview'},{regionId:'asphodel',viewId:'expanse'},{regionId:'tartarus',viewId:'missing'},{regionId:'tartarus',viewId:0},{regionId:'__proto__',viewId:'overview'}])assert.equal(resolveChapterBookmark({version:1,bookmarks:{depths:bookmark}},'depths'),null);
  assert.equal(resolveChapterBookmark({version:1,bookmarks:{}},'__proto__'),null);
  const store=createChapterBookmarks();store.remember('tartarus',1);const before=store.getState();
  for(const [region,index]of [['unknown',0],['tartarus',-1],['tartarus',3],['tartarus',1.5],['tartarus','1']])assert.equal(store.remember(region,index),false);
  assert.deepEqual(store.getState(),before);
});

test('two tabs preserve the other chapter and refresh explicit external resets',()=>{
  const storage=memory(),first=createChapterBookmarks({storage}),second=createChapterBookmarks({storage});
  first.remember('titan-prison',1);second.remember('styx',1);
  first.refresh();assert.equal(first.get('shades').regionId,'styx');assert.equal(first.get('depths').viewId,'guardians');
  second.remember('elysium',2);first.refresh();assert.equal(first.get('depths').viewId,'breeze');
  second.clear();first.refresh();assert.equal(first.get('depths'),null);assert.equal(first.get('shades'),null);
});

test('blocked or full storage keeps navigation usable and remembers both chapters in this session',()=>{
  for(const storage of [{getItem(){throw new Error('blocked');}},{getItem:()=>null,setItem(){throw new Error('quota');}}]){
    const store=createChapterBookmarks({storage});
    store.remember('tartarus',1);store.remember('cocytus',2);store.refresh();
    assert.equal(store.get('depths').viewId,'descent');assert.equal(store.get('shades').viewId,'echoes');
    store.clear();assert.equal(store.get('depths'),null);
  }
});

test('corrupt JSON is recoverable and public state cannot mutate internal bookmarks',()=>{
  const storage=memory({[CHAPTER_BOOKMARK_KEY]:'{broken'}),store=createChapterBookmarks({storage});
  assert.equal(store.get('depths'),null);store.remember('phlegethon',1);
  const copy=store.getState();copy.bookmarks.depths.regionId='palace';
  assert.equal(store.get('depths').regionId,'phlegethon');
  assert.equal(createChapterBookmarks({storage}).get('depths').viewId,'current');
});

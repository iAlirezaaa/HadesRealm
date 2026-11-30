import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTER_BOOKMARK_KEY, CHAPTER_ROUTES, chapterForPlace, normalizeChapterBookmarks, resolveChapterBookmark, createChapterBookmarks } from '../src/chapter-bookmarks.js';
import { MEMORY_ROUTE, regionExploration } from '../src/region-explorations.js';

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
  assert.deepEqual(Object.keys(CHAPTER_ROUTES).sort(),['depths','memory','remaining','shades']);
  assert.equal(CHAPTER_ROUTES.memory,MEMORY_ROUTE);
  for(const [chapter,route]of Object.entries(CHAPTER_ROUTES))for(const regionId of route){
    assert.equal(chapterForPlace(regionId),chapter);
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
  const storage=memory(),first=createChapterBookmarks({storage}),second=createChapterBookmarks({storage}),third=createChapterBookmarks({storage});
  first.remember('titan-prison',1);second.remember('styx',1);third.remember('avernus',2);
  first.refresh();assert.equal(first.get('shades').regionId,'styx');assert.equal(first.get('depths').viewId,'guardians');assert.equal(first.get('memory').regionId,'avernus');
  second.remember('elysium',2);first.refresh();assert.equal(first.get('depths').viewId,'breeze');
  assert.deepEqual(first.get('memory'),{regionId:'avernus',viewId:'detail',index:2},'updating an old chapter preserves the new memory chapter saved by another tab');
  second.clear();first.refresh();for(const chapter of Object.keys(CHAPTER_ROUTES))assert.equal(first.get(chapter),null);
});

test('blocked or full storage keeps all four chapters independently usable in this session',()=>{
  for(const storage of [{getItem(){throw new Error('blocked');}},{getItem:()=>null,setItem(){throw new Error('quota');}}]){
    const store=createChapterBookmarks({storage});
    store.remember('tartarus',1);store.remember('cocytus',2);store.remember('mnemosyne',2);store.remember('forgetfulness-seats',1);store.refresh();
    assert.deepEqual(store.get('remaining'),{regionId:'forgetfulness-seats',viewId:'action',index:1});
    assert.equal(store.get('depths').viewId,'descent');assert.equal(store.get('shades').viewId,'echoes');
    assert.deepEqual(store.get('memory'),{regionId:'mnemosyne',viewId:'detail',index:2});
    store.remember('lethe',1);store.refresh();
    assert.deepEqual(store.get('memory'),{regionId:'lethe',viewId:'action',index:1},'Lethe travel changes its camera bookmark without erasing the chapter or other progress');
    assert.equal(store.get('depths').viewId,'descent');assert.equal(store.get('shades').viewId,'echoes');
    store.clear();for(const chapter of Object.keys(CHAPTER_ROUTES))assert.equal(store.get(chapter),null);
  }
});

test('adding the memory chapter preserves existing v1 bookmarks and unrelated saved progress',()=>{
  const previous={version:1,bookmarks:{depths:{regionId:'tantalus-pool',viewId:'fruit'},shades:{regionId:'palace',viewId:null}}};
  const unrelated={'hadesrealm.world.v1':'{"version":1,"visited":["palace"]}','hadesrealm.atlas.progress.v3':'{"saved":["example"],"opened":[]}'};
  const storage=memory({[CHAPTER_BOOKMARK_KEY]:JSON.stringify(previous),...unrelated}),store=createChapterBookmarks({storage});
  assert.deepEqual(store.getState(),previous,'a release update must accept the previous version without migration or reset');
  assert.equal(store.get('memory'),null);assert.equal(storage.writes,0);
  for(const regionId of MEMORY_ROUTE)for(const [index,view]of regionExploration(regionId).views.entries()){
    assert.equal(store.remember(regionId,index),true);
    const reloaded=createChapterBookmarks({storage});
    assert.deepEqual(reloaded.get('memory'),{regionId,viewId:view.id,index});
    for(const [chapter,bookmark]of Object.entries(previous.bookmarks))assert.deepEqual(reloaded.getState().bookmarks[chapter],bookmark,`${regionId}/${view.id} overwrote ${chapter}`);
    for(const [key,value]of Object.entries(unrelated))assert.equal(storage.getItem(key),value);
  }
});

test('memory bookmarks reject cross-tradition chapter redirects and unknown views without losing old chapters',()=>{
  const retained={depths:{regionId:'tartarus',viewId:'overview'},shades:{regionId:'styx',viewId:'oath'}};
  for(const invalid of [{regionId:'tartarus',viewId:'overview'},{regionId:'asphodel',viewId:'expanse'},{regionId:'lethe',viewId:'forget-everything'},{regionId:'avernus',viewId:2},{regionId:'__proto__',viewId:'action'}]){
    const state=normalizeChapterBookmarks({version:1,bookmarks:{...retained,memory:invalid}});
    assert.deepEqual(state,{version:1,bookmarks:retained});
    assert.equal(resolveChapterBookmark(state,'memory'),null);
  }
});

test('corrupt JSON is recoverable and public state cannot mutate internal bookmarks',()=>{
  const storage=memory({[CHAPTER_BOOKMARK_KEY]:'{broken'}),store=createChapterBookmarks({storage});
  assert.equal(store.get('depths'),null);store.remember('phlegethon',1);
  const copy=store.getState();copy.bookmarks.depths.regionId='palace';
  assert.equal(store.get('depths').regionId,'phlegethon');
  assert.equal(createChapterBookmarks({storage}).get('depths').viewId,'current');
});

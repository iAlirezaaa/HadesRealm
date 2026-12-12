import test from 'node:test';
import assert from 'node:assert/strict';
import { resetMythCaption, handleMythCaptionKey, captureMythCaption, restoreMythCaption } from '../src/myth-caption-scroll.js';

function fixture(compact) {
  const paragraph = { scrollHeight:240, clientHeight:compact?240:80, scrollTop:0 };
  const caption = { scrollHeight:compact?300:140, clientHeight:compact?82:140, scrollTop:0,
    querySelector:selector=>selector==='#myth-beat-text'?paragraph:null };
  const element = { querySelector:selector=>selector==='.myth-beat-copy'?caption:selector==='#myth-beat-text'?paragraph:null };
  const key = (name, options={}) => {
    const event = { key:name, target:{ closest:selector=>selector==='.myth-beat-copy'?caption:null },
      preventDefault(){this.prevented=true;}, stopPropagation(){this.stopped=true;}, ...options };
    return { event, handled:handleMythCaptionKey(event) };
  };
  return { paragraph, caption, element, key };
}

for (const compact of [true,false]) test(`caption keyboard scroll uses ${compact?'compact wrapper':'wide paragraph'} without seeking`,()=>{
  const { paragraph,caption,key } = fixture(compact);
  const target = compact?caption:paragraph;
  const other = compact?paragraph:caption;
  const end = key('End');
  assert.equal(end.handled,true); assert.equal(end.event.prevented,true); assert.equal(end.event.stopped,true);
  assert.equal(target.scrollTop,target.scrollHeight-target.clientHeight); assert.equal(other.scrollTop,0);
  key('Home'); assert.equal(target.scrollTop,0);
  key('ArrowDown'); assert.equal(target.scrollTop,24);
  key('PageDown'); assert.equal(target.scrollTop,24+target.clientHeight-16);
  const left=key('ArrowLeft'); assert.equal(left.handled,true); assert.equal(left.event.stopped,true);
  key('PageUp'); assert.equal(target.scrollTop,24);
  key('ArrowUp'); assert.equal(target.scrollTop,0);
});

test('caption shortcuts do not intercept modified keys, Escape or controls outside the caption',()=>{
  const { key,caption } = fixture(true);
  for (const [name,options] of [['End',{ctrlKey:true}],['Home',{altKey:true}],['End',{metaKey:true}],['Escape',{}],['Home',{target:{closest:()=>null}}]]) {
    const result=key(name,options); assert.equal(result.handled,false); assert.equal(result.event.prevented,undefined); assert.equal(result.event.stopped,undefined);
  }
  assert.equal(caption.scrollTop,0);
});

test('a new moment resets both scroll containers, including after viewport changes',()=>{
  const { element,caption,paragraph } = fixture(true);
  caption.scrollTop=60; paragraph.scrollTop=50;
  resetMythCaption(element);
  assert.equal(caption.scrollTop,0); assert.equal(paragraph.scrollTop,0);
  assert.doesNotThrow(()=>resetMythCaption({querySelector:()=>null}));
});

function readingFixture(compact, beatId='condition', mythId='heracles') {
  const f = fixture(compact);
  f.element.dataset = { mythId, beatId };
  f.caption.ownerDocument = { activeElement:null };
  f.caption.focus = options => { f.caption.focusOptions=options; f.caption.ownerDocument.activeElement=f.caption; };
  return f;
}

test('same moment rebuild preserves reading position and caption focus',()=>{
  const old = readingFixture(true), next = readingFixture(true);
  old.caption.scrollTop=109; old.caption.focus({});
  assert.equal(restoreMythCaption(next.element,captureMythCaption(old.element)),true);
  assert.equal(next.caption.scrollTop,109);
  assert.equal(next.caption.ownerDocument.activeElement,next.caption);
  assert.deepEqual(next.caption.focusOptions,{preventScroll:true});
});

test('same moment preserves relative reading position when scroll container changes without stealing focus',()=>{
  const old = readingFixture(true), next = readingFixture(false);
  old.caption.scrollTop=109;
  assert.equal(restoreMythCaption(next.element,captureMythCaption(old.element)),true);
  assert.equal(next.paragraph.scrollTop,80);
  assert.equal(next.caption.scrollTop,0);
  assert.equal(next.caption.ownerDocument.activeElement,null);
});

test('reading state never crosses a beat or episode boundary',()=>{
  const old = readingFixture(true);
  old.caption.scrollTop=109; old.caption.focus({});
  for (const next of [readingFixture(true,'return'),readingFixture(true,'condition','other')]) {
    assert.equal(restoreMythCaption(next.element,captureMythCaption(old.element)),false);
    assert.equal(next.caption.scrollTop,0);
    assert.equal(next.caption.ownerDocument.activeElement,null);
  }
  assert.equal(captureMythCaption({dataset:{},querySelector:()=>null}),null);
});

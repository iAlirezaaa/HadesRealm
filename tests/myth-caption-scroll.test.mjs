import test from 'node:test';
import assert from 'node:assert/strict';
import { resetMythCaption, handleMythCaptionKey } from '../src/myth-caption-scroll.js';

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

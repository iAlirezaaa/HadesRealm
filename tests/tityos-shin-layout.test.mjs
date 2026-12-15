import test from 'node:test';
import assert from 'node:assert/strict';
import { tityosShinLayout } from '../src/tityos-shin-layout.mjs';

test('Tityos shin extension retains ankle, radius and axis on both sides',()=>{
  for(const side of [-1,1]){
    const {from,to,radius}=tityosShinLayout(side),knee=[12,2.9,-2+side*2.4];
    assert.deepEqual(to,[18,2.4,-2+side*2.8]);
    assert.equal(radius,.74);
    const offset=from.map((v,i)=>knee[i]-v),axis=to.map((v,i)=>v-knee[i]);
    assert.ok(Math.abs(Math.hypot(...offset)-.15)<1e-12);
    for(let i=0;i<3;i++)assert.ok(Math.abs(offset[i]-.15*axis[i]/Math.hypot(...axis))<1e-12);
  }
  assert.throws(()=>tityosShinLayout(0),RangeError);
});

import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

export const REGIONAL_LANGUAGE_PHASES=Object.freeze([
  {id:'fa-before',language:'fa',direction:'rtl'},
  {id:'en',language:'en',direction:'ltr'},
  {id:'fa-return',language:'fa',direction:'rtl'},
].map(Object.freeze));
export function regionalLanguageFile(mode,id){
  assert.ok(['webgl-desktop','svg-mobile'].includes(mode));
  assert.ok(REGIONAL_LANGUAGE_PHASES.some(p=>p.id===id));
  return `regional-language/${mode}-tityos-rock-1-${id}.png`;
}
export function assertRegionalCameraClearance(hud,context=''){
  assert.ok(Array.isArray(hud),'Missing regional HUD');
  const required=['.camera-tools','#world-navigation','#place-explorer'];
  const rects=new Map();
  for(const selector of required){
    const matches=hud.filter(r=>r.selector===selector);
    assert.equal(matches.length,1,`Expected one regional HUD rectangle for ${selector} (${context})`);
    rects.set(selector,matches[0]);
  }
  const camera=rects.get(required[0]);
  for(const selector of required.slice(1)){
    const panel=rects.get(selector);
    const overlapX=Math.min(camera.right,panel.right)-Math.max(camera.left,panel.left);
    const overlapY=Math.min(camera.bottom,panel.bottom)-Math.max(camera.top,panel.top);
    assert.ok(overlapX<=0||overlapY<=0,`Camera controls covered by ${selector} (${context}): ${overlapX} × ${overlapY}`);
  }
}
export async function verifyRegionalLanguageEvidence(directory,mode,rows){
  assert.ok(Array.isArray(rows)&&rows.length===REGIONAL_LANGUAGE_PHASES.length,'Incomplete regional language evidence');
  const viewport=mode==='webgl-desktop'?{width:1280,height:800}:{width:390,height:844};
  for(const [i,phase] of REGIONAL_LANGUAGE_PHASES.entries()){
    const row=rows[i];
    assert.equal(row.id,phase.id);assert.equal(row.language,phase.language);assert.equal(row.direction,phase.direction);
    assert.deepEqual(row.viewport,viewport);assert.equal(row.region,'tityos-rock');assert.equal(row.view,1);
    assert.ok(typeof row.title==='string'&&row.title.trim());
    assert.ok(typeof row.marker==='string'&&row.marker===rows[0].marker,'Regional bearing and target must persist');
    assert.ok(Array.isArray(row.hud)&&row.hud.some(r=>r.selector==='#place-explorer'),'Missing regional HUD');
    for(const r of row.hud)assert.ok([r.left,r.top,r.right,r.bottom].every(Number.isFinite)&&r.right>r.left&&r.bottom>r.top,'Invalid HUD rectangle');
    assertRegionalCameraClearance(row.hud,`${mode}/${phase.id}`);
    const file=regionalLanguageFile(mode,phase.id);assert.equal(row.file,file);
    const bytes=await readFile(join(directory,file));
    assert.equal(row.bytes,bytes.length);assert.equal(row.sha256,createHash('sha256').update(bytes).digest('hex'),'Regional capture digest mismatch');
    assert.ok(bytes.length>24&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&bytes.toString('ascii',12,16)==='IHDR','Invalid regional PNG');
    assert.equal(bytes.readUInt32BE(16),viewport.width);assert.equal(bytes.readUInt32BE(20),viewport.height);
  }
  assert.equal(rows[0].title,rows[2].title);assert.notEqual(rows[0].title,rows[1].title);
  return rows.length;
}

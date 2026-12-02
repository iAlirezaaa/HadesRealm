import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verifyDirectory, verifyReport, EXPECTED_CAPTURES } from '../scripts/verify-browser-evidence.mjs';

const ids=['persephone-return','odysseus-nekyia','hermes-procession','heracles-cerberus','orpheus-eurydice','chair-forgetfulness','alcestis-return','psyche-descent','titan-war','plato-judgment'];
const fixture=(mode='svg-mobile')=>[{mode,renderer:mode==='svg-mobile'?'svg':'webgl',passed:true,captures:205,anchors:42,myths:14,views:137,atlasCaptures:5,passageCaptures:15,narrativeCaptures:32,narrativeFramingCaptures:16,search:true,bookmarkReload:true,upgrade:{stories:ids.map(id=>({id,episode:id,region:'fixture',english:true,entryAndExit:true})),sourcebookEnglish:10,cameraLock:{renderer:mode==='svg-mobile'?'svg':'webgl',pan:true,rightDrag:true,modifierDrag:true,zoom:true,orbit:true,residualRotationCleared:true}}}];
// Synthetic reports exercise the validator, not the actual scene or browser.
test('accepts the complete contract for both renderer reports',()=>{
  for(const mode of ['svg-mobile','webgl-desktop'])assert.equal(verifyReport(fixture(mode),mode).captures,205);
});
test('rejects stale or traded narrative counts even when all 205 captures are present',()=>{
  const stale=fixture();Object.assign(stale[0],{narrativeCaptures:8,narrativeFramingCaptures:40});
  assert.throws(()=>verifyReport(stale,'svg-mobile'),/missing narrative captures/);
  const traded=fixture();Object.assign(traded[0],{views:138,narrativeFramingCaptures:15});
  assert.throws(()=>verifyReport(traded,'svg-mobile'),/missing narrative framing captures/);
});
test('rejects failed, missing, duplicate and wrong-renderer reports',()=>{
  const r=fixture();r[0].passed=false;
  for(const report of [r,[],null,[...fixture(),...fixture()],fixture('webgl-desktop')])assert.throws(()=>verifyReport(report,'svg-mobile'));
});
test('rejects capture-only evidence and partial camera checks including the zoom regression',()=>{
  for(const key of ['pan','rightDrag','modifierDrag','zoom','orbit','residualRotationCleared']){
    const r=fixture();delete r[0].upgrade.cameraLock[key];assert.throws(()=>verifyReport(r,'svg-mobile'),new RegExp(key));
  }
  const r=fixture();delete r[0].upgrade;assert.throws(()=>verifyReport(r,'svg-mobile'),/interaction/);
});
test('rejects missing or duplicate stories and incomplete sourcebook or story exit',()=>{
  const a=fixture();a[0].upgrade.stories[9]=a[0].upgrade.stories[0];assert.throws(()=>verifyReport(a,'svg-mobile'),/story checks/);
  const b=fixture();b[0].upgrade.stories[0].entryAndExit=false;assert.throws(()=>verifyReport(b,'svg-mobile'),/story evidence/);
  const c=fixture();c[0].upgrade.sourcebookEnglish=9;assert.throws(()=>verifyReport(c,'svg-mobile'),/sourcebook/);
});
test('rejects inconsistent totals and lost map anchors',()=>{
  const a=fixture();a[0].views--;assert.throws(()=>verifyReport(a,'svg-mobile'),/totals/);
  const b=fixture();b[0].anchors=41;assert.throws(()=>verifyReport(b,'svg-mobile'),/anchors/);
});
test('rejects 205 screenshots without report, missing PNGs, failed frame and invalid header',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'realm-evidence-'));
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j0i0AAAAASUVORK5CYII=','base64');
  const file=i=>join(dir,`svg-mobile-fixture-${i}.png`);
  try{
    await Promise.all(Array.from({length:EXPECTED_CAPTURES},(_,i)=>writeFile(file(i),png)));
    await assert.rejects(verifyDirectory(dir,'svg-mobile'),/ENOENT/);
    await writeFile(join(dir,'report.json'),JSON.stringify(fixture()));
    assert.equal((await verifyDirectory(dir,'svg-mobile')).captures,205);
    await unlink(file(0));await assert.rejects(verifyDirectory(dir,'svg-mobile'),/PNG files/);
    await writeFile(join(dir,'svg-mobile-failure.png'),png);await assert.rejects(verifyDirectory(dir,'svg-mobile'),/unexpected image/);
    await unlink(join(dir,'svg-mobile-failure.png'));await writeFile(file(0),'not a PNG');await assert.rejects(verifyDirectory(dir,'svg-mobile'),/invalid PNG header/);
  }finally{await rm(dir,{recursive:true,force:true});}
});

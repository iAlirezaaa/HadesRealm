import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {REGIONAL_LANGUAGE_PHASES,regionalLanguageFile,verifyRegionalLanguageEvidence} from '../scripts/regional-language-evidence.mjs';

for(const mode of ['webgl-desktop','svg-mobile'])test('supplementary regional language evidence is complete and tamper-evident: '+mode,async()=>{
  const dir=await mkdtemp(join(tmpdir(),'realm-region-lang-'));
  try{
    await mkdir(join(dir,'regional-language'));
    const viewport=mode==='webgl-desktop'?{width:1280,height:800}:{width:390,height:844};
    // Header-only fixture tests the evidence contract, not a browser capture.
    const bytes=Buffer.alloc(32);Buffer.from([137,80,78,71,13,10,26,10]).copy(bytes);bytes.write('IHDR',12);bytes.writeUInt32BE(viewport.width,16);bytes.writeUInt32BE(viewport.height,20);
    const rows=await Promise.all(REGIONAL_LANGUAGE_PHASES.map(async phase=>{
      const file=regionalLanguageFile(mode,phase.id);await writeFile(join(dir,file),bytes);
      return {...phase,file,viewport,region:'tityos-rock',view:1,title:phase.language==='fa'?'تیتیوس':'Tityos',marker:'translate(10 20) rotate(30)',hud:[{selector:'#place-explorer',left:1,right:100,top:200,bottom:300},{selector:'.camera-tools',left:1,right:100,top:100,bottom:142},{selector:'#world-navigation',left:150,right:268,top:100,bottom:273}],bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
    }));
    assert.equal(await verifyRegionalLanguageEvidence(dir,mode,rows),3);
    await assert.rejects(verifyRegionalLanguageEvidence(dir,mode,rows.slice(0,2)),/Incomplete/);
    const moved=structuredClone(rows);moved[1].marker='other';await assert.rejects(verifyRegionalLanguageEvidence(dir,mode,moved),/bearing and target/);
    const wrong=structuredClone(rows);wrong[1].file='../outside.png';await assert.rejects(verifyRegionalLanguageEvidence(dir,mode,wrong));
    for(const selector of ['.camera-tools','#world-navigation','#place-explorer']){
      const missing=structuredClone(rows);missing[1].hud=missing[1].hud.filter(r=>r.selector!==selector);
      await assert.rejects(verifyRegionalLanguageEvidence(dir,mode,missing),/Missing regional HUD|Expected one regional HUD/);
      const duplicate=structuredClone(rows);duplicate[1].hud.push({...duplicate[1].hud.find(r=>r.selector===selector)});
      await assert.rejects(verifyRegionalLanguageEvidence(dir,mode,duplicate),/Expected one regional HUD/);
    }
    for(const selector of ['#world-navigation','#place-explorer']){
      const covered=structuredClone(rows);const panel=covered[1].hud.find(r=>r.selector===selector);
      Object.assign(panel,{left:50,right:168,top:120,bottom:180});
      await assert.rejects(verifyRegionalLanguageEvidence(dir,mode,covered),/Camera controls covered/);
      panel.top=142; // Touching a boundary is not occlusion.
      assert.equal(await verifyRegionalLanguageEvidence(dir,mode,covered),3);
    }
    await writeFile(join(dir,rows[1].file),Buffer.alloc(bytes.length));await assert.rejects(verifyRegionalLanguageEvidence(dir,mode,rows),/digest mismatch/);
  }finally{await rm(dir,{recursive:true,force:true});}
});

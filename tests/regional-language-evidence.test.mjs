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
      return {...phase,file,viewport,region:'tityos-rock',view:1,title:phase.language==='fa'?'تیتیوس':'Tityos',marker:'translate(10 20) rotate(30)',hud:[{selector:'#place-explorer',left:1,right:100,top:100,bottom:200}],bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
    }));
    assert.equal(await verifyRegionalLanguageEvidence(dir,mode,rows),3);
    await assert.rejects(verifyRegionalLanguageEvidence(dir,mode,rows.slice(0,2)),/Incomplete/);
    const moved=structuredClone(rows);moved[1].marker='other';await assert.rejects(verifyRegionalLanguageEvidence(dir,mode,moved),/bearing and target/);
    const wrong=structuredClone(rows);wrong[1].file='../outside.png';await assert.rejects(verifyRegionalLanguageEvidence(dir,mode,wrong));
    await writeFile(join(dir,rows[1].file),Buffer.alloc(bytes.length));await assert.rejects(verifyRegionalLanguageEvidence(dir,mode,rows),/digest mismatch/);
  }finally{await rm(dir,{recursive:true,force:true});}
});

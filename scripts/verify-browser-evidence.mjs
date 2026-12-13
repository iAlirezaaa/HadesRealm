// A release evidence check, not a replacement for the actual browser smoke or visual review.
// Usage: node scripts/verify-browser-evidence.mjs <webgl artifact directory> <svg artifact directory>
import { readFile, readdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import {verifyRegionalLanguageEvidence} from './regional-language-evidence.mjs';

const MODES = {'webgl-desktop':'webgl', 'svg-mobile':'svg'};
const STORIES = ['persephone-return','odysseus-nekyia','hermes-procession','heracles-cerberus','orpheus-eurydice','chair-forgetfulness','alcestis-return','psyche-descent','titan-war','plato-judgment'];
const CAMERA_CHECKS = ['pan','rightDrag','modifierDrag','zoom','orbit','residualRotationCleared'];
const PNG_SIGNATURE = Buffer.from([137,80,78,71,13,10,26,10]);
// Explicit 4.9 release contract; changes to the matrix must update this intentionally.
export const EXPECTED_CAPTURES = 205;

export function verifyReport(report, mode) {
  assert.ok(Object.hasOwn(MODES,mode), 'Unknown renderer mode');
  assert.ok(Array.isArray(report) && report.length === 1, `${mode}: expected a single completed renderer report`);
  const r=report[0];
  assert.ok(r && r.mode===mode && r.renderer===MODES[mode], `${mode}: wrong renderer report`);
  assert.equal(r.passed,true,`${mode}: browser run did not pass`);
  assert.equal(r.captures,EXPECTED_CAPTURES,`${mode}: incomplete capture matrix`);
  assert.equal(r.anchors,42,`${mode}: lost map anchors`);
  assert.equal(r.myths,14,`${mode}: lost myth episodes`);
  assert.equal(r.atlasCaptures,5,`${mode}: missing atlas captures`);
  assert.equal(r.passageCaptures,15,`${mode}: missing passage captures`);
  assert.equal(r.narrativeCaptures,32,`${mode}: missing narrative captures`);
  assert.equal(r.narrativeFramingCaptures,16,`${mode}: missing narrative framing captures`);
  const counts=['views','atlasCaptures','passageCaptures','narrativeCaptures','narrativeFramingCaptures'].map(key=>r[key]);
  assert.ok(counts.every(n=>Number.isSafeInteger(n)&&n>0) && counts.reduce((a,b)=>a+b,0)===EXPECTED_CAPTURES,`${mode}: inconsistent capture totals`);
  const u=r.upgrade;
  assert.ok(u && Array.isArray(u.stories),`${mode}: missing upgrade interaction evidence`);
  assert.deepEqual(u.stories.map(s=>s.id).sort(),[...STORIES].sort(),`${mode}: incomplete or duplicate story checks`);
  for(const story of u.stories)assert.ok(story.english===true&&story.entryAndExit===true&&typeof story.episode==='string'&&story.episode.length>0&&typeof story.region==='string'&&story.region.length>0,`${mode}: incomplete story evidence for ${story.id}`);
  assert.equal(u.sourcebookEnglish,STORIES.length,`${mode}: incomplete English sourcebook`);
  assert.equal(u.cameraLock?.renderer,MODES[mode],`${mode}: missing renderer-specific camera checks`);
  for(const key of CAMERA_CHECKS)assert.equal(u.cameraLock[key],true,`${mode}: missing camera check ${key}`);
  assert.equal(r.search,true,`${mode}: missing search check`);
  assert.equal(r.bookmarkReload,true,`${mode}: missing bookmark check`);
  return r;
}

export async function verifyDirectory(directory,mode) {
  const r=verifyReport(JSON.parse(await readFile(join(directory,'report.json'),'utf8')),mode);
  const entries=await readdir(directory,{withFileTypes:true});
  const pngs=entries.filter(e=>/\.png$/i.test(e.name));
  assert.equal(pngs.length,EXPECTED_CAPTURES,`${mode}: missing or extra PNG files`);
  for(const entry of pngs){
    assert.ok(entry.isFile()&&entry.name.startsWith(mode+'-')&&!entry.name.endsWith('-failure.png'),`${mode}: unexpected image ${entry.name}`);
    const bytes=await readFile(join(directory,entry.name));
    assert.ok(bytes.length>24&&bytes.subarray(0,8).equals(PNG_SIGNATURE)&&bytes.toString('ascii',12,16)==='IHDR'&&bytes.readUInt32BE(16)>0&&bytes.readUInt32BE(20)>0,`${mode}: invalid PNG header ${entry.name}`);
  }
  // Historical reports predate this supplementary matrix. New smoke runs
  // always validate it before success. Report provenance binds the image hashes.
  const regionalLanguage=r.upgrade.regionalLanguage===undefined?0:await verifyRegionalLanguageEvidence(directory,mode,r.upgrade.regionalLanguage);
  return {mode:r.mode,captures:r.captures,stories:r.upgrade.stories.length,cameraChecks:CAMERA_CHECKS.length,...(regionalLanguage?{regionalLanguage}:{})};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try{
    assert.equal(process.argv.length,4,'Usage: node scripts/verify-browser-evidence.mjs <webgl dir> <svg dir>');
    const results=await Promise.all([verifyDirectory(process.argv[2],'webgl-desktop'),verifyDirectory(process.argv[3],'svg-mobile')]);
    console.log(JSON.stringify({evidenceComplete:true,results,requires:['exact-head CI success','human visual review','publisher preflight and live verification']},null,2));
  }catch(error){console.error('Release evidence rejected:',error.message);process.exitCode=1;}
}

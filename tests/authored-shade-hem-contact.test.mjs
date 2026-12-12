import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

const source = readFileSync(new URL('../src/shades-landscape.js', import.meta.url), 'utf8');
const block = (a, b) => {
  const start = source.indexOf(a), end = source.indexOf(b, start + 1);
  assert.ok(start >= 0 && end > start, 'production extraction boundary');
  return source.slice(start, end);
};
// Use the real landscape mesh constructors and authored actor calls, before
// static batching removes their individual identities. Only the unrelated
// landscape, materials and post-batch renderer are omitted.
function fixture(webgl) {
  const root = new THREE.Group(), staticRoot = new THREE.Group();
  root.add(staticRoot);
  const geometries = new Set(), material = new THREE.MeshBasicMaterial();
  const motionRoots = [], updates = [], counts = { authoredShades: 0 };
  const own = g => { geometries.add(g); return g; };
  const M = {shade: material, bone: material, basalt: material};
  const scope = {THREE, webgl, root, staticRoot, motionRoots, updates, counts, own, M};
  const groveCall = source.split('\n').find(line => line.includes("shade(grove,'Grove-silent-shade'"));
  assert.ok(groveCall);
  const start = source.includes('function groundShadeRobe(') ? '  function groundShadeRobe(' : '  function shade(';
  new Function('scope', 'const {' + Object.keys(scope).join(',') + '}=scope;\n'
    + block('  const G = {', '  function batch(')
    + "\nconst meadow=group('test-meadow'), grove=group('test-grove');\n"
    + block(start, '  const grove = group(') + '\n' + groveCall)(scope);
  const actors = [];
  root.traverse(person => {
    if (/^(Shade-listening-|Meadow-silent-shade|Grove-silent-shade)/.test(person.name)) actors.push(person);
  });
  return {root, actors, updates, counts, dispose() {
    geometries.forEach(g => g.dispose()); material.dispose();
  }};
}
for (const webgl of [true,false]) test('Ten authored shades retain grounded robe hems through the listening cycle (' + (webgl?'WebGL':'SVG') + ')', () => {
  const env = fixture(webgl);
  try {
    assert.equal(env.actors.length,10);
    assert.equal(env.counts.authoredShades,10);
    assert.equal(env.updates.length,3);
    const original = env.actors.map(p => ({x:p.position.x,z:p.position.z,scale:p.scale.y}));
    for (let tick=0;tick<=480;tick++) {
      const t=tick*.25;
      env.updates.forEach(update=>update(t));
      env.root.updateMatrixWorld(true);
      for (const [i,p] of env.actors.entries()) {
        const robe=p.children[0], head=p.children[1], initial=original[i];
        const b=new THREE.Box3().setFromObject(robe,true);
        assert.ok(Math.abs(b.min.y-3.395)<1e-6,'hem reaches mainland reference floor: '+p.name+' '+t+' '+b.min.y);
        assert.ok(Math.abs(b.max.y-(p.position.y+1.27*p.scale.y))<1e-6,'upper robe height preserved');
        assert.equal(robe.scale.x,.45); assert.equal(robe.scale.z,.39);
        assert.equal(head.position.y,1.47);
        assert.equal(p.position.x,initial.x); assert.equal(p.position.z,initial.z); assert.equal(p.scale.y,initial.scale);
        if (p.name.startsWith('Shade-listening-')) {
          const n=Number(p.name.at(-1));
          assert.ok(Math.abs(p.position.y-(3.55+Math.sin(t*.51+n*2)*.055))<1e-10,'original listening gesture preserved');
        } else assert.equal(p.position.y,3.55);
      }
    }
  } finally { env.dispose(); }
});

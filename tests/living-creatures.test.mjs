import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createLivingCreatures } from '../src/living-creatures.js';
import { dreamPose } from '../src/living-clock.js';
import { REGIONS } from '../src/world-layout.js';
for(const webgl of [true,false]) test('living dream creatures are bounded and disposable in '+(webgl?'WebGL':'SVG'),()=>{
  const parent=new THREE.Group(),region=REGIONS['dream-gates'];
  const layer=createLivingCreatures({parent,region,webgl});
  assert.equal(layer.motionRoots.length,3);
  assert.equal(layer.group.parent,parent);
  assert.deepEqual(layer.group.position.toArray(),[region.x,region.y,region.z]);
  const base=Date.UTC(2026,11,3,0,0,0);
  for(let s=0;s<240;s+=3){
    const stamp=base+s*1000;layer.update(stamp);
    for(let i=0;i<3;i++){const root=layer.motionRoots[i],p=dreamPose(stamp,i);
      assert.equal(root.visible,p.visible);
      if(p.visible){
        assert.deepEqual(root.position.toArray(),[p.x,p.y,p.z]);
        assert.ok(root.children.length>=4&&root.scale.x>0);
      }
    }
  }
  assert.equal(layer.getInfo().total,3);layer.dispose();assert.equal(parent.children.length,0);
});

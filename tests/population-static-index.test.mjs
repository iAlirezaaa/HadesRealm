import test from 'node:test';
import assert from 'node:assert/strict';
import { createPopulationPlan } from '../src/population-plan.js';

function reference(records, d) {
  const local = records.map(p => ({...p}));
  const gap2 = d.staticClearance ** 2;
  const distance2 = (a,b) => (a.x-b.x)**2 + (a.z-b.z)**2;
  const tau = 2*Math.PI, golden = Math.PI*(3-Math.sqrt(5));
  for (let i=0;i<local.length;i++) {
    const p=local[i];
    if (!local.slice(0,i).some(q=>distance2(p,q)<gap2)) continue;
    let target=null;
    for(let ring=1;ring<=12&&!target;ring++) {
      for(let j=0;j<(d.staticClearanceDirections??32);j++) {
        const angle=j*tau/(d.staticClearanceDirections??32)+i*golden;
        const q={x:p.x+ring*.125*Math.cos(angle),z:p.z+ring*.125*Math.sin(angle)};
        const ellipse=((q.x-d.x)/d.radiusX)**2+((q.z-d.z)/d.radiusZ)**2;
        if(ellipse>1 || ellipse<(d.minRadius??0)**2) continue;
        if((d.exclusions??[]).some(e=>Math.hypot(q.x-e.x,q.z-e.z)<e.radius)) continue;
        if(local.some(other=>other!==p&&distance2(q,other)<gap2)) continue;
        target=q; break;
      }
    }
    if(!target) throw new Error('oracle: no supported clearance');
    Object.assign(p,target);
  }
  return local;
}
test('Indexed repair matches the brute-force oracle including failures and signed cells',()=>{
  let moved=0, success=0;
  for(const seed of [1,42,112,3173,4294967295]) {
    for(const [x,z] of [[-1.3,-.8],[.6,1.1],[-100,80],[1e12,-1e12]]) {
      const d={id:'fixture',x,y:3.55,z,radiusX:5.5,radiusZ:4.5,staticClearance:.75,
        staticClearanceDirections:64,minRadius:.08,exclusions:[{x:x+.8,z:z-.2,radius:.35}]};
      for(const total of [45,85]) {
        const base=createPopulationPlan({districts:[{...d,staticClearance:0}],total,seed});
        let expected;
        try { expected=reference(base.records,d); }
        catch (error) {
          assert.match(error.message,/oracle: no supported clearance/);
          assert.throws(()=>createPopulationPlan({districts:[d],total,seed}),/No local static clearance/);
          continue;
        }
        const actual=createPopulationPlan({districts:[d],total,seed});
        assert.deepEqual(actual.records,expected);
        moved+=actual.records.filter((p,i)=>p.x!==base.records[i].x||p.z!==base.records[i].z).length;
        success++;
      }
    }
  }
  assert.ok(success>=20);
  assert.ok(moved>0);
});
test('Indexed local repair still rejects impossible packing',()=>{
  const d={id:'tiny',x:-.5,y:0,z:.2,radiusX:.1,radiusZ:.1,staticClearance:.75};
  assert.throws(()=>createPopulationPlan({districts:[d],total:2}),/No local static clearance/);
});

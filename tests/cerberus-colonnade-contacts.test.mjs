import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
const near=(a,b)=>Math.abs(a-b)<1e-8;
function actualColonnade(){
  const region=source.indexOf("  addRegion('cerberus-gate',");
  const start=source.indexOf('    for (const side of [-1, 1]) {',region);
  const end=source.indexOf('    for (const x of [-3.5, 3.5])',start);
  assert.ok(region>=0&&start>region&&end>start);
  const boxes=[],columns=[];
  new Function('s','M','box','column',source.slice(start,end))({},
    {stone:'stone',rock:'rock',bone:'bone'},
    (_,w,h,d,m,x,y,z)=>boxes.push({w,h,d,m,x,y,z}),
    (_,x,z,base,height,radius)=>columns.push({x,z,base,height,radius}));
  return {beams:boxes.filter(b=>b.y===4.55),plinths:boxes.filter(b=>b.d===3.5&&b.m==='rock'),columns};
}
test('Cerberus side colonnades have continuous nonoverlapping beams and grounded plinths',()=>{
  const {beams,plinths}=actualColonnade();
  for(const group of [beams,plinths]){
    assert.equal(group.length,2);
    for(const side of [-1,1]){
      const b=group.find(b=>Math.sign(b.x)===side);
      assert.ok(b&&near(Math.abs(b.x)-b.w/2,5.275)&&near(Math.abs(b.x)+b.w/2,14.325));
    }
    assert.ok(group[0].x+group[0].w/2<group[1].x-group[1].w/2);
  }
  assert.ok(plinths.every(b=>near(b.y-b.h/2,-.01)&&near(b.y+b.h/2,.235)));
  assert.ok(beams.every(b=>near(b.y-b.h/2,4.37)&&near(b.y+b.h/2,4.73)));
});
test('All ten existing Cerberus side columns retain their coordinates and contact both support bands',()=>{
  const {beams,plinths,columns}=actualColonnade();
  assert.equal(columns.length,10);
  for(const side of [-1,1])for(let i=0;i<5;i++){
    const c=columns.find(c=>near(c.x,side*(6.2+i*1.8)));
    assert.ok(c&&near(c.z,-2.1)&&near(c.base,.2)&&near(c.height,4.2)&&near(c.radius,.31));
    assert.ok(plinths.some(p=>Math.abs(c.x-p.x)+c.radius<=p.w/2&&c.base<=p.y+p.h/2&&p.y-p.h/2<=0));
    assert.ok(beams.some(p=>Math.abs(c.x-p.x)+c.radius*1.4<=p.w/2&&c.base+c.height+.035>=p.y-p.h/2));
  }
});

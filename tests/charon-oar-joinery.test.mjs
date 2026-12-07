import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');

function oarParts(source) {
  const start=source.indexOf('  const oar = new THREE.Group();');
  const end=source.indexOf('  batch(oar);',start);
  assert.ok(start>=0&&end>start,'extract actual production oar');
  const parts=[];
  const oar={position:{set(...v){this.xyz=v;}}};
  const THREE={Group:function(){return oar;}};
  new Function('THREE','boat','box','M',source.slice(start,end))(
    THREE,{add(){}},(p,w,h,d,m,x,y,z,angles)=>{
      assert.equal(p,oar);
      parts.push({half:[w/2,h/2,d/2],center:[x,y,z],angles});
    },{woodEdge:'wood',stone:'stone'});
  assert.equal(parts.length,2);
  return {parts,pivot:oar.position.xyz};
}
// Columns of the Three.js default XYZ Euler rotation matrix.
function axes([x,y,z]) {
  const c=Math.cos(x),d=Math.sin(x),a=Math.cos(y),b=Math.sin(y),e=Math.cos(z),f=Math.sin(z);
  return [[a*e,c*f+d*b*e,d*f-c*b*e],[-a*f,c*e-d*b*f,d*e+c*b*f],[b,-d*a,c*a]];
}
function worldPoint(o,p) {
  const A=axes(o.angles);
  return o.center.map((v,j)=>v+A.reduce((sum,axis,i)=>sum+axis[j]*p[i],0));
}
function overlap(a,b) {
  assert.deepEqual(a.angles,b.angles,'parallel oriented boxes');
  return axes(a.angles).map((axis,i)=>{
    const delta=Math.abs(axis.reduce((sum,v,j)=>sum+v*(b.center[j]-a.center[j]),0));
    return Math.min(2*a.half[i],2*b.half[i],a.half[i]+b.half[i]-delta);
  });
}
test('Charon oar shaft and blade share solid volume',()=>{
  const {parts:[shaft,blade]}=oarParts(source);
  assert.deepEqual(shaft.half,[.045,.045,1.75]);
  assert.deepEqual(blade.half,[.155,.04,.325]);
  assert.deepEqual(shaft.center,[.08,-.25,.5]);
  assert.deepEqual(blade.center,[.94,-.48,1.77]);
  const contact=overlap(shaft,blade);
  assert.ok(contact.every(v=>v>.025),'positive overlap on all three axes: '+contact.join(', '));
});
test('Charon oar retains a conservative radius within the dock corridor',()=>{
  const {parts,pivot}=oarParts(source);
  let radius=0;
  for(const part of parts)for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])
    radius=Math.max(radius,Math.hypot(...worldPoint(part,[x*part.half[0],y*part.half[1],z*part.half[2]])));
  // The authored crossing endpoints are 4.5 units from the nearer
  // dock separating plane. Full native ferry-waterline tests independently
  // derive the corridor from all real dock and ferry meshes.
  assert.ok(Math.hypot(...pivot)+radius<4.4,'preserve >0.1 unit separating-plane margin');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { architectureFootprints, surveyPopulation, populationHemY } from '../scripts/population-architecture-audit.mjs';
import { preparePopulationRoute, createPopulationPlan } from '../src/population-plan.js';
import { PROCESSION_ROUTES, REGIONS, CROWD_DISTRICTS } from '../src/world-layout.js';

// Every interpolated lateral position is a convex combination of the four
// section corners (bilinear interpolation). This encloses the full lane,
// including endpoint arcs and turns, without assuming a temporal sample rate.
// A square expansion of each masonry AABB conservatively encloses the
// circular root footprint. No claim about exact robe/mesh collisions.
function corridorOverlaps(route, boxes, radius = .4) {
  const hits = [];
  const lateral = route.width * .44;
  const bob = route.bobAmplitude ?? .025;
  for (let i = 1; i < route.points.length; i++) {
    const a = route.points[i - 1], b = route.points[i];
    const corners = [i - 1, i].flatMap(j => [-lateral, lateral].map(l => [
      route.points[j][0] + route.laneNormals[j][0] * l,
      route.points[j][2] + route.laneNormals[j][1] * l,
    ]));
    const axes = [[1, 0], [0, 1]];
    // All pair normals include the convex hull's edge normals even for a
    // degenerate or concave authored strip. Extra axes cannot invalidate
    // separation: the projections always contain all four corners.
    for (let j = 0; j < corners.length; j++) for (let k = j + 1; k < corners.length; k++) {
      const dx = corners[k][0] - corners[j][0], dz = corners[k][1] - corners[j][1];
      const length = Math.hypot(dx, dz);
      if (length > 1e-10) axes.push([-dz / length, dx / length]);
    }
    const low = populationHemY(Math.min(a[1], b[1]) - bob, 1.83);
    // Population record height is 1.5 + random() * .33.
    const high = Math.max(a[1], b[1]) + bob + 1.83;
    for (const box of boxes) {
      if (low >= box.top || high <= box.bottom) continue;
      const separated = axes.some(([x, z]) => {
        const p = corners.map(c => c[0] * x + c[1] * z);
        const center = box.x * x + box.z * z;
        const extent = Math.abs(x) * (box.w / 2 + radius) + Math.abs(z) * (box.d / 2 + radius);
        // Demand positive clearance, allowing no false pass at contact.
        return Math.min(...p) > center + extent + 1e-9 ||
          Math.max(...p) < center - extent - 1e-9;
      });
      if (!separated) hits.push({ segment: i - 1, region: box.region, kind: box.kind });
    }
  }
  return hits;
}

test('Continuous corridor screen catches a thin obstacle between sample positions and ignores vertically separated masonry', () => {
  const route = preparePopulationRoute({ id: 'fixture', points: [[0, 3.5, 0], [10, 3.5, 0]], width: 2 });
  const box = { x: 5.013, z: 0, w: .002, d: .002, bottom: 3.6, top: 4, region: 'fixture', kind: 'wall' };
  assert.equal(corridorOverlaps(route, [box]).length, 1);
  assert.deepEqual(corridorOverlaps(route, [{ ...box, z: 3 }, { ...box, top: 3.2 }, { ...box, bottom: 6, top: 7 }]), []);
  // A narrow curb entirely below the lowest root still cuts the robe.
  const curb = { ...box, bottom: 3.32, top: 3.4, kind: 'low-curb' };
  assert.ok(curb.top < 3.5 - .025);
  assert.equal(corridorOverlaps(route, [curb]).length, 1);
  assert.deepEqual(corridorOverlaps(route, [{ ...curb, z: 3 }]), []);
});

test('Entire Sacred Way lane envelope clears surveyed gate, court and portico masonry continuously', () => {
  const source = readFileSync(new URL('../src/underworld-scene.js', import.meta.url), 'utf8');
  const boxes = architectureFootprints(source);
  assert.equal(boxes.length, 52);
  const definition = PROCESSION_ROUTES.find(r => r.id === 'sacred-way');
  const route = preparePopulationRoute(definition);
  assert.equal(route.count, 330);
  assert.ok((route.circulation.pairs - 1) * route.circulation.pitch / 2 + route.circulation.radius <= route.width * .44);
  assert.ok(route.circulation.svgStaticRows.every(l => Math.abs(l) <= route.width * .44));
  const legacy = preparePopulationRoute({ ...definition, points: [[-29,3.5,16],[-13,3.5,11],[2,3.5,5.7],[18,3.5,1]] });
  const oldHits = corridorOverlaps(legacy, boxes);
  assert.ok(oldHits.some(h => h.region === 'cerberus-gate'));
  assert.ok(oldHits.some(h => h.region === 'judgement'));
  assert.deepEqual(corridorOverlaps(route, boxes), []);
});

test('All six procession lane envelopes clear the surveyed masonry, including SVG static rows', () => {
  const source = readFileSync(new URL('../src/underworld-scene.js', import.meta.url), 'utf8');
  const boxes = architectureFootprints(source);
  assert.equal(boxes.length, 52);
  assert.equal(PROCESSION_ROUTES.length, 6);
  let segments = 0;
  let population = 0;
  for (const definition of PROCESSION_ROUTES) {
    const route = preparePopulationRoute(definition);
    const c = route.circulation;
    assert.ok(c, route.id);
    assert.ok((c.pairs - 1) * c.pitch / 2 + c.radius <= route.width * .44, route.id);
    assert.ok((c.svgStaticRows ?? []).every(l => Math.abs(l) <= route.width * .44), route.id);
    assert.deepEqual(corridorOverlaps(route, boxes), [], route.id);
    segments += route.points.length - 1;
    population += route.count;
  }
  assert.equal(segments, 17);
  assert.equal(population, 1630);
});

test('Every authored procession segment detects a thin obstacle at either lateral edge, not just the centerline', () => {
  let probes = 0;
  for (const definition of PROCESSION_ROUTES) {
    const route = preparePopulationRoute(definition);
    for (let i = 1; i < route.points.length; i++) {
      const a = route.points[i - 1], b = route.points[i];
      const n0 = route.laneNormals[i - 1], n1 = route.laneNormals[i];
      for (const sign of [-1, 1]) {
        const lateral = sign * route.width * .44;
        const box = {
          x: (a[0] + b[0] + (n0[0] + n1[0]) * lateral) / 2,
          z: (a[2] + b[2] + (n0[1] + n1[1]) * lateral) / 2,
          w: .002, d: .002, bottom: (a[1] + b[1]) / 2 + .1,
          top: (a[1] + b[1]) / 2 + .2, region: route.id, kind: 'fixture'
        };
        assert.ok(corridorOverlaps(route, [box]).some(h => h.segment === i - 1), route.id + ':' + i + ':' + sign);
        assert.deepEqual(corridorOverlaps(route, [{ ...box, bottom: 100, top: 101 }]), [], route.id);
        probes++;
      }
    }
  }
  assert.equal(probes, 34);
});

 
// Survey the threshold's fixed masonry, torch hardware and tree trunks
// directly from the authored constructors. Decorative stone/foliage and
// animated flames need separate mesh-level review; do not count them here.
test('Threshold masonry and fixed hardware clear all procession envelopes and sampled populations', () => {
  const source = readFileSync(new URL('../src/underworld-scene.js', import.meta.url), 'utf8');
  const start = source.indexOf('  function torch(statics');
  const end = source.indexOf('  // Shore details', start);
  assert.ok(start >= 0 && end > start);
  const g = REGIONS.threshold, boxes = [], statics = {}, moving = {};
  const add = (w,h,d,x,y,z,kind) => boxes.push({
    region: 'threshold', kind, w: w*g.scale, d: d*g.scale,
    x: g.x+x*g.scale, z: g.z+z*g.scale,
    bottom: g.y+(y-h/2)*g.scale, top: g.y+(y+h/2)*g.scale,
  });
  new Function('addRegion','stone','box','cylinder','animations','M',source.slice(start,end))(
    (id,build) => { assert.equal(id,'threshold'); build(statics,moving); },
    () => {},
    (parent,w,h,d,m,x,y,z) => { assert.equal(parent,statics); add(w,h,d,x,y,z,'masonry'); },
    (parent,rt,rb,h,m,x,y,z) => {
      if (parent === statics) { const d=2*Math.max(rt,rb); add(d,h,d,x,y,z,'fixed-cylinder'); }
      else assert.equal(parent,moving);
    }, [], {},
  );
  assert.equal(boxes.length,14);
  assert.equal(boxes.filter(b=>b.kind==='masonry').length,8);
  assert.ok(boxes.every(b=>[b.x,b.z,b.w,b.d,b.bottom,b.top].every(Number.isFinite)
    && b.w>0 && b.d>0 && b.top>b.bottom));
  for (const definition of PROCESSION_ROUTES) {
    const route = preparePopulationRoute(definition);
    assert.deepEqual(corridorOverlaps(route,boxes),[],route.id);
  }
  for (const seed of [3173,1,42,112,20261208]) {
    const plan=createPopulationPlan({districts:CROWD_DISTRICTS,routes:PROCESSION_ROUTES,seed});
    assert.equal(plan.total,4800);
    const {report,examples}=surveyPopulation(plan,boxes);
    assert.deepEqual(examples,{});
    for (const [kind,row] of Object.entries(report)) {
      assert.ok(row.checks>0,kind);
      assert.equal(row.hits,0,seed+' '+kind);
    }
  }
});


// The threshold stone helper constructs unrotated detail-0 icosahedra.
// A full AABB includes empty space at low elevations: clip the convex solid
// to the actual population height slab before projecting onto XZ.
const golden=(1+Math.sqrt(5))/2, icoNorm=Math.hypot(1,golden);
const icoVertices=[-1,1].flatMap(a=>[-1,1].flatMap(b=>[
  [0,a,b*golden],[a,b*golden,0],[a*golden,0,b],
])).map(v=>v.map(q=>q/icoNorm));

function stoneSlice(stone,low,high) {
  const vertices=stone.vertices;
  const points=vertices.filter(v=>v[1]>=low&&v[1]<=high);
  // All vertex pairs include every edge of the convex polyhedron. Extra
  // diagonals produce only interior points, so cannot expand the hull.
  for(let i=0;i<vertices.length;i++)for(let j=i+1;j<vertices.length;j++){
    const a=vertices[i],b=vertices[j];
    for(const y of [low,high]){
      if((a[1]<y&&b[1]>y)||(b[1]<y&&a[1]>y)){
        const t=(y-a[1])/(b[1]-a[1]);
        points.push(a.map((q,k)=>q+t*(b[k]-q)));
      }
    }
  }
  return points.map(v=>[v[0],v[2]]);
}

function projectedGap(a,b) {
  if(!b.length)return Infinity;
  const axes=[[1,0],[0,1]];
  // Pair normals include all hull edge normals. An axis that separates
  // by more than the root radius guarantees clearance for the whole lane.
  for(const points of [a,b])for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
    const x=points[j][0]-points[i][0],z=points[j][1]-points[i][1],len=Math.hypot(x,z);
    if(len>1e-10)axes.push([-z/len,x/len]);
  }
  let best=-Infinity;
  for(const [x,z] of axes){
    const u=a.map(v=>v[0]*x+v[1]*z),v=b.map(v=>v[0]*x+v[1]*z);
    best=Math.max(best,Math.min(...u)-Math.max(...v),Math.min(...v)-Math.max(...u));
  }
  return best;
}

function thresholdStones(source){
  assert.match(source,/const stone = \(p, radius, m, x = 0, y = 0, z = 0, scale\) => \{\s*const object = mesh\(p, new THREE\.IcosahedronGeometry\(radius, 0\), m, x, y, z\);\s*if \(scale\) object\.scale\.set\(\.\.\.scale\); return object;\s*\};/);
  const start=source.indexOf('  function torch(statics'),end=source.indexOf('  // Shore details',start);
  assert.ok(start>=0&&end>start);
  const g=REGIONS.threshold, stones=[],statics={},moving={};
  new Function('addRegion','stone','box','cylinder','animations','M',source.slice(start,end))(
    (id,build)=>{assert.equal(id,'threshold');build(statics,moving);},
    (parent,r,m,x,y,z,scale=[1,1,1])=>{
      assert.equal(parent,statics);
      const center=[g.x+x*g.scale,g.y+y*g.scale,g.z+z*g.scale];
      const vertices=icoVertices.map(v=>v.map((q,k)=>center[k]+q*r*scale[k]*g.scale));
      const min=[0,1,2].map(k=>Math.min(...vertices.map(v=>v[k])));
      const max=[0,1,2].map(k=>Math.max(...vertices.map(v=>v[k])));
      stones.push({vertices,min,max,region:'threshold',kind:r<=1?'canopy':'gateway-stone'});
    },()=>{},()=>{},[],{},
  );
  assert.equal(stones.length,9);
  assert.equal(stones.filter(s=>s.kind==='canopy').length,4);
  return stones;
}

function stoneLaneGaps(route,stones){
  const gaps=[];
  for(let i=1;i<route.points.length;i++){
    const a=route.points[i-1],b=route.points[i],bob=route.bobAmplitude??.025;
    const low=populationHemY(Math.min(a[1],b[1])-bob,1.83),high=Math.max(a[1],b[1])+bob+1.83;
    const corners=[i-1,i].flatMap(j=>[-route.width*.44,route.width*.44].map(l=>[
      route.points[j][0]+route.laneNormals[j][0]*l,
      route.points[j][2]+route.laneNormals[j][1]*l,
    ]));
    for(const stone of stones)gaps.push(projectedGap(corners,stoneSlice(stone,low,high))-.4);
  }
  return gaps;
}

test('Threshold boulder and canopy slices clear every population lane; legacy waiting-shore overlaps',()=>{
  const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
  const stones=thresholdStones(source);
  const definition=PROCESSION_ROUTES.find(r=>r.id==='waiting-shore');
  const legacy=preparePopulationRoute({...definition,points:definition.points.map((p,i)=>i===1?[p[0],p[1],90]:p)});
  assert.ok(stoneLaneGaps(legacy,stones).some(gap=>gap<-.5),'legacy stone overlap');
  let comparisons=0;
  for(const definition of PROCESSION_ROUTES){
    const route=preparePopulationRoute(definition),gaps=stoneLaneGaps(route,stones);
    assert.ok(gaps.every(gap=>gap>1e-6),route.id+' gap '+Math.min(...gaps));
    comparisons+=gaps.length;
  }
  assert.equal(comparisons,153);
  assert.ok(Math.min(...stoneLaneGaps(preparePopulationRoute(definition),stones))>.4);
  // Stationary districts do not occupy the nine conservative full AABBs.
  const boxes=stones.map(s=>({region:s.region,kind:s.kind,
    x:(s.min[0]+s.max[0])/2,z:(s.min[2]+s.max[2])/2,
    w:s.max[0]-s.min[0],d:s.max[2]-s.min[2],bottom:s.min[1],top:s.max[1]}));
  for(const seed of [3173,1,42,112,20261208]){
    const plan=createPopulationPlan({districts:CROWD_DISTRICTS,routes:PROCESSION_ROUTES,seed});
    assert.equal(plan.total,4800);
    const {report}=surveyPopulation(plan,boxes);
    assert.equal(report.static.hits,0,'static seed '+seed);
  }
});


// Extend the survey beyond the outer porticoes to the actual inner gate
// and court constructors. Include all fixed props there (even the judges).
// The dog, moving flames and walkable inlaid route markers are separate.
function innerMasonry(source) {
  const boxes=[];
  const helperStart=source.indexOf('  function steps(');
  const helperEnd=source.indexOf('  function poplar(',helperStart);
  assert.ok(helperStart>=0 && helperEnd>helperStart);
  for(const [id,first,last] of [
    ['cerberus-gate','for (const x of [-3.5, 3.5])','// Keep all four paws'],
    ['judgement','for (const x of [-5.0','// The branching paths'],
  ]){
    const g=REGIONS[id],s={},a={},M={};
    const regionStart=source.indexOf("addRegion('"+id+"'");
    const start=source.indexOf(first,regionStart),end=source.indexOf(last,start);
    const floor=source.slice(regionStart,start).match(/const floor = (steps\(s,[^;]+\));/);
    assert.ok(regionStart>=0&&start>=0&&end>start&&floor,id);
    const add=(kind,w,h,d,x,y,z)=>boxes.push({region:id,kind,w:w*g.scale,d:d*g.scale,x:g.x+x*g.scale,z:g.z+z*g.scale,bottom:g.y+(y-h/2)*g.scale,top:g.y+(y+h/2)*g.scale});
    // Enclose rotated props in a conservative sphere-sized AABB, retaining
    // tight axis-aligned boxes for the remaining architecture.
    const box=(parent,w,h,d,m,x,y,z,rotation)=>{
      assert.equal(parent,s);
      if(rotation){const diameter=Math.hypot(w,h,d);add('rotated-box',diameter,diameter,diameter,x,y,z);}
      else add('box',w,h,d,x,y,z);
    };
    const cylinder=(parent,rt,rb,h,m,x,y,z,segments,rotation)=>{
      if(parent===a)return {}; // animated flame
      assert.equal(parent,s);
      const d=2*Math.max(rt,rb);
      if(rotation){const diameter=Math.hypot(d,h);add('rotated-cylinder',diameter,diameter,diameter,x,y,z);}
      else add('cylinder',d,h,d,x,y,z);
      return {};
    };
    const stone=(parent,r,m,x,y,z,scale=[1,1,1])=>{
      assert.equal(parent,s);add('stone',2*r*scale[0],2*r*scale[1],2*r*scale[2],x,y,z);
    };
    // Derive floor from the same step helper; do not count already surveyed
    // stairs twice. This also tracks a future change in tread height.
    const stepFloor=new Function('s','box','M',source.slice(helperStart,helperEnd)+'\nreturn '+floor[1]+';')(s,()=>{},M);
    new Function('s','a','floor','box','cylinder','stone','animations','M',
      source.slice(helperStart,helperEnd)+'\n'+source.slice(start,end))(
      s,a,stepFloor,box,cylinder,stone,[],M);
  }
  return boxes;
}

test('Inner gate and judgement fixed props clear the complete procession envelopes and sampled static/native/SVG populations',()=>{
  const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
  const boxes=innerMasonry(source);
  assert.equal(boxes.length,101);
  assert.equal(boxes.filter(b=>b.region==='cerberus-gate').length,36);
  assert.equal(boxes.filter(b=>b.region==='judgement').length,65);
  assert.ok(boxes.every(b=>[b.x,b.z,b.w,b.d,b.bottom,b.top].every(Number.isFinite)&&b.w>0&&b.d>0&&b.top>b.bottom));
  let comparisons=0;
  for(const definition of PROCESSION_ROUTES){
    const route=preparePopulationRoute(definition);
    assert.deepEqual(corridorOverlaps(route,boxes),[],route.id);
    comparisons+=(route.points.length-1)*boxes.length;
  }
  assert.equal(comparisons,1717);
  for(const seed of [3173,1,42,112,20261208]){
    const plan=createPopulationPlan({districts:CROWD_DISTRICTS,routes:PROCESSION_ROUTES,seed});
    assert.equal(plan.total,4800);
    const {report,examples}=surveyPopulation(plan,boxes);
    assert.deepEqual(examples,{});
    for(const [kind,row] of Object.entries(report)){
      assert.ok(row.checks>0,kind);
      assert.equal(row.hits,0,seed+' '+kind);
    }
  }
});


// Unlike fixed masonry, the six flames occupy an interval of space over time.
// Bound the entire sweep from the authored scale/lean law and anchored base,
// then screen the shared native/SVG crowd. This is conservative, not mesh CCD.
test('Animated threshold, gate and court flames clear complete procession lanes and sampled populations',()=>{
  const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
  const start=source.indexOf('  function steps('),end=source.indexOf('  function poplar(',start);
  assert.ok(start>=0&&end>start);
  const helper=source.slice(start,end);
  const scaleLaw=helper.match(/const scale = ([\d.]+) \+ Math\.sin\(time \* [\d.]+ \+ phase\) \* ([\d.]+);/);
  const leanLaw=helper.match(/const lean = Math\.sin\(time \* [\d.]+ \+ phase\) \* ([\d.]+);/);
  const anchorLaw=helper.match(/flame\.position\.y = y \+ ([\d.]+) \+ halfHeight \* Math\.cos\(lean\);/);
  assert.ok(scaleLaw&&leanLaw&&anchorLaw,'derive sweep from production motion');
  assert.match(helper,/const halfHeight = 0\.36 \* scale;/);
  assert.match(helper,/flame\.position\.x = x - halfHeight \* Math\.sin\(lean\);/);
  assert.match(helper,/flame\.scale\.y = scale; flame\.rotation\.z = lean;/);
  const maxScale=+scaleLaw[1]+ +scaleLaw[2],minScale=+scaleLaw[1]- +scaleLaw[2];
  const maxLean=+leanLaw[1],anchor=+anchorLaw[1];
  assert.ok(minScale>0&&maxLean>=0&&maxLean<Math.PI/2);
  const boxes=[];
  for(const [id,last] of [['threshold','\n  });'],['cerberus-gate','// Keep all four paws'],['judgement','// The branching paths']]){
    const marker="  addRegion('"+id+"', (s, a) => {";
    const begin=source.indexOf(marker),finish=source.indexOf(last,begin);
    assert.ok(begin>=0&&finish>begin,id);
    const s={},a={},animations=[],rows=[];
    const cylinder=(p,rt,rb,h,m,x,y,z)=>{
      const object={p,rt,rb,h,m,x,y,z,position:{x,y,z},scale:{x:1,y:1,z:1},rotation:{x:0,y:0,z:0}};
      rows.push(object);return object;
    };
    new Function('s','a','box','cylinder','stone','poplar','animations','M',helper+'\n'+source.slice(begin+marker.length,finish))(
      s,a,()=>{},cylinder,()=>{},()=>{},animations,new Proxy({},{get:(_,key)=>key}));
    const flames=rows.filter(o=>o.p===a&&o.m==='ember');
    assert.equal(flames.length,2,id);
    assert.equal(animations.length,flames.length,id);
    const g=REGIONS[id];
    for(const [i,flame] of flames.entries()){
      const bowl=rows.find(o=>o.p===s&&o.m==='dark'&&o.x===flame.x&&o.z===flame.z&&Math.abs(o.y-flame.y)<.5);
      assert.ok(bowl,id+' bowl');
      assert.equal(flame.h,.72);
      const radius=Math.max(flame.rt,flame.rb),length=flame.h*maxScale;
      const base=bowl.y+anchor-1.13;
      const extentX=radius+length*Math.sin(maxLean),rim=radius*Math.sin(maxLean);
      const low=base-rim,high=base+length+rim;
      assert.ok(base+rim<bowl.y+bowl.h/2&&base-rim>bowl.y-bowl.h/2,id+' seated rim');
      assert.ok(radius<bowl.rt,id+' bowl radius');
      for(const t of [0,1,2,20,45,90,115,145,86400,1796342400,1796428800,...Array.from({length:101},(_,j)=>j/8)]){
        animations[i](t);
        const angle=flame.rotation.z,half=flame.h*flame.scale.y/2;
        assert.ok(flame.scale.y>=minScale-1e-10&&flame.scale.y<=maxScale+1e-10);
        assert.ok(Math.abs(angle)<=maxLean+1e-10);
        assert.ok(Math.abs(flame.position.x+half*Math.sin(angle)-bowl.x)<1e-9);
        assert.ok(Math.abs(flame.position.y-half*Math.cos(angle)-base)<1e-9);
        assert.equal(flame.position.z,bowl.z);
        assert.equal(flame.scale.x,1);assert.equal(flame.scale.z,1);
        assert.equal(flame.rotation.x,0);assert.equal(flame.rotation.y,0);
      }
      boxes.push({region:id,kind:'animated-flame',x:g.x+bowl.x*g.scale,z:g.z+bowl.z*g.scale,
        w:2*extentX*g.scale,d:2*radius*g.scale,bottom:g.y+low*g.scale,top:g.y+high*g.scale});
    }
  }
  assert.equal(boxes.length,6);
  let comparisons=0;
  for(const definition of PROCESSION_ROUTES){
    const route=preparePopulationRoute(definition);
    assert.deepEqual(corridorOverlaps(route,boxes),[],route.id);
    comparisons+=(route.points.length-1)*boxes.length;
  }
  assert.equal(comparisons,102);
  for(const seed of [3173,1,42,112,20261208]){
    const plan=createPopulationPlan({districts:CROWD_DISTRICTS,routes:PROCESSION_ROUTES,seed});
    assert.equal(plan.total,4800);
    const {report,examples}=surveyPopulation(plan,boxes);
    assert.deepEqual(examples,{});
    for(const [kind,row] of Object.entries(report)){
      assert.ok(row.checks>0,kind);
      assert.equal(row.hits,0,seed+' '+kind);
    }
  }
});

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { REGIONS, CROWD_DISTRICTS, PROCESSION_ROUTES } from '../src/world-layout.js';
import { createPopulationPlan, createVectorPopulationPlan, selectMovingSouls, soulPoseAt } from '../src/population-plan.js';

// Screen low masonry and shafts from the renderer's authored constructors.
// Conservative AABB/root-footprint screen, not a complete mesh collision test.
// The Acheron foundation is a walkable surface, not an obstacle.
export function architectureFootprints(source, regions = REGIONS) {
  const boxes = [];
  const sections = [
    ['judgement','const floor = steps(s, 11.8, 7.3, 3);','for (const x of [-5.0'],
    ['cerberus-gate','const floor = steps(s, 10.1, 5.3, 3);','for (const x of [-3.5, 3.5])'],
    ['acheron','// A long Greek portico','// One continuous lintel'],
  ];
  for (const [id, first, last] of sections) {
    const g = regions[id], start = source.indexOf(first), end = source.indexOf(last,start);
    if (start < 0 || end <= start) throw new Error('Missing architecture survey section: '+id);
    const add = (w,h,d,x,y,z,kind) => boxes.push({
      region:id,kind,w:w*g.scale,d:d*g.scale,x:g.x+x*g.scale,z:g.z+z*g.scale,
      bottom:g.y+(y-h/2)*g.scale,top:g.y+(y+h/2)*g.scale
    });
    new Function('s','steps','column','box','M',source.slice(start,end))(
      {}, (_,w,d,n,y=0)=>{
        for(let i=0;i<n;i++) add(w-i*.32,.22,d-i*.32,0,y+i*.22+.11,0,'stair');
        return y+n*.22;
      },
      (_,x,z,base,height,r)=>add(2*r,height-.25,2*r,x,base+(height-.25)/2,z,'shaft'),
      (_,w,h,d,m,x,y,z)=>{if(y-h/2<.3)add(w,h,d,x,y,z,'masonry')}, {}
    );
  }
  return boxes;
}
// Both authored silhouettes have a hem at -0.18 in nominal 1.7 units.
// The root is above the hem; using the root as the lower collision bound
// misses low obstacles that intersect the visible robe. Walkable support
// surfaces must be excluded when collecting obstacles, not by hiding hits.
export function populationHemY(rootY,height) {
  return rootY - .18 * height / 1.7;
}
export function obstacleGap(p,b,radius=.4) {
  if (populationHemY(p.y,p.height)>=b.top || p.y+p.height<=b.bottom) return Infinity;
  return Math.hypot(Math.max(0,Math.abs(p.x-b.x)-b.w/2),
    Math.max(0,Math.abs(p.z-b.z)-b.d/2))-radius;
}
export function surveyPopulation(plan,boxes,times=[0,20,45,90,115,145,86400,1796342400,1796428800]) {
  const vector=createVectorPopulationPlan(plan), moving=new Set(selectMovingSouls(vector).map(p=>p.id));
  const report={static:{checks:0,hits:0,min:Infinity},svgFrozen:{checks:0,hits:0,min:Infinity},nativeMoving:{checks:0,hits:0,min:Infinity},svgMoving:{checks:0,hits:0,min:Infinity}};
  const examples={};
  function probe(p,kind,t) {
    const row=report[kind];
    for(const b of boxes){
      row.checks++;
      const gap=obstacleGap(p,b);
      row.min=Math.min(row.min,gap);
      if(gap<0){
        row.hits++;
        const key=kind+'/'+p.zoneId+'/'+b.region;
        const sample=examples[key]??={hits:0,rootInside:0,first:{id:p.id,x:p.x,y:p.y,z:p.z,t,kind:b.kind}};
        sample.hits++;
        if(Math.abs(p.x-b.x)<b.w/2&&Math.abs(p.z-b.z)<b.d/2&&p.y>b.bottom&&p.y<b.top)sample.rootInside++;
      }
    }
  }
  for(const p of plan.records){
    if(!p.route)probe(p,'static',0);
    else for(const t of times)probe({...p,...soulPoseAt(p,t)},'nativeMoving',t);
  }
  for(const p of vector.records){
    if(!p.route)continue;
    if(!moving.has(p.id))probe(p,'svgFrozen',0);
    else for(const t of times)probe({...p,...soulPoseAt(p,t)},'svgMoving',t);
  }
  return {report,examples};
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const source=readFileSync(new URL('../src/underworld-scene.js',import.meta.url),'utf8');
  const boxes=architectureFootprints(source);
  for(const seed of [3173,1,42,112,20261208]){
    const result=surveyPopulation(createPopulationPlan({districts:CROWD_DISTRICTS,routes:PROCESSION_ROUTES,seed}),boxes);
    console.log(JSON.stringify({seed,obstacles:boxes.length,...result}));
    if(Object.values(result.report).some(r=>r.hits))process.exitCode=1;
  }
}

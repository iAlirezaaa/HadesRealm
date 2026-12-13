// Authored connections between levels, not a canonical ancient map. This file
// intentionally has no Three.js dependency: the atlas and travel UI share the
// same portals, floor coordinates and camera route as the native geometry.
const freeze = value => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze); Object.freeze(value);
  }
  return value;
};
const title = (fa, en) => ({fa, en});
export const WORLD_LEVELS = freeze([
  {id:'surface', title:title('سطح زمین','The surface'), elevation:72,
    note:title('سکوی سطح، ارتفاعِ تألیفیِ پروژه است؛ نه ارتفاعِ باستانی.','The upper precincts use an authored elevation, not an ancient measurement.')},
  {id:'underworld', title:title('قلمرو مردگان','The underworld'), elevation:3.4,
    note:title('تمام ۴۲ مرکز و بناهای موجود در جای خود می‌مانند.','All 42 existing centres and their architecture retain their coordinates.')},
  {id:'tartarus', title:title('ژرفای تارتاروس','Tartarus'), elevation:-62.8,
    note:title('محوطهٔ زندان بالاتر از کف نهاییِ شکاف در تراز ۶۸٫۶− است.','The prison court stands above the final pit floor at −68.6.')},
]);

export const TARTARUS_PASSAGE_STEPS = freeze(Array.from({length:130},(_,i)=>{
  // Exact definition retained in depths-environments.js. The section reuses
  // the same 130 tread positions, dimensions and rotation, never a shortcut.
  const t=i/129, angle=Math.PI-t*Math.PI*2.08, radius=37.3-t*7.6;
  return {index:i, position:[139+Math.cos(angle)*radius,3.38+t*(-62.8-3.38),5+Math.sin(angle)*radius*.79],
    rotationY:-angle, width:3.5, depth:1.95, thickness:.54};
}));

const port=(id,regionId,levelId,position,fa,en)=>({id,regionId,levelId,position,title:title(fa,en)});
export const WORLD_PORTALS = freeze([
  port('taenarum-surface','taenarum','surface',[-321,72,113],'دهانهٔ سطحی تاینارون','Taenarum surface mouth'),
  port('avernus-surface','avernus','surface',[-305,72,-322],'دهانهٔ سطحی آورنوس','Avernus surface mouth'),
  port('taenarum-landing','taenarum','underworld',[-321,.795,113],'پاگرد تاینارون','Taenarum landing'),
  port('avernus-landing','avernus','underworld',[-305,7.12,-322],'پاگرد غار آورنوس','Avernus cave landing'),
  port('psyche-landing','psyche-descent','underworld',[-322,5.15,296],'پاگرد روایت پسوخه','Psyche’s narrative landing'),
  port('orpheus-landing','orpheus-ascent','underworld',[-136,16.89,219.55],'بالای پلکان اورفئوس','Orpheus’s upper stair'),
  port('tartarus-rim','tartarus','underworld',[97.4,3.415,5],'آستانهٔ پلکان تارتاروس','Tartarus stair threshold'),
  port('tartarus-prison','titan-prison','tartarus',[...TARTARUS_PASSAGE_STEPS.at(-1).position],'پاگرد زندان تیتان‌ها','Titan prison landing'),
]);
const portals = new Map(WORLD_PORTALS.map(p=>[p.id,p]));
const point=id=>[...portals.get(id).position];
export const SURFACE_PRECINCTS=freeze([
  {id:'taenarum-surface',origin:point('taenarum-surface'),
    outline:[[-34,0],[-8,0],[8,0],[30,0],[34,18],[27,35],[10,41],[-13,40],[-32,29]],
    water:[[-39,35],[-32,29],[-13,40],[10,41],[27,35],[38,41],[38,58],[-39,58]],waterY:70.8},
  {id:'avernus-surface',origin:point('avernus-surface'),
    outline:[[-29,0],[-8,0],[8,0],[28,0],[36,19],[31,45],[15,56],[-15,56],[-34,42],[-37,18]],
    water:Array.from({length:32},(_,i)=>{const a=i*Math.PI/16;return[Math.cos(a)*18.5,27+Math.sin(a)*16.2];}),waterY:71.8},
]);
const checkpoint=(id,progress,fa,en)=>({id,progress,title:title(fa,en)});
const interpretation=title(
  'ارتفاع‌ها، طول تونل، پیچ‌ها و محلِ پیوند به صحنه‌های موجود، تفسیر فضاییِ پروژه‌اند. برشِ زمین برای دیدنِ مسیر است؛ منبع باستانی چنین نقشه یا تعداد طبقه‌ای تعیین نمی‌کند.',
  'Elevations, tunnel lengths, bends and joins to the existing scenes are the project’s spatial interpretation. The cutaway reveals the route; the ancient sources do not specify this map or a number of levels.');
const route=(id,fa,en,from,to,points,tradition,sources,notes,checkpoints,extra={})=>({
  id,title:title(fa,en),from,to,levels:[portals.get(from).levelId,portals.get(to).levelId],
  points,width:5.6,height:5.8,duration:24,bidirectional:true,tradition,sources:sources.map(s=>s.id),sourcePassages:sources,
  designNote:interpretation,notes,checkpoints,...extra,
});

export const WORLD_PASSAGES = freeze([
  route('taenarum-descent','فرود تاینارون','Taenarum descent','taenarum-surface','taenarum-landing',[
    point('taenarum-surface'),[-321,69,98],[-343,59,70],[-373,44,51],
    [-394,28,70],[-382,16,96],[-348,7,92],[-321,3.6,98],point('taenarum-landing'),
  ],title('سنت یونانی و روایت محلی','Greek mythographic and regional'),[
    {id:'geo-apollodorus2',passage:'2.5.12'},{id:'geo-pausanias3',passage:'3.25.4–6'},
  ],title('پاوسانیاس وجودِ راه واقعیِ زیرزمینی را محل تردید می‌داند. برگشت از همین راه امکان ناوبریِ پروژه است؛ آپولودوروس خروج هراکلس را از ترویزن نقل می‌کند.',
    'Pausanias questions an actual underground road. Reversing this route is a navigation option: Apollodorus places Heracles’s ascent at Troezen.'),[
    checkpoint('surface',0,'دهانهٔ ساحلی','Coastal mouth'),checkpoint('descent',.33,'گالری سنگی','Rock gallery'),
    checkpoint('deep-turn',.67,'پیچ زیرِ سنگ','Turn beneath the rock'),checkpoint('landing',1,'پاگرد جهان زیرین','Underworld landing'),
  ]),
  route('avernus-descent','فرود آورنوس','Avernus descent','avernus-surface','avernus-landing',[
    point('avernus-surface'),[-305,69,-337],[-330,59,-359],[-363,45,-350],
    [-383,30,-324],[-367,17,-301],[-336,13,-292],[-300,10,-302],
    [-283,9,-322],[-289,8.3,-341],[-305,7.7,-345],point('avernus-landing'),
  ],title('بازخوانی ادبی رومی','Roman literary reception'),[
    {id:'geo-aeneid-avernus',passage:'Aeneid 6.236–263'},{id:'geo-aeneid-bough',passage:'6.136–148'},
  ],title('سیبیل و آئنیاس به روایت رومی تعلق دارند. برگشتِ دوربین در این تونل، پایانِ سفرِ آئنیاس در متن را بازسازی نمی‌کند و شاخهٔ زرین شرط ورود کاربر نیست.',
    'The Sibyl and Aeneas belong to the Roman account. Reverse camera travel does not reconstruct Aeneas’s literary exit, and the golden bough is not an access requirement.'),[
    checkpoint('lake',0,'دهانهٔ کنار دریاچه','Lakeside mouth'),checkpoint('vault',.34,'طاقِ فرود','Descending vault'),
    checkpoint('turn',.70,'پیچِ راه سیبیل','Turn on the Sibyl’s route'),checkpoint('landing',1,'پاگرد رومی','Roman landing'),
  ]),
  route('psyche-katabasis','فرودِ روایی پسوخه','Psyche’s literary descent','taenarum-surface','psyche-landing',[
    point('taenarum-surface'),[-321,69,98],[-345,62,91],[-375,52,125],
    [-382,40,179],[-376,26,238],[-360,14,286],[-342,8,314],[-322,6.5,313],point('psyche-landing'),
  ],title('آپولیوس؛ روایت ادبی رومی','Apuleius; Roman literary reception'),[
    {id:'apuleius-ass6',passage:'6.18–21'},
  ],title('پسوخه از تاینارون وارد می‌شود و از همان راه بازمی‌گردد. این شاخهٔ نمایشی به صحنهٔ موجودِ صندوق می‌رسد؛ ورودی تاریخیِ سومی ساخته نشده است. سکه و خوراک، تکلیف یا شرطِ دسترسی کاربر نیستند.',
    'Psyche enters at Taenarum and returns by the same route. This staged branch joins the existing casket scene; it is not a third historical entrance. Coins and food are not tasks or access requirements.'),[
    checkpoint('taenarum',0,'همان دهانهٔ تاینارون','The same Taenarum mouth'),checkpoint('passage',.32,'راهِ امانت','Passage of the entrusted box'),
    checkpoint('lower',.70,'گالریِ پایین','Lower gallery'),checkpoint('casket',1,'پیوستن به صحنهٔ صندوق','Join the casket scene'),
  ],{duration:29}),
  route('orpheus-return','راه بازگشت اورفئوس','Orpheus’s return','orpheus-landing','taenarum-surface',[
    point('orpheus-landing'),[-136,18.5,208],[-155,26,192],[-190,36,184],
    [-232,47,175],[-277,56,173],[-319,60,175],[-367,62,154],
    [-367,65,114],[-350,68,90],[-321,70.5,98],point('taenarum-surface'),
  ],title('اسطوره‌نگاری یونانی؛ بازخوانی رومی','Greek mythography; Roman reception'),[
    {id:'apollodorus-1',passage:'1.3.2'},{id:'geo-ovid10',passage:'Metamorphoses 10.11–63'},
  ],title('اووید از ورودی تایناری نام می‌برد؛ وصل‌کردن پلکانِ نمایشی به همان دهانه انتخابِ فضایی پروژه است. نگاه یا حرکتِ کاربر سرنوشت اورودیکه را تغییر نمی‌دهد.',
    'Ovid names the Taenarian entrance. Joining the staged ascent to that mouth is an authored spatial choice. The visitor’s look or movement does not change Eurydice’s fate.'),[
    checkpoint('stair',0,'بالای پلکان موجود','Top of the retained stair'),checkpoint('ascent',.34,'راهِ سربالایی','Rising gallery'),
    checkpoint('light',.72,'نزدیکِ روشنایی','Approaching the light'),checkpoint('surface',1,'دهانهٔ تاینارون','Taenarum mouth'),
  ],{duration:27}),
  route('tartarus-descent','پلکانِ ژرفای تارتاروس','The stair into Tartarus','tartarus-rim','tartarus-prison',[
    point('tartarus-rim'),...TARTARUS_PASSAGE_STEPS.map(s=>[...s.position]),
  ],title('ژرفای هومری و هزیودی؛ مسیر تألیفی','Homeric and Hesiodic depth; authored stair'),[
    {id:'geo-iliad8',passage:'8.13–16'},{id:'geo-theogony',passage:'713–744; 807–819'},
  ],title('همان ۱۳۰ پله و همان کفِ زندان استفاده می‌شوند. عمقِ ۷۲ واحد، اندازهٔ طراحی است؛ زندان تیتان‌ها با کیفر انسانی یا طبقاتِ نه‌گانه یکی نیست.',
    'This route uses the same 130 treads and prison floor. The 72-unit pit depth is a design measure; the Titan prison is distinct from human punishments and is not a nine-level scheme.'),[
    checkpoint('rim',0,'آستانهٔ لبه','Rim threshold'),checkpoint('terrace',.25,'تراس نخست','First terrace'),
    checkpoint('depth',.62,'درون شکاف','Inside the chasm'),checkpoint('prison',1,'کف محوطهٔ زندان','Prison court floor'),
  ],{width:3.5,height:8,duration:30,floorKind:'retained-treads'}),
]);

export const WORLD_THRESHOLDS = freeze([
  {id:'sun-threshold',regionId:'dream-gates',levelId:'underworld',kind:'literary-threshold',
    title:title('دروازه‌های خورشید','The Gates of the Sun'),sources:['geo-odyssey24'],sourcePassages:[{id:'geo-odyssey24',passage:'24.10–14'}],
    note:title('در اودیسهٔ ۲۴، این دروازه‌ها در راه هرمس و روان‌ها می‌آیند؛ با شاخ و عاج یکی نیستند. گذرگاه حمل‌ونقل تازه‌ای به متن نسبت داده نشده است.',
      'Odyssey 24 places these gates along Hermes’s route with the shades. They are distinct from horn and ivory; this display adds no new transport link.')},
  {id:'dream-threshold',regionId:'horn-ivory-gates',levelId:'underworld',kind:'literary-threshold',
    title:title('دروازه‌های شاخ و عاج','The Gates of Horn and Ivory'),sources:['geo-odyssey19'],sourcePassages:[{id:'geo-odyssey19',passage:'19.560–569'}],
    note:title('پنه‌لوپه شاخ و عاج را در توضیح رؤیاها می‌آورد؛ این دو ورودی عمومیِ همهٔ روان‌ها نیستند.',
      'Penelope uses horn and ivory to distinguish dreams. These gates are not presented as a universal entrance for the dead.')},
]);

const passageMap=new Map(WORLD_PASSAGES.map(p=>[p.id,p]));
export const getPassage=id=>passageMap.get(id)||null;
export const getPortal=id=>portals.get(id)||null;
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>b[i]-v));
const normalize=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n);};
const clamp=t=>Math.max(0,Math.min(1,Number.isFinite(t)?t:0));

// Quadratic corner fillets stay within their control-point triangle. Unlike
// an unconstrained cardinal spline they cannot overshoot a mouth or a level.
function roundedPath(points,maxStep=1.5){
  const result=[[...points[0]]];
  const line=to=>{const from=result.at(-1),n=Math.max(1,Math.ceil(distance(from,to)/maxStep));for(let j=1;j<=n;j++)result.push(lerp(from,to,j/n));};
  for(let i=1;i<points.length-1;i++){
    const a=points[i-1],b=points[i],c=points[i+1],ab=distance(a,b),bc=distance(b,c);
    const trim=Math.min(10,ab*.42,bc*.42),entry=lerp(b,a,trim/ab),exit=lerp(b,c,trim/bc);
    line(entry);const n=Math.max(3,Math.ceil((distance(entry,b)+distance(b,exit))/maxStep));
    for(let j=1;j<=n;j++){const t=j/n;result.push(entry.map((v,k)=>(1-t)**2*v+2*(1-t)*t*b[k]+t*t*exit[k]));}
  }
  line(points.at(-1));return result;
}
function pathRecord(p){
  const points=p.floorKind==='retained-treads'?p.points.map(v=>[...v]):roundedPath(p.points),distances=[0];
  for(let i=1;i<points.length;i++)distances.push(distances.at(-1)+distance(points[i-1],points[i]));
  const sections=points.map((center,i)=>{
    const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],direction=normalize([b[0]-a[0],0,b[2]-a[2]]),normal=[direction[2],0,-direction[0]];
    return {center,left:center.map((v,k)=>v+normal[k]*p.width/2),right:center.map((v,k)=>v-normal[k]*p.width/2),normal,direction};
  });
  return {points,distances,length:distances.at(-1),sections};
}
const paths=new Map(WORLD_PASSAGES.map(p=>[p.id,freeze(pathRecord(p))]));
export const getPassagePath=id=>paths.get(id)||null;

export function tartarusTreadHeight(x,z){
  let y=-Infinity;
  if(x>=91.4&&x<=103.4&&z>=1.75&&z<=8.25)y=3.415;
  if(x>=108.5&&x<=169.5&&z>=-18.5&&z<=14.5)y=Math.max(y,-62.8);
  for(const s of TARTARUS_PASSAGE_STEPS){
    const dx=x-s.position[0],dz=z-s.position[2],c=Math.cos(s.rotationY),sn=Math.sin(s.rotationY);
    if(Math.abs(c*dx-sn*dz)<=s.width/2+1e-8&&Math.abs(sn*dx+c*dz)<=s.depth/2+1e-8)y=Math.max(y,s.position[1]);
  }
  return y;
}
function sampleDistance(path,d){
  d=Math.max(0,Math.min(path.length,d));let hi=path.distances.length-1,lo=1;
  while(lo<hi){const mid=(lo+hi)>>1;if(path.distances[mid]<d)lo=mid+1;else hi=mid;}
  const i=lo,a=path.points[i-1],b=path.points[i],span=path.distances[i]-path.distances[i-1]||1;
  return {floor:lerp(a,b,(d-path.distances[i-1])/span),direction:normalize(b.map((v,k)=>v-a[k]))};
}

export function samplePassage(id,progress=0,{reverse=false,eyeHeight=1.7}={}){
  const passage=getPassage(id),path=paths.get(id);if(!passage||!path)return null;
  const p=clamp(progress),d=(reverse?1-p:p)*path.length,sample=sampleDistance(path,d);
  if(passage.floorKind==='retained-treads'){
    const top=tartarusTreadHeight(sample.floor[0],sample.floor[2]);if(Number.isFinite(top))sample.floor[1]=top;
  }
  const direction=sample.direction.map(v=>reverse?-v:v),eye=Number.isFinite(eyeHeight)?Math.max(.4,eyeHeight):1.7;
  const position=[sample.floor[0],sample.floor[1]+eye,sample.floor[2]],nextDistance=d+(reverse?-1:1)*6;
  let ahead=sampleDistance(path,nextDistance).floor;
  if(nextDistance<0||nextDistance>path.length)ahead=sample.floor.map((v,k)=>v+direction[k]*6);
  const target=[ahead[0],ahead[1]+eye,ahead[2]];
  const levelId=id==='tartarus-descent'?(sample.floor[1]<0?'tartarus':'underworld'):(sample.floor[1]>54?'surface':'underworld');
  return {floor:sample.floor,position,target,direction,levelId,progress:p,distance:d,length:path.length};
}

// Keep the intermediate Tartarus waymarks on the inner edge of a real tread.
// The generic corridor offset exceeds the width of the exposed spiral stair.
export function tartarusCheckpointLocation(progress){
  const pose=samplePassage('tartarus-descent',progress);
  const horizontal=Math.hypot(pose.direction[0],pose.direction[2])||1;
  if(progress===0||progress===1)return [pose.floor[0]+pose.direction[2]/horizontal*2.6,pose.floor[1],pose.floor[2]-pose.direction[0]/horizontal*2.6];
  const distanceTo=s=>Math.hypot(...s.position.map((v,k)=>v-pose.floor[k]));
  const tread=TARTARUS_PASSAGE_STEPS.reduce((best,s)=>distanceTo(s)<distanceTo(best)?s:best);
  // Rotation's local +X is outward. Leave the outer bronze posts untouched.
  return [tread.position[0]-1.3*Math.cos(tread.rotationY),tread.position[1],tread.position[2]+1.3*Math.sin(tread.rotationY)];
}

// The section waymarks stand on the top of the actual outer foundation,
// not on the corridor centreline. Keep the four corners inside the support
// even at portal ends, and seat the vertical stone into the sloping surface.
export function tunnelCheckpointLocation(id,progress){
  const path=getPassagePath(id);
  if(!path||getPassage(id).floorKind==='retained-treads')return null;
  const d=Math.max(.65,Math.min(path.length-.65,clamp(progress)*path.length));
  const i=path.distances.findIndex(v=>v>=d);
  const t=(d-path.distances[i-1])/(path.distances[i]-path.distances[i-1]);
  const edge=(s,offset)=>s.left.map((v,k)=>v+s.normal[k]*offset);
  const loc=lerp(edge(path.sections[i-1],.8),edge(path.sections[i],.8),t);
  // Same diagonal as closedWall/upQuad in passage-environments. An
  // interpolated centre height alone misses the downhill corners.
  const height=(x,z,a,b,c)=>{
    const det=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
    if(Math.abs(det)<1e-10)return -Infinity;
    const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/det;
    const v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/det,w=1-u-v;
    return Math.min(u,v,w)>=-1e-8?u*a[1]+v*b[1]+w*c[1]:-Infinity;
  };
  const heights=[];
  for(const dx of [-.15,.15])for(const dz of [-.15,.15]){
    let y=-Infinity;
    for(let j=1;j<path.sections.length;j++){
      const a=path.sections[j-1],b=path.sections[j],A=edge(a,.45),B=edge(b,.45),C=edge(a,1.15),D=edge(b,1.15);
      y=Math.max(y,height(loc[0]+dx,loc[2]+dz,A,B,C),height(loc[0]+dx,loc[2]+dz,B,D,C));
    }
    heights.push(y);
  }
  if(!heights.every(Number.isFinite))throw new RangeError('Unsupported tunnel waymark: '+id);
  return [loc[0],Math.min(...heights)-.015,loc[2]];
}

export function passageOverview(id,aspect=1.6){
  const p=getPassage(id),path=paths.get(id);if(!p)return null;
  const bounds=[[-Infinity,-Infinity,-Infinity],[Infinity,Infinity,Infinity]];
  // Exact route envelope plus upper/lower contexts, not the entire country.
  bounds[0]=[0,1,2].map(k=>Math.min(...path.points.map(v=>v[k]))-(k===1?3:14));
  bounds[1]=[0,1,2].map(k=>Math.max(...path.points.map(v=>v[k]))+(k===1?16:14));
  for(const endpoint of[getPortal(p.from),getPortal(p.to)])if(endpoint.levelId==='surface'){
    const e=endpoint.position,min=[e[0]-39,e[1]-10,e[2]-8],max=[e[0]+39,e[1]+18,e[2]+58];
    for(let k=0;k<3;k++){bounds[0][k]=Math.min(bounds[0][k],min[k]);bounds[1][k]=Math.max(bounds[1][k],max[k]);}
  }
  if(p.id==='tartarus-descent'){
    bounds[0]=[90,-68.6,-32];bounds[1]=[184,22,40];
  }
  if(p.id==='orpheus-return')bounds[0][1]=Math.min(bounds[0][1],8.05);
  const target=bounds[0].map((v,k)=>(v+bounds[1][k])/2),span=bounds[0].map((v,k)=>bounds[1][k]-v);
  const main=span[0]>span[2]?[1,0,0]:[0,0,1];
  const bearing=aspect<.8?normalize([main[0]*1.1,.7,main[2]*1.1]):normalize([main[2]*.35,.8,main[0]+main[2]*.15]);
  const radius=Math.hypot(...span)/2,dist=radius/Math.sin(43*Math.PI/360)*Math.max(1,.75/Math.max(.3,aspect));
  return {target,position:target.map((v,k)=>v+bearing[k]*dist),bounds};
}

export function passageSurfaceView(id='taenarum-descent',aspect=1.6){
  const passage=getPassage(id)||WORLD_PASSAGES[0];
  const endpoint=[getPortal(passage.from),getPortal(passage.to)].find(p=>p.levelId==='surface')||getPortal(passage.from);
  if(endpoint.levelId!=='surface')return {target:[106,1,6],position:[75,27,46],bounds:[[90,-2,-10],[111,22,17]]};
  const p=endpoint.position,bounds=[[p[0]-39,p[1]-10,p[2]-8],[p[0]+39,p[1]+18,p[2]+58]];
  const target=[p[0],p[1]+3,p[2]+10],factor=aspect<.8?1.6:1;
  return {target,position:[p[0]+56*factor,p[1]+58*factor,p[2]+86*factor],bounds};
}

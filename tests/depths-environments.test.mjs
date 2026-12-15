import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Projector } from 'three/addons/renderers/Projector.js';
import { createDepthsEnvironments, DEPTHS_VIEWS } from '../src/depths-environments.js';
import { WORLD_CONNECTIONS, WORLD_LANDFORMS, RIVER_REACHES, stripSections } from '../src/world-geography.js';
import { riverBankVertices, riverDeckVertices } from '../src/world-relief.js';
import { MYTH_EPISODES } from '../src/myth-episodes.js';
import { createSovereignArchitecture } from '../src/underworld-architecture.js';

const transforms = root => {
  const values=[];root.traverse(o=>values.push(...o.matrixWorld.elements,Number(o.visible)));return values;
};
const rayTo = (from,to,objects) => {
  const a=new THREE.Vector3(...from),b=to.isVector3?to:new THREE.Vector3(...to),d=b.clone().sub(a);
  return new THREE.Raycaster(a,d.clone().normalize(),0,d.length()-.12).intersectObjects(objects,true);
};

test('the three depths settings retain real bounded geometry and separately counted divine figures in both render paths',()=>{
  const native=createDepthsEnvironments({parent:new THREE.Group(),webgl:true});
  const vector=createDepthsEnvironments({parent:new THREE.Group(),webgl:false});
  assert.deepEqual(native.getInfo(),vector.getInfo());
  const info=native.getInfo();
  assert.deepEqual(info.regions,['tartarus','titan-prison','phlegethon']);
  assert.deepEqual(info.guardians.map(g=>g.name),['Briareos','Kottos','Gyes']);
  info.guardians.forEach(g=>{assert.equal(g.arms,100);assert.equal(g.heads,50);assert.equal(g.movingArms,2);assert.equal(g.movingHeads,1);assert.ok(g.height>16&&g.height<22);});
  assert.equal(info.captiveFigures,2);assert.equal(info.observers,4);
  assert.ok(info.triangles<30000);assert.ok(info.movingTriangles<2500);assert.ok(info.staticMeshes<60);
  for(const env of[native,vector]){
    const bounds=new THREE.Box3().setFromObject(env.root);
    assert.ok(bounds.min.y<=-68.4&&bounds.min.y>=-68.6,'the floor stays in the existing 72-unit hole');
    assert.ok(bounds.min.x>=90&&bounds.max.x<230&&bounds.max.z<41,'no geometry spills onto the Acheron crossing');
    env.root.traverse(o=>{if(o.isMesh){assert.ok(!o.isInstancedMesh);assert.ok([...o.geometry.getAttribute('position').array].every(Number.isFinite));}});
    env.dispose();
  }
});

test('the guardians, bonds and fiery water share caller time and pause without independent loops',()=>{
  const env=createDepthsEnvironments({parent:new THREE.Group(),webgl:false});
  env.update(3);const initial=env.motionRoots.map(transforms);
  env.update(15.1);env.motionRoots.forEach((root,i)=>assert.notDeepEqual(transforms(root),initial[i],root.name));
  const held=env.motionRoots.map(transforms);
  env.update(15.1);assert.deepEqual(env.motionRoots.map(transforms),held);
  env.update(65,50,false);assert.deepEqual(env.motionRoots.map(transforms),held,'paused updates must not advance any member or current');
  env.update(NaN);assert.deepEqual(env.motionRoots.map(transforms),held);
  for(const time of[-4,0,100000]){env.update(time);env.root.traverse(o=>assert.ok([...o.matrixWorld.elements].every(Number.isFinite)));}
  env.dispose();
});

test('the spiral descent has continuous treads and arrives at the prison floor',()=>{
  const env=createDepthsEnvironments({parent:new THREE.Group(),webgl:false});
  const stairs=env.root.getObjectByName('tartarus-descent'),court=env.root.getObjectByName('titan-prison-court');
  const sample=t=>{
    const a=Math.PI-t*Math.PI*2.08,r=37.3-t*7.6;
    return new THREE.Vector3(139+Math.cos(a)*r,3.38+t*(-62.8-3.38),5+Math.sin(a)*r*.79);
  };
  for(let i=0;i<258;i++){
    const point=sample(i/257),ray=new THREE.Raycaster(point.clone().add(new THREE.Vector3(0,.7,0)),new THREE.Vector3(0,-1,0),0,1.6);
    assert.ok(ray.intersectObject(stairs,true).length,`missing tread along the descent at ${i}/257`);
  }
  const last=sample(1),ray=new THREE.Raycaster(last.clone().add(new THREE.Vector3(0,1,0)),new THREE.Vector3(0,-1,0),0,3);
  const tread=ray.intersectObject(stairs,true)[0];
  // The court no longer duplicates the tread's own coplanar top.
  assert.ok(tread);assert.equal(ray.intersectObject(court,true).length,0);
  const adjacent=new THREE.Raycaster(new THREE.Vector3(113,-61.8,last.z),new THREE.Vector3(0,-1,0),0,1.5);
  const floor=adjacent.intersectObject(court,true)[0];
  assert.ok(floor);assert.ok(Math.abs(tread.point.y-floor.point.y)<.01,'the final tread must meet the court without a drop');
  env.dispose();
});


test('the regional Titan court has a recessed solid footing connected to its own pit floor in both render paths',()=>{
  for(const webgl of [true,false]){
    const env=createDepthsEnvironments({parent:new THREE.Group(),webgl});
    env.root.updateMatrixWorld(true);
    const court=env.root.getObjectByName('titan-prison-court');
    const stairs=env.root.getObjectByName('tartarus-descent');
    const batches=court.children.filter(o=>o.isMesh&&o.renderOrder===-8.14);
    assert.equal(batches.length,1,'footing and deck share their existing batch');
    const hit=(objects,x,y,z,dir)=>new THREE.Raycaster(new THREE.Vector3(x,y,z),new THREE.Vector3(0,dir,0),0,.12).intersectObjects(objects,true)[0];
    for(const dx of [-26.9,0,26.9])for(const dz of [-12.9,0,12.9]){
      const x=139+dx,z=-2+dz;
      const top=hit(batches,x,-65.57,z,-1);
      const bottom=hit(batches,x,-68.55,z,1);
      const pit=hit([stairs],x,-68.45,z,-1);
      assert.ok(top&&Math.abs(top.point.y+65.575)<.001,'footing top overlaps deck');
      assert.ok(bottom&&Math.abs(bottom.point.y+68.525)<.001,'footing underside overlaps pit floor');
      assert.ok(pit&&Math.abs(pit.point.y+68.5)<.001,'regional pit floor exists under footing');
    }
    env.dispose();
  }
});

test('the two lower Hundred-Hander plinths seat on the Titan court without intruding on the spiral',()=>{
  for(const webgl of [true,false]){
    const env=createDepthsEnvironments({parent:new THREE.Group(),webgl});
    env.root.updateMatrixWorld(true);
    try{
      const court=env.root.getObjectByName('titan-prison-court');
      const stairs=env.root.getObjectByName('tartarus-descent');
      const plinths=court.children.filter(o=>o.isMesh&&o.renderOrder===-8.10);
      const deck=court.children.filter(o=>o.isMesh&&o.renderOrder===-8.14);
      assert.equal(plinths.length,1,'new piers share the plinth batch');
      assert.equal(deck.length,1);
      const hit=(objects,x,y,z,dir,far=.12)=>new THREE.Raycaster(new THREE.Vector3(x,y,z),new THREE.Vector3(0,dir,0),0,far).intersectObjects(objects,true);
      const at=(hits,y,label)=>assert.ok(hits[0]&&Math.abs(hits[0].point.y-y)<.001,label);
      for(const [cx,cz] of [[116,-1],[160,0]])for(const dx of [-3.9,0,3.9])for(const dz of [-3.9,0,3.9]){
        const x=cx+dx,z=cz+dz;
        at(hit(plinths,x,-60.16,z,-1),-60.175,'pier reaches underside of plinth');
        at(hit(plinths,x,-60.225,z,1),-60.2,'original plinth underside is retained');
        at(hit(plinths,x,-62.85,z,1),-62.825,'pier extends into the deck');
        at(hit(deck,x,-62.7,z,-1,.25),-62.8,'court surface remains present beneath pier');
        assert.equal(hit([stairs],x,-60.15,z,-1,2.7).length,0,'pier footprint is clear of staircase geometry');
      }
    }finally{env.dispose();}
  }
});


test('the rear Tartarus terraces and bronze rims have solid undersides and closed radial ends in both render paths',()=>{
  for(const webgl of [true,false]){
    const env=createDepthsEnvironments({parent:new THREE.Group(),webgl});
    try{
      env.root.updateMatrixWorld(true);
      const stairs=env.root.getObjectByName('tartarus-descent');
      const batches=order=>stairs.children.filter(o=>o.isMesh&&o.renderOrder===order);
      const hit=(objects,from,dir,far=.1)=>new THREE.Raycaster(new THREE.Vector3(...from),new THREE.Vector3(...dir),0,far).intersectObjects(objects,true)[0];
      for(const [y,inner,outer] of [[-13,32,38.2],[-32,30,37.5],[-50,28,36]]){
        for(const [i,o,Y,t,order] of [[inner,outer,y,1.5,-8.12],[outer-.22,outer,y+.06,.17,-8.10]]){
          const objects=batches(order),r=(i+o)/2;
          assert.equal(objects.length,1,'terraces retain their original painter batches');
          for(let j=0;j<24;j++){
            const a=Math.PI+j*Math.PI/24,b=a+Math.PI/24;
            const x=139+r*(Math.cos(a)+Math.cos(b))/2,z=5+r*.79*(Math.sin(a)+Math.sin(b))/2;
            const underside=hit(objects,[x,Y-t-.05,z],[0,1,0]);
            assert.ok(underside&&Math.abs(underside.point.y-(Y-t))<.001&&underside.face.normal.y<-.99,'solid downward-facing underside');
            const top=hit(objects,[x,Y+.05,z],[0,-1,0]);
            assert.ok(top&&Math.abs(top.point.y-Y)<.001&&top.face.normal.y>.99,'original upward-facing terrace');
          }
          for(const sign of [-1,1]){
            const end=hit(objects,[139+sign*r,Y-t/2,5.05],[0,0,-1]);
            assert.ok(end&&Math.abs(end.point.z-5)<.001&&end.face.normal.z>.99,'closed radial end facing the open cut');
          }
        }
      }
      // Gyes is not wholly suspended: the rear of the original plinth is
      // embedded into the middle terrace, while its front is a cantilever.
      const court=env.root.getObjectByName('titan-prison-court');
      const plinths=court.children.filter(o=>o.isMesh&&o.renderOrder===-8.10);
      for(const dx of [-7,0,7])for(const dz of [-28,-27]){
        const x=139+dx,z=5+dz;
        const terrace=hit(batches(-8.12),[x,-31.95,z],[0,-1,0]);
        const plinth=hit(plinths,[x,-34.25,z],[0,1,0]);
        assert.ok(terrace&&Math.abs(terrace.point.y+32)<.001,'rear plinth intersects the middle terrace');
        assert.ok(plinth&&Math.abs(plinth.point.y+34.2)<.001,'original plinth underside extends below the terrace');
      }
      assert.equal(hit(batches(-8.12),[139,-31.95,-16],[0,-1,0]),undefined,'front cantilever does not create a false terrace across the pit');
    }finally{env.dispose();}
  }
});


test('the two suspended prison bonds attach to the upper cross-band throughout their sway in both render paths',()=>{
  for(const webgl of [true,false]){
    const env=createDepthsEnvironments({parent:new THREE.Group(),webgl});
    try{
      const court=env.root.getObjectByName('titan-prison-court');
      const bronze=court.children.filter(o=>o.isMesh&&o.renderOrder===-8.03&&o.material.color.getHexString()==='66523a');
      assert.equal(bronze.length,1,'lugs and cross-bands retain one existing batch');
      const hit=(from,dir,far)=>new THREE.Raycaster(new THREE.Vector3(...from),new THREE.Vector3(...dir),0,far).intersectObjects(bronze,true)[0];
      for(const side of [-1,1]){
        const x=139+side*11;
        for(const dx of [-.10,0,.10]){
          const front=hit([x+dx,-34.70,-3.60],[0,0,-1],.2);
          const underside=hit([x+dx,-34.93,-4.10],[0,1,0],.15);
          const backing=hit([x+dx,-34.16,-4.90],[0,-1,0],.15);
          assert.ok(front&&Math.abs(front.point.z+3.65)<.001,'bronze lug extends to the suspended link');
          assert.ok(underside&&Math.abs(underside.point.y+34.88)<.001,'lug underside seats the link');
          assert.ok(backing&&Math.abs(backing.point.y+34.21)<.001,'upper cross-band remains in place');
        }
        const strand=env.root.getObjectByName('hanging-bronze-bond-'+side);
        assert.equal(strand.children.length,9,'original links retained');
        for(const time of [0,3,6,12,19,30,60,100000]){
          env.update(time);
          const link=strand.children[0],vertices=link.geometry.getAttribute('position');
          let seated=false;
          for(let i=0;i<vertices.count;i++){
            const v=link.localToWorld(new THREE.Vector3().fromBufferAttribute(vertices,i));
            if(Math.abs(v.x-x)<.13&&v.y>-34.87&&v.y<-34.59&&v.z>-5.04&&v.z<-3.66){seated=true;break;}
          }
          assert.ok(seated,'first link intersects the fixed lug at time '+time);
          assert.ok(new THREE.Box3().setFromObject(strand.children[1]).max.y<-34.88,'second link is not buried in the mount');
        }
      }
    }finally{env.dispose();}
  }
});

test('adjacent suspended prison links interlock through their apertures without solid overlap during sway',()=>{
  for(const webgl of [true,false]){
    const env=createDepthsEnvironments({parent:new THREE.Group(),webgl});
    try{
      for(const time of [0,6,19,100000]){
        env.update(time);
        env.root.updateMatrixWorld(true);
        for(const side of [-1,1]){
          const strand=env.root.getObjectByName('hanging-bronze-bond-'+side);
          assert.equal(strand.children.length,9);
          // The first offset is -0 from -i * .55; it is exactly at the pivot.
          // Normalize its sign only, not its magnitude or any clearance tolerance.
          assert.equal(Math.abs(strand.children[0].position.y),0,'anchor link stays fixed at pivot');
          const ray=(link,x,y,z,dy)=>{
            const from=strand.localToWorld(new THREE.Vector3(x,y,z));
            const dir=new THREE.Vector3(0,dy,0).transformDirection(strand.matrixWorld);
            const hit=new THREE.Raycaster(from,dir,0,.6).intersectObject(link,false)[0];
            return hit&&strand.worldToLocal(hit.point.clone()).y;
          };
          for(let i=0;i<8;i++){
            const upper=strand.children[i],lower=strand.children[i+1];
            const u=upper.position.y,l=lower.position.y;
            assert.ok(Math.abs(u-l-.55)<1e-8,'interlocking pitch is retained');
            for(const x of [-.06,-.03,0,.03,.06])for(const z of [-.06,-.03,0,.03,.06]){
              // From each aperture toward the adjacent link: the first hit
              // is the inner face of the solid tube, in strand coordinates.
              const upperInner=ray(upper,x,u,z,-1);
              const lowerInner=ray(lower,x,l,z,1);
              assert.ok(Number.isFinite(upperInner)&&Number.isFinite(lowerInner),'both inner faces must exist');
              assert.ok(lowerInner-upperInner>=.001,'adjacent tubes must not interpenetrate');
              if(x===0&&z===0)assert.ok(Math.abs(lowerInner-upperInner-.002)<.0001,'closest contact retains only the designed clearance');
            }
            // The outer apex is a shared vertex of the faceted torus.
            // An exact-axis front-face ray can miss it after world transforms.
            // Check the exact vertex extents in strand space AND four nearby
            // non-axis rays, preserving the original strict overlap condition.
            const reach=(link,sign)=>{
              const vertices=link.geometry.getAttribute('position');
              let edge=sign*Infinity;
              for(let j=0;j<vertices.count;j++){
                const y=new THREE.Vector3().fromBufferAttribute(vertices,j).applyMatrix4(link.matrix).y;
                edge=sign>0?Math.min(edge,y):Math.max(edge,y);
              }
              return edge;
            };
            const upperMin=reach(upper,1),lowerMax=reach(lower,-1);
            const overlaps=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&b>a&&a>l&&b<u;
            assert.ok(overlaps(upperMin,lowerMax),'exact vertex extents retain overlapping vertical reach');
            for(const [x,z] of [[.003,.007],[-.003,.007],[.007,-.003],[-.007,-.003]]){
              const upperOuter=ray(upper,x,u-.6,z,1);
              const lowerOuter=ray(lower,x,l+.6,z,-1);
              assert.ok(overlaps(upperOuter,lowerOuter),'adjacent links retain overlapping vertical reach off the shared vertex');
            }
            if(i<7)assert.ok(u-strand.children[i+2].position.y>2*.555*.8,'nonadjacent links are vertically separate');
          }
        }
      }
    }finally{env.dispose();}
  }
});

test('curated depth views and original myths remain clear of the new environment and legacy eastern facades',()=>{
  const parent=new THREE.Group(),env=createDepthsEnvironments({parent,webgl:false});
  const legacy=createSovereignArchitecture({parent,webgl:false});parent.updateMatrixWorld(true);
  for(const [id,views]of Object.entries(DEPTHS_VIEWS)){
    assert.equal(Object.keys(views).length,3);
    for(const [name,view]of Object.entries(views)){
      assert.equal(rayTo(view.position,view.target,[legacy.root]).length,0,id+'/'+name+' is hidden by an older facade');
      assert.ok(view.bounds.flat().every(Number.isFinite));
    }
  }
  for(const name of['Briareos','Kottos','Gyes']){
    const head=env.root.getObjectByName(name+'-principal-head'),face=head.localToWorld(new THREE.Vector3(0,0,1));
    assert.equal(rayTo(DEPTHS_VIEWS['titan-prison'].overview.position,face,[env.staticRoot]).length,0,name+' must be visible at the prison gate');
  }
  for(const episode of MYTH_EPISODES)for(const shot of episode.shots)
    assert.equal(rayTo(shot.camera.position,shot.camera.target,[env.root]).length,0,episode.id+'/'+shot.id+' is hidden by a new depth environment');
  // Regression: the original near camera put the lintel across the upper
  // frame and the captives' lower bodies behind the dock. Keep both faces,
  // inner wrist bonds and feet in the unobstructed desktop composition.
  const bonds=DEPTHS_VIEWS['titan-prison'].bonds;
  const camera=new THREE.PerspectiveCamera(43,1363/936,.2,1900);
  camera.position.set(...bonds.position);camera.lookAt(...bonds.target);camera.updateMatrixWorld(true);
  assert.ok(new THREE.Vector3(139,-30.2,-4).project(camera).y>1,'the massive lintel must stay above the close frame');
  for(const sign of[-1,1]){
    const transform=new THREE.Matrix4().compose(new THREE.Vector3(139+sign*6.5,-62,-15),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,0,sign*.12)),new THREE.Vector3(1,1,1));
    const face=new THREE.Vector3(0,15.7,1).applyMatrix4(transform);
    assert.equal(rayTo(bonds.position,face,[env.staticRoot]).length,0,'both Titan faces remain visible through the bars');
    for(const point of[face,new THREE.Vector3(-sign*4.4,6.3,2).applyMatrix4(transform),new THREE.Vector3(139+sign*9,-61.3,-13)]){
      const projected=point.clone().project(camera);
      assert.ok(Math.abs(projected.x)<.45&&projected.y>-.76&&projected.y<.65,'captives and inner bonds clear the desktop overlays');
    }
  }
  const usedG=new Set(),usedM=new Set();legacy.root.traverse(o=>{if(o.geometry)usedG.add(o.geometry);if(o.material)usedM.add(o.material);});
  usedG.forEach(g=>g.dispose());usedM.forEach(m=>m.dispose());legacy.root.removeFromParent();env.dispose();
});

test('underground static meshes keep their painter ordering below the mainland and teardown preserves caller ownership',()=>{
  const parent=new THREE.Group(),unrelated=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());parent.add(unrelated);
  let unrelatedDisposals=0;unrelated.geometry.addEventListener('dispose',()=>unrelatedDisposals++);
  const env=createDepthsEnvironments({parent,webgl:false});
  const all=new Set();env.root.traverse(o=>{if(o.geometry)all.add(o.geometry);});
  let ownDisposals=0;all.forEach(g=>g.addEventListener('dispose',()=>ownDisposals++));
  env.staticRoot.traverse(o=>{
    if(!o.isMesh)return;
    const b=new THREE.Box3().setFromObject(o);
    if(b.max.y<3.3)assert.ok(o.renderOrder<-4,'subsurface meshes must be drawn before the mainland in SVG');
  });
  env.dispose();const first=ownDisposals;env.dispose();env.update(20);
  assert.ok(first>0);assert.equal(first,ownDisposals);assert.equal(unrelatedDisposals,0);
  assert.deepEqual(parent.children,[unrelated]);assert.equal(env.getInfo().disposed,true);
  unrelated.geometry.dispose();unrelated.material.dispose();
});

test('the close captive view keeps both heads and torsos clear of terrain and gate faces on desktop and portrait',()=>{
  const scene=new THREE.Scene(),env=createDepthsEnvironments({parent:scene,webgl:false});
  env.motionRoots.forEach(root=>{root.visible=false;});
  // Actual northern/eastern mainland side segments, top and depth from the
  // host scene. Their forced foreground layer formerly painted over the
  // captive heads although they are physically much farther from the camera.
  const boundary=[[75,-196],[160,-184],[224,-151]],positions=[];
  for(let i=0;i<boundary.length-1;i++){
    const [x,z]=boundary[i],[nx,nz]=boundary[i+1];
    const a=[x,3.4,z],b=[nx,3.4,nz],c=[x*.99,-94,z*.99],d=[nx*.99,-94,nz*.99];
    positions.push(...a,...b,...c,...b,...d,...c);
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.computeVertexNormals();
  const material=new THREE.MeshBasicMaterial({color:'#34312c',side:THREE.DoubleSide});
  const wall=new THREE.Mesh(geometry,material);wall.renderOrder=-5;scene.add(wall);scene.updateMatrixWorld(true);
  const cross=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
  const contains=(face,p)=>{
    const v=[face.v1.positionScreen,face.v2.positionScreen,face.v3.positionScreen];
    const sides=v.map((a,i)=>cross(a,v[(i+1)%3],p));
    return sides.every(value=>value>=-1e-8)||sides.every(value=>value<=1e-8);
  };
  const view=DEPTHS_VIEWS['titan-prison'].bonds;
  const cameras=[1363/936,16/9].map(aspect=>{
    const camera=new THREE.PerspectiveCamera(43,aspect,.2,2800);
    camera.position.set(...view.position);camera.lookAt(...view.target);return {camera};
  });
  // Fit the authored subject box into the actual phone scene area, between
  // the header and guide. Test the resulting physical and SVG occlusion,
  // since merely keeping the box inside a frustum missed the gate cap.
  for(const [width,height]of[[390,844],[320,568]]){
    const bounds=new THREE.Box3(new THREE.Vector3(...view.bounds[0]),new THREE.Vector3(...view.bounds[1]));
    const target=bounds.getCenter(new THREE.Vector3()),back=new THREE.Vector3(...view.portraitOffset).normalize();
    const right=new THREE.Vector3(0,1,0).cross(back).normalize(),up=back.clone().cross(right).normalize();
    const safeTop=Math.min(190,height*.34),safeBottom=height*.5;
    const horizontal=Math.max(.45,(width-48)/width),vertical=(safeBottom-safeTop)/height,tan=Math.tan(Math.PI/6),aspect=width/height;
    let distance=14;
    for(let i=0;i<8;i++){
      const p=new THREE.Vector3(i&1?bounds.max.x:bounds.min.x,i&2?bounds.max.y:bounds.min.y,i&4?bounds.max.z:bounds.min.z).sub(target);
      distance=Math.max(distance,p.dot(back)+Math.abs(p.dot(right))/(tan*aspect*horizontal),p.dot(back)+Math.abs(p.dot(up))/(tan*vertical));
    }
    const camera=new THREE.PerspectiveCamera(60,aspect,.2,2800);
    camera.position.copy(target).addScaledVector(back,distance*1.045);camera.lookAt(target);
    camera.setViewOffset(width,height,0,height/2-(safeTop+safeBottom)/2,width,height);
    // A long phone-fit retreat must be above the ground or remain within the
    // pit, never become a camera underneath the surrounding mainland slab.
    const radius=Math.hypot((camera.position.x-139)/40,(camera.position.z-5)/(40*.79));
    assert.ok(camera.position.y>=3.4||radius<1,'portrait camera enters the mainland outside the pit');
    cameras.push({camera,height,safeTop,safeBottom});
  }
  for(const {camera,height,safeTop,safeBottom}of cameras){
    camera.updateMatrixWorld(true);
    const faces=new Projector().projectScene(scene,camera,true,true).elements;
    for(const side of['west','east']){
      const captive=env.root.getObjectByName('Bound-Titan-'+side);
      for(const [part,local,color]of[['head',[0,15.7,.1],'756c5a'],['crown',[0,16.5,.1],'756c5a'],['torso',[0,9,1],'544e43']]){
        const point=captive.localToWorld(new THREE.Vector3(...local)),screen=point.clone().project(camera);
        assert.ok(Math.abs(screen.x)<.5&&screen.y>-.76&&screen.y<.65,`${side} ${part} leaves the readable subject area`);
        if(height){const py=(1-screen.y)*height/2;assert.ok(py>safeTop&&py<safeBottom,`${side} ${part} is behind a phone overlay`);}
        const ray=new THREE.Raycaster(camera.position,point.clone().sub(camera.position).normalize());
        const actual=ray.intersectObject(scene,true)[0];
        assert.ok(actual&&actual.object!==wall,`${side} ${part} is physically obscured`);
        assert.equal(actual.object.material.color.getHexString(),color,`${side} ${part} is covered by prison architecture`);
        const painted=faces.filter(face=>face.v1&&contains(face,screen)).at(-1);
        assert.equal(painted?.id,actual.object.id,`${side} ${part} is painted over by a distant face`);
      }
    }
  }
  env.dispose();geometry.dispose();material.dispose();
});


test('the Phlegethon falling sheet joins the receiving water without an air gap in both render paths',()=>{
  for(const webgl of [true,false]){
    const env=createDepthsEnvironments({parent:new THREE.Group(),webgl});
    try{
      env.root.updateMatrixWorld(true);
      const ravine=env.root.getObjectByName('phlegethon-ravine');
      const water=ravine.children.filter(o=>o.isMesh&&o.material.color.getHexString()==='5d2e24');
      assert.equal(water.length,1,'fall and receiving channel retain their shared material batch');
      const hit=(x,y,z,dir,far)=>new THREE.Raycaster(
        new THREE.Vector3(211+x,3.4+y,13+z),new THREE.Vector3(...dir),0,far
      ).intersectObjects(water,true)[0];
      for(const x of [-.6,.07,.6]){
        for(const y of [.16,.40,.79]){
          const face=hit(x,y,-20.02,[0,0,-1],.3);
          assert.ok(face&&Math.abs(face.point.z-(13-20.19))<.001&&face.face.normal.z>.99,
            'the falling sheet continues to just above the channel surface');
        }
        const foot=hit(x,.08,-20.24,[0,1,0],.06);
        assert.ok(foot&&Math.abs(foot.point.y-(3.4+.115))<.001&&foot.face.normal.y<-.99,
          'the fall foot overlaps the receiving surface by .025');
        const lip=hit(x,16.85,-20.24,[0,-1,0],.1);
        assert.ok(lip&&Math.abs(lip.point.y-(3.4+16.8))<.001,'the upper source lip remains unchanged');
        const pool=hit(x,.25,-20.05,[0,-1,0],.2);
        assert.ok(pool&&Math.abs(pool.point.y-(3.4+.14))<.001&&pool.face.normal.y>.99,
          'the adjacent receiving channel retains its original elevation');
      }
    }finally{env.dispose();}
  }
});

test('Phlegethon animated fall highlights stay attached to the sheet without hiding behind its static seam',()=>{
  for(const webgl of [true,false]){
    const env=createDepthsEnvironments({parent:new THREE.Group(),webgl});
    try{
      const flow=env.root.getObjectByName('phlegethon-fiery-water');
      const ravine=env.root.getObjectByName('phlegethon-ravine');
      const sheet=ravine.children.filter(o=>o.isMesh&&o.material.color.getHexString()==='5d2e24');
      const highlights=flow.children.filter(o=>o.isMesh&&o.material.color.getHexString()==='ef4b32');
      assert.equal(sheet.length,1);
      assert.equal(highlights.length,5);
      env.update(0);
      const initial=highlights.map(o=>o.position.y);
      for(const t of [0,1.3,5,9.09,13.4,1234.5,100000]){
        env.update(t);
        for(const o of highlights){
          const b=new THREE.Box3().setFromObject(o);
          const x=211+o.position.x+.025,y=3.4+o.position.y+.123;
          const hit=new THREE.Raycaster(new THREE.Vector3(x,y,13-19.9),new THREE.Vector3(0,0,-1),0,.5).intersectObjects(sheet,true)[0];
          assert.ok(hit&&Math.abs(hit.point.z-(13-20.19))<.001,'real sheet is behind each highlight');
          if(hit){
            assert.ok(Math.abs(hit.point.z-b.min.z-.025)<.001,'rear face is embedded in the sheet');
            assert.ok(Math.abs(b.max.z-hit.point.z-.075)<.001,'front face remains visible');
          }
          assert.ok(b.min.x>211-.675&&b.max.x<211+.09,'highlight fits the sheet and clears the static red seam');
          assert.ok(b.min.y>3.4+.115&&b.max.y<3.4+16.8,'animated highlight stays within the vertical sheet');
        }
      }
      const held=highlights.map(o=>o.position.y);
      env.update(2,0,false);
      assert.deepEqual(highlights.map(o=>o.position.y),held,'pause holds the same positions');
      env.update(0);
      assert.deepEqual(highlights.map(o=>o.position.y),initial,'replay has the same opening positions');
    }finally{env.dispose();}
  }
});

test('Phlegethon surface currents remain seated and taper inside both channel ends',()=>{
  for(const webgl of [true,false]){
    const env=createDepthsEnvironments({parent:new THREE.Group(),webgl});
    try{
      const flow=env.root.getObjectByName('phlegethon-fiery-water');
      const ravine=env.root.getObjectByName('phlegethon-ravine');
      const water=ravine.children.filter(o=>o.isMesh&&o.material.color.getHexString()==='5d2e24');
      const currents=flow.children.filter(o=>o.name.startsWith('fire-water-current-'));
      assert.equal(water.length,1);
      assert.equal(currents.length,15);
      const times=[0,1.3,5,9.09,13.4,1234.5,100000];
      for(let i=0;i<15;i++)for(const p of [.0001,.006,.012,.988,.994,.9999]){
        times.push(((p-i/15+1)%1)/.026);
      }
      for(const t of times){
        env.update(t);
        for(let i=0;i<currents.length;i++){
          const g=currents[i],p=(t*.026+i/15)%1;
          const edge=Math.min(1,p*48/.55,(1-p)*48/.55);
          if(edge===0){
            assert.equal(g.visible,false,'the current is hidden at its wrap point');
            continue;
          }
          assert.equal(g.visible,true);
          assert.ok(g.scale.x>0&&g.scale.x<=1&&g.scale.x===g.scale.z&&g.scale.y===1);
          if(edge<1)assert.ok(g.scale.x<1,'current tapers near the channel end');
          else assert.equal(g.scale.x,1,'interior currents keep their authored size');
          for(const o of g.children){
            const b=new THREE.Box3().setFromObject(o);
            assert.ok(b.min.z>=13-24-.00001&&b.max.z<=13+24+.00001,'current footprint stays inside both ends');
            assert.ok(b.min.y<3.4+.14&&b.min.y>=3.4+.115-.00001&&b.max.y>3.4+.14,'current intersects the receiving surface without sinking');
            // Check the full bounding footprint against the actual linear
            // channel segments, not just the sinusoidal path centre.
            for(const z of [b.min.z,b.max.z]){
              const q=Math.max(0,Math.min(48,z-13+24)),k=Math.min(47,Math.floor(q)),f=q-k;
              const c=n=>Math.sin(n/48*Math.PI*1.7-.9)*2.7;
              const x=211+c(k)*(1-f)+c(k+1)*f;
              assert.ok(b.min.x>x-3.2&&b.max.x<x+3.2,'current remains inside the water banks');
            }
            const v=b.getCenter(new THREE.Vector3());
            const hit=new THREE.Raycaster(new THREE.Vector3(v.x+.000003,3.4+.32,v.z),new THREE.Vector3(0,-1,0),0,.25).intersectObjects(water,true)[0];
            assert.ok(hit&&Math.abs(hit.point.y-(3.4+.14))<.001,'actual water surface under each current');
          }
        }
      }
      const held=currents.map(transforms);
      env.update(3,0,false);
      assert.deepEqual(currents.map(transforms),held,'pause preserves taper and position');
      env.update(0);const initial=currents.map(transforms);
      env.update(100);env.update(0);
      assert.deepEqual(currents.map(transforms),initial,'time replay preserves taper and visibility');
    }finally{env.dispose();}
  }
});

// Independent surveyed fixture, retaining the original northern courses.
const bankPavingFixture=Array.from({length:15},(_,i)=>[
  6.3+Math.sin(i*.36)*.65,i<9?-17+i*3:9.2+(i-9)*1.45,i<9?2.6:1.15
]);
const bankPathCenter=z=>{
  if(z<=bankPavingFixture[0][1])return bankPavingFixture[0][0];
  const i=bankPavingFixture.findIndex(p=>p[1]>=z);
  if(i<0)return bankPavingFixture.at(-1)[0];
  const a=bankPavingFixture[i-1],b=bankPavingFixture[i],f=(z-a[1])/(b[1]-a[1]);
  return a[0]+(b[0]-a[0])*f;
};

test('Phlegethon bank paving has a continuous grounded recessed deck in both render paths',()=>{
  for(const webgl of [true,false]){
    const env=createDepthsEnvironments({parent:new THREE.Group(),webgl});
    try{
      const ravine=env.root.getObjectByName('phlegethon-ravine');
      const stone=ravine.children.filter(o=>o.isMesh&&o.material.color.getHexString()==='756c5a');
      assert.equal(stone.length,1,'deck stays in the original stone batch');
      const ray=(x,y,z,d,far)=>new THREE.Raycaster(
        new THREE.Vector3(211+x,3.4+y,13+z),new THREE.Vector3(0,d,0),0,far
      ).intersectObjects(stone,true)[0];
      const center=bankPathCenter;
      // Sample the walkway across its width, including the gaps between slabs.
      for(let j=0;j<=220;j++){
        const z=-18+34.65*j/220;
        for(const dx of [-.64,.013,.64]){
          const x=center(z)+dx;
          const top=ray(x,.34,z,-1,.10);
          assert.ok(top&&top.face.normal.y>.99&&top.point.y>=3.4+.26-.00001&&top.point.y<=3.4+.28+.00001,'continuous walkable surface');
          const bottom=ray(x,-.06,z,1,.07);
          assert.ok(bottom&&bottom.face.normal.y<-.99&&Math.abs(bottom.point.y-(3.4-.025))<.00001,'solid deck reaches below the mainland datum');
        }
        // Compare the actual strip to the existing linear water tessellation.
        const u=z+24,k=Math.min(47,Math.floor(u)),f=u-k;
        const c=i=>Math.sin(i/48*Math.PI*1.7-.9)*2.7;
        const bank=c(k)*(1-f)+c(k+1)*f+3.2;
        assert.ok(center(z)-.9>bank,'new support stays outside the water channel');
      }
      for(let i=0;i<15;i++){
        const [x,z]=bankPavingFixture[i];
        const top=ray(x+.013,.34,z+.017,-1,.1);
        assert.ok(top&&Math.abs(top.point.y-(3.4+.28))<.00001,'original slab tops remain unchanged');
      }
    }finally{env.dispose();}
  }
});

test('Phlegethon east approach and bank walkway have an unobstructed central walking corridor',()=>{
  const route=WORLD_CONNECTIONS.find(r=>r.id==='phlegethon-east-bank');
  const [a,b]=route.points.slice(-2),dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
  for(const webgl of [true,false]){
    const env=createDepthsEnvironments({parent:new THREE.Group(),webgl});
    try{
      env.root.updateMatrixWorld(true);
      const ravine=env.root.getObjectByName('phlegethon-ravine');
      const meshes=ravine.children.filter(o=>o.isMesh);
      const clear=(x,z,label)=>{
        const hits=new THREE.Raycaster(new THREE.Vector3(x,33.4,z),new THREE.Vector3(0,-1,0),0,29.7).intersectObjects(meshes,false);
        assert.ok(!hits.length,label+' has an obstruction above the paving at '+x+','+z);
      };
      // A 1.2-wide central corridor on the actual final east-bank approach.
      for(let i=0;i<=96;i++)for(const d of [-.6,0,.6]){
        const t=i/96;
        clear(a[0]+dx*t+dz/len*d,a[2]+dz*t-dx/len*d,'east approach');
      }
      // The local recessed deck has a .6-wide central walking lane.
      const center=bankPathCenter;
      for(let i=0;i<=440;i++)for(const d of [-.3,0,.3]){
        const z=-18+34.65*i/440;
        clear(211+center(z)+d,13+z,'local bank walkway');
      }
      assert.ok(new THREE.Box3().setFromObject(env.root).max.x<230,'preserve the existing eastern geometry bound');
    }finally{env.dispose();}
  }
});

test('Phlegethon southern overlook stays on the mainland outside the actual downstream bank and water',()=>{
  const reach=RIVER_REACHES.find(r=>r.id==='phlegethon-downstream');
  const surface=vertices=>{
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.computeVertexNormals();
    return new THREE.Mesh(geo,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
  };
  const globalSurfaces=[surface(riverBankVertices(reach)),surface(riverDeckVertices(reach))];
  const land=WORLD_LANDFORMS.find(f=>f.id==='unified-mainland');
  const points=outline=>outline.map(([x,z])=>new THREE.Vector2(x,-z));
  const shape=new THREE.Shape(points(land.outline));
  land.holes.forEach(outline=>shape.holes.push(new THREE.Path(points(outline))));
  const floor=new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
  floor.rotation.x=-Math.PI/2;floor.position.y=land.top;
  [...globalSurfaces,floor].forEach(o=>o.updateMatrixWorld(true));
  const ray=(x,z,objects,y=20,far=25)=>new THREE.Raycaster(
    new THREE.Vector3(211+x,y,13+z),new THREE.Vector3(0,-1,0),0,far
  ).intersectObjects(objects,false);
  const dry=(x,z)=>{
    assert.equal(ray(x,z,globalSurfaces).length,0,'no downstream bank or water under the overlook footprint');
    const support=ray(x,z,[floor])[0];
    assert.ok(support&&Math.abs(support.point.y-3.4)<.0001,'mainland plan and top support the paving');
  };
  try{
    // Entire solid deck including the endpoint, with the original half-width.
    for(let i=0;i<=360;i++){
      const z=-18.49+35.63*i/360;
      for(const d of [-.89,-.45,0,.45,.89])dry(bankPathCenter(z)+d,z);
    }
    // Include overhanging slab corners, not merely the narrower core deck.
    bankPavingFixture.forEach(([x,z,depth],i)=>{
      const angle=.1*Math.cos(i*.36),c=Math.cos(angle),s=Math.sin(angle);
      for(const u of [-1.34,0,1.34])for(const v of [-depth/2+.01,0,depth/2-.01])
        dry(x+c*u+s*v,z-s*u+c*v);
    });
    for(const webgl of [true,false]){
      const env=createDepthsEnvironments({parent:new THREE.Group(),webgl});
      try{
        env.root.updateMatrixWorld(true);
        const ravine=env.root.getObjectByName('phlegethon-ravine');
        const meshes=ravine.children.filter(o=>o.isMesh);
        const stone=meshes.filter(o=>o.material.color.getHexString()==='756c5a');
        for(const d of [-.75,0,.75]){
          const x=bankPavingFixture.at(-1)[0]+d;
          const top=ray(x,17.03,meshes)[0];
          assert.ok(top&&Math.abs(top.point.y-4.11)<.0001,'low stone terminus marks the deliberate endpoint');
          const support=ray(x,17.03,stone)[0];
          assert.ok(support&&support.point.y>=3.66-.0001,'terminus is keyed into the solid deck');
        }
        // Probe immediately above the slabs, not through the stone-coloured
        // witness's own robe, which shares the batched stone material.
        for(const [x,z] of [[6.7,12.1],[5.9,-11]]){
          const top=ray(x,z,stone,3.74,.10)[0];
          assert.ok(top&&Math.abs(top.point.y-3.68)<.0001,'witnesses retain slab-top support');
        }
        assert.ok(ray(5.684571,25,[globalSurfaces[1]]).length>0,'fixture exercises the real river overlap');
        assert.equal(ray(5.684571,25,stone).length,0,'old submerged route endpoint is absent');
      }finally{env.dispose();}
    }
  }finally{
    [...globalSurfaces,floor].forEach(o=>{o.geometry.dispose();o.material.dispose();});
  }
});

test('both Phlegethon approaches keep the surveyed road width free of local cliff geometry',()=>{
  for(const webgl of [true,false]){
    const env=createDepthsEnvironments({parent:new THREE.Group(),webgl});
    try{
      env.root.updateMatrixWorld(true);
      const meshes=env.root.getObjectByName('phlegethon-ravine').children.filter(o=>o.isMesh);
      const ray=new THREE.Raycaster();
      ray.far=29.7;
      for(const id of ['phlegethon-approach','phlegethon-east-bank']){
        const route=WORLD_CONNECTIONS.find(r=>r.id===id);
        // Seven cross-sections through 95% of the authored four-unit width.
        // The old central-only east probe missed the remaining shoulder
        // obstruction and did not cover the western road at all.
        const sections=stripSections(route.points,route.width,.25);
        for(const {center:p,left,right} of sections)for(const k of [-.95,-.8,-.4,0,.4,.8,.95]){
          const x=p[0]+(right[0]-left[0])*k/2,z=p[2]+(right[2]-left[2])*k/2;
          ray.set(new THREE.Vector3(x,33.4,z),new THREE.Vector3(0,-1,0));
          const hits=ray.intersectObjects(meshes,false);
          assert.equal(hits.length,0,id+' cliff obstruction at '+x+','+z);
        }
      }
      assert.ok(new THREE.Box3().setFromObject(env.root).max.x<230,'preserve the existing eastern geometry bound');
    }finally{env.dispose();}
  }
});

test('the three Hundred-Handers seat both soles into their original plinth caps',()=>{
  for(const webgl of [true,false]){
    const env=createDepthsEnvironments({parent:new THREE.Group(),webgl});
    try{
      env.root.updateMatrixWorld(true);
      const caps=env.root.getObjectByName('titan-prison-court').children.filter(o=>o.isMesh&&o.renderOrder===-8.09);
      for(const [name,x,y,z,scale] of [['Briareos',116,-58,-1,1],['Kottos',160,-58,0,1.08],['Gyes',139,-32,-20,.88]]){
        const guardian=env.root.getObjectByName('Hundred-Hander-'+name);
        const moving=env.root.getObjectByName(name+'-watchful-members');
        assert.equal(guardian.position.y,moving.position.y,'moving limbs retain the same root elevation');
        for(const side of [-1,1])for(const dx of [-.9,0,.9])for(const dz of [-1.2,0,1.2]){
          const X=x+(side*2.4+dx)*scale,Z=z+(1.5+dz)*scale;
          const cap=new THREE.Raycaster(new THREE.Vector3(X,y+.6,Z),new THREE.Vector3(0,-1,0),0,.7).intersectObjects(caps,true)[0];
          const sole=new THREE.Raycaster(new THREE.Vector3(X,y-.1,Z),new THREE.Vector3(0,1,0),0,.8).intersectObject(guardian,true)[0];
          assert.ok(cap&&Math.abs(cap.point.y-(y+.23))<.001,'original cap height remains');
          assert.ok(sole&&cap&&Math.abs(sole.point.y-cap.point.y+.02)<.001,name+' sole must overlap its cap slightly, never float');
        }
      }
    }finally{env.dispose();}
  }
});

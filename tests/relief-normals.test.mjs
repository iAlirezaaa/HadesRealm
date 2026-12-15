import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { createWorldRelief, stripVertices, subtractCoplanarRoadOverlap, rawRiverBankVertices } from '../src/world-relief.js';
import { WORLD_CONNECTIONS, RIVER_REACHES, stripSections } from '../src/world-geography.js';

// The winding fix retains these positions/counts. The connected terrain's
// baseline additionally includes the bounded 4.8 Orpheus court and adjoining
// Mourning Fields road excavations;
// orpheus-relief.test.mjs verifies its original outside heights separately.
const previousGeometry={
  // Measured flat junction clips, including a four-way western join. Preserve exact Float32 fingerprints.
  "continuous-road-decks": [11697, "2dca244e29b43e8ec03d5422ea9db9249b2a56fe8b38c255bcdaa09f1565bf27"],
  "continuous-road-shoulders": [22932, "ec38f4fc0840ad701f6fe2ead3d75075914c5d3f9ba8ff1de6474d6821a1eaf2"],
  "bridge-parapets": [1356, "74f5fa49e4a0cc14ec0eadc569b66d1bb6ba67557fd3c3e9b3bee027216cda76"],
  "connected-terrain-relief": [51438, "a4bbaf4b6973a16da815bf45fc221b8232c00a2f8138c3796cba68a0969cf43b"],
  "cocytus-headwaters": [84, "876add650397c7bb6a7b8fea48c16a63972b7b2b538a5cca0c74cb819f6c11c6"],
  "cocytus-headwaters-banks": [336, "121e38066850295a5fed7b84491b263904e8439e8ad278a902faa4470aaff644"],
  "cocytus-to-acheron": [366, "9feb92efa638c3d2c225747cab9501b105d5729c930025ddaf79b6e012731b57"],
  "cocytus-to-acheron-banks": [1464, "25a1bc4eb0693f555d1c52d1e71613888d065116f113ca3ede42efb07b70a367"],
  "styx-downstream": [384, "ab834a9bb699b7d4c0f63cc46c13fc86565fe9f525e1509e2fd334320013f73f"],
  "styx-downstream-banks": [1536, "c319bd510aa67476a690547cf5789093c23269c8d6613b06c297563801e51fef"],
  // GEO-04: only the duplicated downstream water footprint was clipped.
  "phlegethon-downstream": [426, "ab01b120cc57f6ceeb891cb1396b22fb2dface0c761c25ddb7eb8fb029993255"],
  "phlegethon-downstream-banks": [1617, "b1bb36e0e7c480ef294fe132a142fa2e354a73b3656cc20a2989cae8b68d77e6"],
  "ameles-headwaters": [216, "194a7dd336f14ed1fe3ebf2ec80197f4b3b95a9ac2635adfe77b0f4b7fb481cd"],
  "ameles-headwaters-banks": [864, "26316af0de44eb5a934e9631b6dff30587e8f1b6a6e32ae9ea5eb637429572f7"],
  "ameles-downstream": [234, "31ec61999204f5e56b779252e6828549fd3debcacdbc1aae01b84dca5f0a62f5"],
  "ameles-downstream-banks": [936, "024c473989c22290203caf6aa687053a7c095cf583896ff6cb3d487436cc3ff8"],
};
const previousVerticalFaces={
  "continuous-road-shoulders": "0bb4853f618e756972e45a4d90f319902bbade524292afc1796a1d54f3b2cde8",
  "bridge-parapets": "199167609ce25b9751fb2b4a384ecfa37ab14e551cc59d4660d2111003fce978",
};
function makeRelief(){
  const scene=new THREE.Scene(),roads=new THREE.Group();scene.add(roads);
  const mat=(color,options={})=>new THREE.MeshBasicMaterial({color,...options});
  const mesh=(parent,geometry,material,x=0,y=0,z=0)=>{
    const object=new THREE.Mesh(geometry,material);object.position.set(x,y,z);parent.add(object);return object;
  };
  const box=(parent,w,h,d,material,x=0,y=0,z=0)=>mesh(parent,new THREE.BoxGeometry(w,h,d),material,x,y,z);
  const stone=(parent,radius,material,x,y,z,scale=[1,1,1])=>{
    const object=mesh(parent,new THREE.IcosahedronGeometry(radius,0),material,x,y,z);object.scale.set(...scale);return object;
  };
  createWorldRelief({world:scene,roads,mesh,box,stone,mat,M:{rock:mat('#333333'),stone:mat('#888888')},occluders:[]});
  return scene;
}
function dispose(scene){
  const geometry=new Set(),materials=new Set();
  scene.traverse(object=>{if(object.geometry)geometry.add(object.geometry);if(object.material)materials.add(object.material);});
  geometry.forEach(resource=>resource.dispose());materials.forEach(resource=>resource.dispose());
}
const digest=text=>createHash('sha256').update(text).digest('hex');
const untrimmedRoadDeckHash="d4bcbe6a21c6c8606c45b11bc45d91fad2d662ea51283b0e2b62a65e818afbee";
function roadVertexDigest(vertices){
  const positions=new Float32Array(vertices),points=[];
  for(let i=0;i<positions.length;i+=3)points.push([positions[i],positions[i+1],positions[i+2]].join(','));
  return digest(points.sort().join(';'));
}

test('junction clipping changes only the intended road deck fingerprint',()=>{
  const decks=WORLD_CONNECTIONS.map(route=>({id:route.id,vertices:stripVertices(stripSections(route.points,route.width,2.5))}));
  const original=decks.flatMap(deck=>deck.vertices);
  // Retain the historical exact snapshot for all untrimmed authored roads.
  assert.equal(original.length/3,11466);
  assert.equal(roadVertexDigest(original),untrimmedRoadDeckHash);
  const primary=decks.find(deck=>deck.id==='judgement-to-east');
  const branch=decks.find(deck=>deck.id==='punishment-approach');
  assert.ok(primary&&branch);
  assert.equal(branch.vertices.length/3,66);
  assert.equal(roadVertexDigest(branch.vertices),"c1f2912c0ada3ea31097bc84171edb1256f6191a5ba52d5b77590036bfb476f4");
  const clipped=subtractCoplanarRoadOverlap(branch.vertices,primary.vertices);
  assert.equal(clipped.length/3,78);
  assert.equal(roadVertexDigest(clipped),"201bd362cbe9d8ef3fd922fd06c3f74701399847b8c41c6d2fd5245ee4390e25");
  const prior=decks.flatMap(d=>d.id===branch.id?clipped:d.vertices);
  assert.equal(prior.length/3,11478);
  assert.equal(roadVertexDigest(prior),"1d4a4f4f67b95755437cafe87d279949b714bf42374f69855a6c76ffd6bd5b87");
  const east=decks.find(d=>d.id==="eastern-district-road"),tityos=decks.find(d=>d.id==="tityos-rock-approach");
  assert.ok(east&&tityos);
  assert.equal(tityos.vertices.length/3,264);
  assert.equal(roadVertexDigest(tityos.vertices),"06aee8f51e2771fa817a210fcb34d6865c25f54b1b7e12b794be3840aa2b8ff3");
  const trimmed=subtractCoplanarRoadOverlap(tityos.vertices,east.vertices);
  assert.equal(trimmed.length/3,288);
  assert.equal(roadVertexDigest(trimmed),"ba58b7e9542d3f18eb5a6f33042459792c73b6a1e9c35631997e30ac2f1939d6");
  const priorTwo=decks.flatMap(d=>d.id===branch.id?clipped:d.id===tityos.id?trimmed:d.vertices);
  assert.equal(priorTwo.length/3,11502);
  assert.equal(roadVertexDigest(priorTwo),"dc89b5296956e1b70520897b62ca0ce8785fbaf2771db60ec1674ac9ba2b02c8");
  const westernIds=['western-network-link','asphodel-network-link','west-to-mourning','garden-approach'];
  const westernRaw=westernIds.map(id=>decks.find(d=>d.id===id).vertices);
  const westernTrimmed=westernRaw.map((v,i)=>westernRaw.slice(0,i).reduce((deck,mask)=>subtractCoplanarRoadOverlap(deck,mask),v));
  const snapshots=[
    [102,"61453cc622e471138a8c13fbe037be04582d977f0ffe2932bacaf2e7129c4692",105,"5b475b73abe25a84ff4049d6ed28e22aa256948b27d0257bee8c6dad0a7975e3"],
    [354,"2ab77572159f12cf3e1b4dfb17e69b8d9f61046dff1b947fa3b2a4baa4e214d4",369,"46d06bd5bd8171fcd2047fbd006046e3159480753fce25bc6beff9382cb9f836"],
    [180,"8c35ec861c52029847188eb1e65d3f4fdfc8885ad91b56736d615059932876ef",219,"c25719cd3e617c28e6b878563d912e8e6edc4ad7aa7cfc77fb7472e60883832a"],
  ];
  for(let i=1;i<westernIds.length;i++){
    const [rawCount,rawHash,trimmedCount,trimmedHash]=snapshots[i-1];
    assert.equal(westernRaw[i].length/3,rawCount);
    assert.equal(roadVertexDigest(westernRaw[i]),rawHash);
    assert.equal(westernTrimmed[i].length/3,trimmedCount);
    assert.equal(roadVertexDigest(westernTrimmed[i]),trimmedHash);
  }
  const final=decks.flatMap(d=>d.id===branch.id?clipped:d.id===tityos.id?trimmed:westernIds.includes(d.id)?westernTrimmed[westernIds.indexOf(d.id)]:d.vertices);
  assert.equal(final.length/3,11559);
  assert.equal(roadVertexDigest(final),"6fd1e312e7eaae3006ae16dd950ac572754231667880a43b3e33ad14a321f01c");
  const outerPairs=[["western-network-link","cocytus-approach"],["garden-approach","ascalaphus-orchard-approach"]];
  const outerSnapshots=[[132,"01fc1747bcc45c944f6a098c91768ecec0e6c6abc4de68603c68c5b8c4d1ab00",147,"cd0428867453cd412a129206fe259a97a276c57c435e28580abbbcae9f656f56"],[294,"ed85c3bb0cf00e2f1d279bae4302a7e8bab9d0c3f7493526c76bc559b78d2a75",303,"bb26a4fee57c05b9aa107684c8c2dc2bca06bad010edecb54854c1d871a6572d"]];
  const outerTrimmed=new Map();
  for(let i=0;i<outerPairs.length;i++){
    const [primary,id]=outerPairs[i];
    const v=decks.find(d=>d.id===id).vertices;
    const mask=decks.find(d=>d.id===primary).vertices;
    const result=subtractCoplanarRoadOverlap(v,mask);
    const [beforeCount,beforeHash,afterCount,afterHash]=outerSnapshots[i];
    assert.equal(v.length/3,beforeCount);
    assert.equal(roadVertexDigest(v),beforeHash);
    assert.equal(result.length/3,afterCount);
    assert.equal(roadVertexDigest(result),afterHash);
    outerTrimmed.set(id,result);
  }
  const latest=decks.flatMap(d=>outerTrimmed.get(d.id)??(d.id===branch.id?clipped:d.id===tityos.id?trimmed:westernIds.includes(d.id)?westernTrimmed[westernIds.indexOf(d.id)]:d.vertices));
  assert.equal(latest.length/3,11583);
  assert.equal(roadVertexDigest(latest),"73fcc64ab8ba283ecb778a85e82e18198df0e2783cb162635b95de444c95d05e");
  const northIds=["northern-district-road","hades-treasury-approach","horn-ivory-gates-approach"];
  const northRaw=northIds.map(id=>decks.find(d=>d.id===id).vertices);
  const northTrimmed=northRaw.map((v,i)=>northRaw.slice(0,i).reduce((deck,mask)=>subtractCoplanarRoadOverlap(deck,mask),v));
  const northSnapshots=[[342,"5733617ecbe8bab820da5cea83270c996f536041dcd07dd5bd21376a5cbb1d7f",342,"5733617ecbe8bab820da5cea83270c996f536041dcd07dd5bd21376a5cbb1d7f"],[336,"8054b01b968118cacfcb5c488ebea1525788697b8f99eb91c9ef34f701cd389c",351,"9d62e68a1359e4bcd817475ef9d7efc68468cbacf7598801f2ac58e4fdea35ea"],[216,"de2d1cce78ed705448bc669e88b79101974f591f73dfa384a71458ac5cedb757",249,"d66f801d7a2d2d4883d683635d51ec1159ebc97a69f58862b863803dde80206a"]];
  for(let i=0;i<northIds.length;i++){
    const [beforeCount,beforeHash,afterCount,afterHash]=northSnapshots[i];
    assert.equal(northRaw[i].length/3,beforeCount);
    assert.equal(roadVertexDigest(northRaw[i]),beforeHash);
    assert.equal(northTrimmed[i].length/3,afterCount);
    assert.equal(roadVertexDigest(northTrimmed[i]),afterHash);
  }
  const northFinal=decks.flatMap(d=>northIds.includes(d.id)?northTrimmed[northIds.indexOf(d.id)]:outerTrimmed.get(d.id)??(d.id===branch.id?clipped:d.id===tityos.id?trimmed:westernIds.includes(d.id)?westernTrimmed[westernIds.indexOf(d.id)]:d.vertices));
  assert.equal(northFinal.length/3,11631);
  assert.equal(roadVertexDigest(northFinal),"b06201f5b5dc60bd52268e42680221c9fec13fc2390d1cacfd2b71a1f1ac5df0");
  const danaid=decks.find(d=>d.id==='danaid-court-approach');
  assert.ok(danaid);
  assert.equal(danaid.vertices.length/3,282);
  assert.equal(roadVertexDigest(danaid.vertices),"69350f5de4e14b870c5a4fc8c09dfff570a4652eba18e17c6bc3418ffbe97d26");
  const danaidTrimmed=subtractCoplanarRoadOverlap(danaid.vertices,east.vertices);
  assert.equal(danaidTrimmed.length/3,300);
  assert.equal(roadVertexDigest(danaidTrimmed),"67b90fe920d3e01d6f4256e36be8b9f2a667e0b1d1a4c13a639d41a3a3d326d0");
  const eastFinal=decks.flatMap(d=>d.id===danaid.id?danaidTrimmed:northIds.includes(d.id)?northTrimmed[northIds.indexOf(d.id)]:outerTrimmed.get(d.id)??(d.id===branch.id?clipped:d.id===tityos.id?trimmed:westernIds.includes(d.id)?westernTrimmed[westernIds.indexOf(d.id)]:d.vertices));
  assert.equal(eastFinal.length/3,11649);
  assert.equal(roadVertexDigest(eastFinal),"835673bf89347f30c60c3b725cef497e8751ebf20b03012f16d6cf528a5340f6");
  const regionalJoins=[
  {
    "primary": "mourning-approach",
    "id": "avernus-approach",
    "rawCount": 384,
    "rawHash": "a31b2bb8908358ab9f76926a4a36c3364e224490b50f5504067993f8ec18f91a",
    "newCount": 402,
    "newHash": "8504afb152fbf9ab95d2285f889fdc552cfb4b5cfc0c60be5dbb170de02f1c03"
  },
  {
    "primary": "northwestern-district-road",
    "id": "warriors-meadow-approach",
    "rawCount": 258,
    "rawHash": "74e301b348b5528780d587e572b37d6f0467a5c85b6c962ba7c5fe92b49b5a9a",
    "newCount": 273,
    "newHash": "d46d9566a307a379f64bb7a8e364a1eeb24dc28f9022eaefac6fb5d8bad85bf9"
  },
  {
    "primary": "west-bank-link",
    "id": "taenarum-coast-road",
    "rawCount": 192,
    "rawHash": "ddf6576be0a329e7f29cffb3d7c12ea7f641e40001c6d771bafdc98f4644533f",
    "newCount": 198,
    "newHash": "09afff214f203c79bfc3f5983aad6ec86a2287603dea8f37cd83b628259c860d"
  },
  {
    "primary": "south-bank-link",
    "id": "acherousia-approach",
    "rawCount": 198,
    "rawHash": "7bc94c6cf0330d891997162fc274c28100685ae285bcf87d4238ba3dcebd7314",
    "newCount": 207,
    "newHash": "99f2426cb422424c752017ac9a7de5494acc80be8c5435ba1f5cc143a40349cf"
  }
];
  const regionalTrimmed=new Map();
  for(const {primary,id,rawCount,rawHash,newCount,newHash} of regionalJoins){
    const raw=decks.find(d=>d.id===id).vertices,mask=decks.find(d=>d.id===primary).vertices;
    const result=subtractCoplanarRoadOverlap(raw,mask);
    assert.equal(raw.length/3,rawCount);
    assert.equal(roadVertexDigest(raw),rawHash);
    assert.equal(result.length/3,newCount);
    assert.equal(roadVertexDigest(result),newHash);
    regionalTrimmed.set(id,result);
  }
  const regionalFinal=decks.flatMap(d=>regionalTrimmed.get(d.id)??(d.id===danaid.id?danaidTrimmed:northIds.includes(d.id)?northTrimmed[northIds.indexOf(d.id)]:outerTrimmed.get(d.id)??(d.id===branch.id?clipped:d.id===tityos.id?trimmed:westernIds.includes(d.id)?westernTrimmed[westernIds.indexOf(d.id)]:d.vertices)));
  assert.equal(regionalFinal.length/3,11697);
  assert.equal(roadVertexDigest(regionalFinal),"2dca244e29b43e8ec03d5422ea9db9249b2a56fe8b38c255bcdaa09f1565bf27");

});

test('Phlegethon authored downstream ribbon retains its pre-seam geometry',()=>{
  const reach=RIVER_REACHES.find(r=>r.id==='phlegethon-downstream');
  assert.ok(reach);
  const raw=stripVertices(stripSections(reach.points,reach.width,2));
  assert.equal(raw.length/3,384);
  assert.equal(roadVertexDigest(raw),"dd35aa53560a437d502802a0c9f14b3fef9746ac0cab45fd98decb14b15b16ac");
});

test('Phlegethon original bank profile retains its historical fingerprint',()=>{
  const reach=RIVER_REACHES.find(r=>r.id==='phlegethon-downstream');
  assert.ok(reach);
  const raw=rawRiverBankVertices(reach);
  assert.equal(raw.length/3,1536);
  assert.equal(roadVertexDigest(raw),"191dbdc4b06781348ad08dbff7e7e4721bd0c6bc3e5230414fcde9a873156d6b");
});

test('native terrain, hill caps, road decks and water surfaces face upward',()=>{
  const scene=makeRelief(),downward=[];
  try{
    for(const name of Object.keys(previousGeometry)){
      const object=scene.getObjectByName(name),normals=object.geometry.getAttribute('normal');
      let up=0,down=0;
      for(let i=0;i<normals.count;i+=3){
        if(normals.getY(i)<-1e-8)down++;
        if(normals.getY(i)>1e-8)up++;
      }
      if(down)downward.push({name,down});
      if(name!=='bridge-parapets')assert.ok(up>0,name+' has no upward surface');
    }
    assert.deepEqual(downward,[],'downward normals send shadow normal-bias into the visible top surface');
  }finally{dispose(scene);}
});

test('normal correction preserves every vertex, triangle count and vertical-face winding',()=>{
  const scene=makeRelief();
  try{
    for(const [name,[count,hash]] of Object.entries(previousGeometry)){
      const object=scene.getObjectByName(name),position=object.geometry.getAttribute('position'),normal=object.geometry.getAttribute('normal'),points=[];
      assert.equal(position.count,count,name+' vertex count');
      for(let i=0;i<position.count;i++)points.push([position.getX(i),position.getY(i),position.getZ(i)].join(','));
      assert.equal(digest(points.sort().join(';')),hash,name+' moved a vertex');
      if(previousVerticalFaces[name]){
        const vertical=[];
        for(let i=0;i<normal.count;i+=3)if(Math.abs(normal.getY(i))<=1e-8){
          for(let j=i;j<i+3;j++)vertical.push(position.getX(j),position.getY(j),position.getZ(j));
        }
        assert.equal(digest(vertical.join(',')),previousVerticalFaces[name],name+' reversed a vertical face');
      }
    }
  }finally{dispose(scene);}
});

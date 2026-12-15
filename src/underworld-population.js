import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createPopulationPlan, createVectorPopulationPlan, selectMovingSouls, soulPoseAt, POPULATION_SIZE, VECTOR_MOVING_SOULS } from './population-plan.js';

const SOUL_TONES = ['#c5b9a5', '#a79b88', '#d5c9b8', '#8e8577'];
const NOMINAL_HEIGHT = 1.7;

function volumeSilhouette() {
  // The authored district/route anchors sit 0.10–0.15 above the country floor.
  // Extend only the hem below the anchor; preserve the head, top of the robe,
  // actor transforms, and triangle count in both renderers.
  const robe = new THREE.CylinderGeometry(0.17, 0.31, 1.48, 5, 1, true);
  robe.translate(0, 0.56, 0);
  const head = new THREE.OctahedronGeometry(0.2, 0); head.scale(0.86, 1.06, 0.86); head.translate(0, 1.48, 0);
  const parts = [robe, head].map((geometry) => geometry.index ? geometry.toNonIndexed() : geometry.clone());
  const geometry = mergeGeometries(parts, false);
  robe.dispose(); head.dispose(); parts.forEach((part) => part.dispose());
  return geometry;
}

function vectorSilhouette() {
  // Four triangles describe a tapered robe and a diamond-shaped human head.
  // All 4,800 people remain represented even on the SVG rendering path.
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([
    -0.31, -0.18, 0, 0.31, -0.18, 0, 0.19, 1.28, 0,
    -0.31, -0.18, 0, 0.19, 1.28, 0, -0.19, 1.28, 0,
    0, 1.7, 0, -0.18, 1.48, 0, 0, 1.27, 0,
    0, 1.7, 0, 0, 1.27, 0, 0.18, 1.48, 0,
  ], 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function createUnderworldPopulation({ parent, webgl = true, districts = [], routes = [], total = POPULATION_SIZE, seed = 3173 } = {}) {
  if (!parent?.isObject3D) throw new TypeError('The population needs a native Three.js parent.');
  const nativePlan = createPopulationPlan({ districts, routes, total, seed });
  const plan = webgl ? nativePlan : createVectorPopulationPlan(nativePlan);
  const root = new THREE.Group(); root.name = 'underworld-population'; parent.add(root);
  const staticRoot = new THREE.Group(); staticRoot.name = 'waiting-and-distant-souls'; root.add(staticRoot);
  const movingRoot = new THREE.Group(); movingRoot.name = 'processions'; root.add(movingRoot);
  const geometries = new Set(), materials = new Set(), motionRoots = [];
  const transform = new THREE.Object3D(), pose = {}, color = new THREE.Color();
  const movingRecords = webgl ? plan.records.filter((record) => record.route) : selectMovingSouls(plan, VECTOR_MOVING_SOULS);
  const movingIDs = new Set(movingRecords.map((record) => record.id));
  const fixedRecords = plan.records.filter((record) => !movingIDs.has(record.id));
  const nativeGeometry = webgl ? volumeSilhouette() : vectorSilhouette(); geometries.add(nativeGeometry);
  const material = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, vertexColors: !webgl });
  materials.add(material);
  const fallbackModels = [];
  let movingInstances = null, destroyed = false, updates = 0, lastTime = null;

  function applyTransform(record, time) {
    soulPoseAt(record, time, pose);
    transform.position.set(pose.x, pose.y, pose.z);
    transform.rotation.set(0, pose.heading + (webgl ? 0 : Math.PI / 4), 0);
    const scale = record.height / NOMINAL_HEIGHT;
    transform.scale.set(scale * record.width, scale, scale * (record.silhouette === 1 ? 0.82 : 1));
    transform.updateMatrix();
  }

  function instanceGroup(records, target, dynamic) {
    if (!records.length) return null;
    const object = new THREE.InstancedMesh(nativeGeometry, material, records.length);
    object.name = dynamic ? 'walking-soul-instances' : 'waiting-soul-instances';
    object.castShadow = false; object.receiveShadow = false;
    if (dynamic) object.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    records.forEach((record, index) => {
      applyTransform(record, 0); object.setMatrixAt(index, transform.matrix);
      object.setColorAt(index, color.set(SOUL_TONES[record.tone]));
    });
    object.instanceMatrix.needsUpdate = true;
    if (object.instanceColor) object.instanceColor.needsUpdate = true;
    // Procession transforms move within the fixed route envelope. Disable the
    // single initial bounding sphere, which would otherwise clip later walkers.
    object.frustumCulled = !dynamic;
    if (!dynamic) { object.computeBoundingBox(); object.computeBoundingSphere(); }
    target.add(object); return object;
  }

  if (webgl) {
    instanceGroup(fixedRecords, staticRoot, false);
    movingInstances = instanceGroup(movingRecords, movingRoot, true);
  } else {
    // Spatial batches preserve camera frustum culling. Creating a single mesh
    // spanning the whole continent would project every distant person in close-up.
    const buckets = new Map();
    for (const record of fixedRecords) {
      const key = `${Math.floor(record.x / 28)}:${Math.floor(record.z / 28)}`;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(record);
    }
    const source = nativeGeometry.getAttribute('position');
    for (const [key, records] of buckets) {
      const positions = new Float32Array(records.length * source.array.length);
      const colors = new Float32Array(positions.length);
      const vector = new THREE.Vector3();
      records.forEach((record, recordIndex) => {
        applyTransform(record, 0); color.set(SOUL_TONES[record.tone]);
        const offset = recordIndex * source.array.length;
        for (let vertex = 0; vertex < source.count; vertex++) {
          vector.fromBufferAttribute(source, vertex).applyMatrix4(transform.matrix);
          vector.toArray(positions, offset + vertex * 3);
          color.toArray(colors, offset + vertex * 3);
        }
      });
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geometry.computeVertexNormals(); geometry.computeBoundingBox(); geometry.computeBoundingSphere(); geometries.add(geometry);
      const object = new THREE.Mesh(geometry, material); object.name = `soul-cohort-${key}`;
      object.userData.population = records.length;
      object.castShadow = object.receiveShadow = false; staticRoot.add(object);
    }
    const movingMaterials = SOUL_TONES.map((tone) => {
      const next = new THREE.MeshBasicMaterial({ color: tone, side: THREE.DoubleSide }); materials.add(next); return next;
    });
    for (const record of movingRecords) {
      const object = new THREE.Mesh(nativeGeometry, movingMaterials[record.tone]);
      object.name = `walking-soul-${record.id}`; object.userData.motionKind = 'procession';
      // A single human-sized silhouette needs one occlusion probe in the
      // existing vector-motion layer, not nine probes for a large group box.
      object.castShadow = object.receiveShadow = false;
      applyTransform(record, 0); object.position.copy(transform.position); object.rotation.copy(transform.rotation); object.scale.copy(transform.scale);
      movingRoot.add(object); motionRoots.push(object); fallbackModels.push({ object, record });
    }
  }

  function update(time = 0) {
    if (destroyed || !Number.isFinite(time) || time === lastTime) return;
    lastTime = time; updates++;
    if (webgl && movingInstances) {
      movingRecords.forEach((record, index) => { applyTransform(record, time); movingInstances.setMatrixAt(index, transform.matrix); });
      movingInstances.instanceMatrix.needsUpdate = true;
    } else {
      for (const { object, record } of fallbackModels) {
        applyTransform(record, time); object.position.copy(transform.position); object.rotation.copy(transform.rotation); object.scale.copy(transform.scale);
      }
    }
  }

  function getInfo() {
    return {
      total: plan.total, represented: plan.total, animated: movingRecords.length, waiting: fixedRecords.length,
      renderer: webgl ? 'instanced-mesh' : 'merged-vector-silhouettes',
      routes: plan.routes.length, districts: districts.length,
      staticBatches: staticRoot.children.length, movingBatches: webgl ? Number(Boolean(movingInstances)) : fallbackModels.length,
      triangles: nativeGeometry.getAttribute('position').count / 3 * plan.total,
      distribution: plan.distribution.map((entry) => ({ ...entry })), updates, destroyed,
    };
  }

  function dispose() {
    if (destroyed) return;
    destroyed = true; root.removeFromParent();
    geometries.forEach((geometry) => geometry.dispose()); materials.forEach((entry) => entry.dispose());
    for (const object of [...staticRoot.children, ...movingRoot.children]) object.dispose?.();
    root.clear(); staticRoot.clear(); movingRoot.clear();
    fallbackModels.length = motionRoots.length = 0;
  }

  return { root, staticRoot, motionRoots, update, getInfo, dispose };
}

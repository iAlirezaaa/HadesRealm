import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { REGIONS, WORLD_BOUNDS } from '../src/world-layout.js';
import { WORLD_CAMERA, fitWorldOverview, worldCameraFov, worldFogOffset } from '../src/world-camera.js';

const target = new THREE.Vector3(-47, 1, -39);
const corners = Array.from({ length: 8 }, (_, corner) => new THREE.Vector3(
  corner & 1 ? WORLD_BOUNDS.maxX : WORLD_BOUNDS.minX,
  corner & 2 ? WORLD_BOUNDS.maxY : WORLD_BOUNDS.minY,
  corner & 4 ? WORLD_BOUNDS.maxZ : WORLD_BOUNDS.minZ,
));
const viewports = [[390, 844], [320, 568], [320, 844], [844, 390], [1363, 936], [1920, 1080]];

function frame(width, height) {
  const aspect = width / height, fov = worldCameraFov(aspect);
  const offset = new THREE.Vector3(...(width <= 900 ? [225, 540, 685] : [290, 365, 520]));
  const fit = fitWorldOverview({ bounds: WORLD_BOUNDS, target, offset, aspect, fov });
  const camera = new THREE.PerspectiveCamera(fov, aspect, .2, fit.far);
  // Apply the same maximum-distance constraint as OrbitControls so a test
  // cannot pass solely because its camera silently exceeds navigation limits.
  camera.position.copy(target).add(fit.position.clone().sub(target).clampLength(12, fit.maxDistance));
  camera.lookAt(target); camera.updateMatrixWorld();
  return { fit, camera, offset };
}

test('the expanded world and every independent region fit desktop and narrow portrait frames', () => {
  for (const [width, height] of viewports) {
    const { fit, camera, offset } = frame(width, height), label = `${width}×${height}`;
    const points = [...corners, ...Object.values(REGIONS).flatMap(region => [
      new THREE.Vector3(region.x, region.y, region.z),
      new THREE.Vector3(region.x, region.height, region.z),
    ])];
    for (const point of points) {
      const projected = point.clone().project(camera);
      assert.ok(Math.abs(projected.x) <= WORLD_CAMERA.horizontalMargin + 1e-10, `${label}: horizontal clipping at ${point.toArray()}`);
      assert.ok(Math.abs(projected.y) <= WORLD_CAMERA.verticalMargin + 1e-10, `${label}: vertical clipping at ${point.toArray()}`);
      assert.ok(projected.z > -1 && projected.z < 1, `${label}: near/far clipping`);
    }
    assert.ok(fit.distance < fit.maxDistance, `${label}: controls must allow the computed fit`);
    assert.ok(camera.position.clone().sub(target).normalize().distanceTo(offset.normalize()) < 1e-12, 'retain the authored overview direction');
  }
});

test('portrait FOV and navigation range adapt without changing the desktop lens', () => {
  assert.equal(frame(1363, 936).camera.fov, 43);
  assert.equal(frame(844, 390).camera.fov, 43);
  assert.equal(frame(390, 844).camera.fov, 60);
  const phone = frame(390, 844).fit, tall = frame(320, 844).fit;
  assert.ok(phone.distance > 1500 && phone.distance < 1700, '390px overview uses the full width without the former 1150-unit clamp');
  assert.equal(phone.maxDistance, 1800);
  assert.ok(tall.distance > 1800 && tall.maxDistance > tall.distance, 'taller screens expand the range instead of clipping the world');
  assert.ok(tall.far >= tall.maxDistance + 1000);
});

test('distant overview fog preserves relative depth while close-view fog remains unchanged', () => {
  for (const distance of [12, 120, 330, 599, 600]) assert.equal(worldFogOffset(distance), 0);
  for (const [width, height] of viewports) {
    const { fit, camera } = frame(width, height), shift = worldFogOffset(fit.distance);
    const near = WORLD_CAMERA.fogNear + shift, far = WORLD_CAMERA.fogFar + shift;
    assert.ok(Math.abs((far - near) - (WORLD_CAMERA.fogFar - WORLD_CAMERA.fogNear)) < 1e-9, 'retain the depth gradient width');
    assert.ok(Math.abs((fit.distance - near) - 270) < 1e-9, 'camera retreat must not blanket the whole world with fog');
    for (const point of corners) {
      const depth = -point.clone().applyMatrix4(camera.matrixWorldInverse).z;
      assert.ok(depth < far, `${width}×${height}: a world corner is completely fogged`);
    }
  }
});

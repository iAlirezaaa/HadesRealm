import * as THREE from 'three';

// Regional cameras keep their authored landscape field of view. Portrait
// subject fitting reads the same wider field before computing its safe area.
export const WORLD_CAMERA = Object.freeze({
  desktopFov: 43, portraitFov: 60, portraitAspect: .85,
  maxDistance: 1800, far: 2800,
  horizontalMargin: .88, verticalMargin: .74,
  fogNear: 330, fogFar: 1000, fogRetreatDistance: 600,
});

export const worldCameraFov = aspect => aspect < WORLD_CAMERA.portraitAspect ? WORLD_CAMERA.portraitFov : WORLD_CAMERA.desktopFov;

export function fitWorldOverview({ bounds, target, offset, aspect, fov = worldCameraFov(aspect) }) {
  const back = offset.clone().normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(back).normalize();
  const up = back.clone().cross(right).normalize();
  const tan = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  let distance = offset.length();
  for (let corner = 0; corner < 8; corner++) {
    const point = new THREE.Vector3(
      corner & 1 ? bounds.maxX : bounds.minX,
      corner & 2 ? bounds.maxY : bounds.minY,
      corner & 4 ? bounds.maxZ : bounds.minZ,
    ).sub(target);
    // Perspective depth matters: the nearer edge needs more retreat than a
    // flat map-size calculation provides, particularly on narrow screens.
    distance = Math.max(distance,
      point.dot(back) + Math.abs(point.dot(right)) / (tan * aspect * WORLD_CAMERA.horizontalMargin),
      point.dot(back) + Math.abs(point.dot(up)) / (tan * WORLD_CAMERA.verticalMargin));
  }
  // Unusually tall viewports may exceed the normal navigation range. The
  // controls and far plane must never undo a successfully computed fit.
  const maxDistance = Math.max(WORLD_CAMERA.maxDistance, distance * 1.04);
  return {
    position: target.clone().addScaledVector(back, distance), distance, maxDistance,
    far: Math.max(WORLD_CAMERA.far, maxDistance + 1000),
  };
}

// Move the existing depth atmosphere with a distant atlas camera; local
// views retain exactly their original fog. This adds no clock or draw pass.
export const worldFogOffset = distance => Math.max(0, distance - WORLD_CAMERA.fogRetreatDistance);

// Local settings retain their original atmosphere, even when a narrow phone
// needs to retreat for a regional composition. Only overview/free-world calls
// provide the world envelope. Extend its far edge using the current viewing
// direction so an expanded outer district cannot disappear behind fixed fog.
export function worldFogRange(distance, envelope) {
  const shift = worldFogOffset(distance);
  const near = WORLD_CAMERA.fogNear + shift;
  let far = WORLD_CAMERA.fogFar + shift;
  if (shift && envelope) {
    const { bounds, position, target } = envelope;
    const x = position.x - target.x, y = position.y - target.y, z = position.z - target.z;
    const length = Math.hypot(x, y, z);
    if (length) {
      // The box support point opposite the camera is the deepest corner.
      const cornerX = x >= 0 ? bounds.minX : bounds.maxX;
      const cornerY = y >= 0 ? bounds.minY : bounds.maxY;
      const cornerZ = z >= 0 ? bounds.minZ : bounds.maxZ;
      const depth = ((position.x - cornerX) * x + (position.y - cornerY) * y + (position.z - cornerZ) * z) / length;
      const clearance = (WORLD_CAMERA.fogFar - WORLD_CAMERA.fogNear) * .1;
      const extension = Math.max(0, depth + clearance - far);
      far += extension * Math.min(1, shift / WORLD_CAMERA.fogNear);
    }
  }
  return { near, far };
}

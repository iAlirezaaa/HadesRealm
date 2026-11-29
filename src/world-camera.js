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

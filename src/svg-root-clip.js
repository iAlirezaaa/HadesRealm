import { outsideLateralClip } from './svg-lateral-clip.js';

// Whole-root occlusion probes can be omitted only when the union of all
// drawable rigid mesh bounds is beyond the same lateral clip plane. Keep
// unsupported/deformed objects on the original path; the projector still draws.
export function canSkipRootOcclusion(box, matrix, padX, padY, pairs, includedMesh) {
  if (!outsideLateralClip(box, matrix, padX, padY)) return false;
  let meshes = 0;
  for (const { source, sourceVisible } of pairs) {
    if (!sourceVisible) continue;
    if (source.isSVGObject || source.isSprite || source.isLine || source.isPoints) return false;
    if (source.isMesh) {
      if (source.frustumCulled === false || source.isSkinnedMesh || source.isInstancedMesh ||
          source.isBatchedMesh || source.morphTargetInfluences?.some(value => value !== 0) ||
          !includedMesh(source)) return false;
      meshes++;
    } else if (!source.isGroup && source.type !== 'Object3D') return false;
  }
  return meshes > 0;
}

// In authored detail views, the current region is already named in the
// breadcrumb and place guide. Keep its map pin off the subject itself.
export function regionLandmarkVisible({ id, focused, cameraView, regionViewIndex, localVisible }) {
  if (!localVisible || cameraView === 'passage' || cameraView === 'myth') return false;
  if (focused && id !== focused) return false;
  return !(focused === id && cameraView === 'region' && Number.isInteger(regionViewIndex) && regionViewIndex > 0);
}

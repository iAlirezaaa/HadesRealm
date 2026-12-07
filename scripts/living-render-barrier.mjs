// Test-only Playwright callback. The scene writes aria-busy=false at the end
// of a successful renderer pass, even for free-camera moves that never set it
// true. Observe a NEW write, not the stale value left by a previous view.
export function waitForCameraRender({pan, zoomLimit}) {
  const scene = window.__scene;
  const canvas = document.getElementById('world-canvas');
  if (pan && !pan[0] && !pan[1]) return false;
  if (!pan && scene.getInfo().cameraDistance <= zoomLimit) return false;
  return new Promise((resolve, reject) => {
    const finish = (error) => {
      observer.disconnect();
      clearTimeout(timeout);
      if (error) reject(error); else resolve(true);
    };
    const observer = new MutationObserver(() => {
      if (canvas.getAttribute('aria-busy') !== 'false') return;
      observer.disconnect();
      // Allow the completed renderer pass to reach a browser paint before
      // reading its counters and taking the screenshot.
      requestAnimationFrame(() => requestAnimationFrame(() => finish()));
    });
    const timeout = setTimeout(() => finish(new Error('camera render did not settle')), 120000);
    observer.observe(canvas, {attributes:true, attributeFilter:['aria-busy']});
    try {
      if (pan) scene.pan(...pan);
      else for (let i=0;i<16&&scene.getInfo().cameraDistance>zoomLimit;i++) scene.zoom(1);
    } catch (error) { finish(error); }
  });
}

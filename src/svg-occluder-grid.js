// Conservative screen-space acceleration. Offscreen probes use the full list;
// within NDC, each bucket preserves the original traversal order.
export function createOccluderGrid(size = 16) {
  const buckets = Array.from({ length: size * size }, () => []);
  const cell = value => Math.max(0, Math.min(size - 1, Math.floor((value + 1) * size / 2)));
  let all = [];
  let getBounds = () => null;
  let paddingX = 0, paddingY = 0;
  function rebuild(objects, boundsFor, padX, padY) {
    all = objects;
    getBounds = boundsFor;
    paddingX = padX; paddingY = padY;
    for (const bucket of buckets) bucket.length = 0;
    for (const object of objects) {
      const b = getBounds(object);
      const left = b.minX - paddingX, right = b.maxX + paddingX;
      const bottom = b.minY - paddingY, top = b.maxY + paddingY;
      if (!(left <= right && bottom <= top) || right < -1 || left > 1 || top < -1 || bottom > 1) continue;
      for (let y = cell(bottom); y <= cell(top); y++) {
        for (let x = cell(left); x <= cell(right); x++) buckets[y * size + x].push(object);
      }
    }
  }
  function query(x, y, out) {
    out.length = 0;
    const source = x >= -1 && x <= 1 && y >= -1 && y <= 1 ? buckets[cell(y) * size + cell(x)] : all;
    for (const object of source) {
      const b = getBounds(object);
      if (x >= b.minX - paddingX && x <= b.maxX + paddingX && y >= b.minY - paddingY && y <= b.maxY + paddingY) out.push(object);
    }
    return source.length;
  }
  return { rebuild, query };
}

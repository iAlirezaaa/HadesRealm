// The atlas uses world X/Z coordinates and one scale for both axes. It owns
// no DOM, Three.js objects, camera state, progress, bookmarks or persistence.
export const ATLAS_VIEW_LIMITS = Object.freeze({ minZoom: 1, maxZoom: 6, margin: 24 });

const finite = (value, fallback) => Number.isFinite(value) ? value : fallback;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function extent(bounds) {
  const { minX, maxX, minZ, maxZ } = bounds ?? {};
  if (![minX, maxX, minZ, maxZ].every(Number.isFinite) || maxX <= minX || maxZ <= minZ) {
    throw new TypeError('Atlas bounds need finite, increasing X and Z ranges.');
  }
  return { minX, maxX, minZ, maxZ, width: maxX - minX, height: maxZ - minZ, centerX: (minX + maxX) / 2, centerZ: (minZ + maxZ) / 2 };
}

function frame(viewport, bounds) {
  const world = extent(bounds);
  // A hidden/resizing viewport can briefly measure zero. Keep its temporary
  // projection finite until the caller supplies the visible dimensions.
  const width = Math.max(1, finite(viewport?.width, 1)), height = Math.max(1, finite(viewport?.height, 1));
  const margin = Math.min(ATLAS_VIEW_LIMITS.margin, (width - 1) / 2, (height - 1) / 2);
  const innerWidth = width - 2 * margin, innerHeight = height - 2 * margin;
  return { ...world, width, height, innerWidth, innerHeight, baseScale: Math.min(innerWidth / world.width, innerHeight / world.height) };
}

// The optional viewport applies the exact aspect-dependent pan bounds. Without
// it, this still clamps to the world envelope and centers the complete zoom-1
// map. Projection and gesture functions always supply the actual viewport.
export function clampAtlasView(view = {}, bounds, viewport) {
  const world = extent(bounds), zoom = clamp(finite(view?.zoom, 1), ATLAS_VIEW_LIMITS.minZoom, ATLAS_VIEW_LIMITS.maxZoom);
  const f = viewport ? frame(viewport, bounds) : null;
  const halfX = f ? Math.min(world.width / 2, f.innerWidth / (2 * f.baseScale * zoom)) : world.width / (2 * zoom);
  const halfZ = f ? Math.min(world.height / 2, f.innerHeight / (2 * f.baseScale * zoom)) : world.height / (2 * zoom);
  return {
    centerX: clamp(finite(view?.centerX, world.centerX), world.minX + halfX, world.maxX - halfX),
    centerZ: clamp(finite(view?.centerZ, world.centerZ), world.minZ + halfZ, world.maxZ - halfZ),
    zoom,
  };
}

function transform(view, viewport, bounds) {
  const f = frame(viewport, bounds), v = clampAtlasView(view, bounds, viewport);
  return { ...f, ...v, scale: f.baseScale * v.zoom };
}

const pair = (point, second = 'y') => Array.isArray(point) ? point : [point?.x, point?.[second]];

export function projectAtlasPoint(point, view, viewport, bounds) {
  const t = transform(view, viewport, bounds), [x, z] = pair(point, 'z');
  return [t.width / 2 + (finite(x, t.centerX) - t.centerX) * t.scale, t.height / 2 + (finite(z, t.centerZ) - t.centerZ) * t.scale];
}

export function unprojectAtlasPoint(pointPx, view, viewport, bounds) {
  const t = transform(view, viewport, bounds), [x, y] = pair(pointPx);
  return [t.centerX + (finite(x, t.width / 2) - t.width / 2) / t.scale, t.centerZ + (finite(y, t.height / 2) - t.height / 2) / t.scale];
}

// World-coordinate SVG viewBox, matching projectAtlasPoint exactly.
export function atlasViewBox(view, viewport, bounds) {
  const t = transform(view, viewport, bounds), width = t.width / t.scale, height = t.height / t.scale;
  return [t.centerX - width / 2, t.centerZ - height / 2, width, height];
}

// Positive delta follows a dragged map: dragging right moves the rendered
// world right, and therefore moves the world-space view center to the left.
export function panAtlasBy(view, deltaPx, viewport, bounds) {
  const t = transform(view, viewport, bounds), [dx, dy] = pair(deltaPx);
  return clampAtlasView({ centerX: t.centerX - finite(dx, 0) / t.scale, centerZ: t.centerZ - finite(dy, 0) / t.scale, zoom: t.zoom }, bounds, viewport);
}

// Keep the world point under the pointer fixed unless a world edge prevents
// that placement. At a zoom limit, return the same effective view.
export function zoomAtlasAt(view, factor, pointPx, viewport, bounds) {
  const t = transform(view, viewport, bounds), zoom = clamp(t.zoom * (Number.isFinite(factor) && factor > 0 ? factor : 1), ATLAS_VIEW_LIMITS.minZoom, ATLAS_VIEW_LIMITS.maxZoom);
  if (zoom === t.zoom) return { centerX: t.centerX, centerZ: t.centerZ, zoom };
  const [worldX, worldZ] = unprojectAtlasPoint(pointPx, view, viewport, bounds), [px, py] = pair(pointPx);
  const scale = t.baseScale * zoom;
  return clampAtlasView({ centerX: worldX - (finite(px, t.width / 2) - t.width / 2) / scale, centerZ: worldZ - (finite(py, t.height / 2) - t.height / 2) / scale, zoom }, bounds, viewport);
}

const positioned = place => place && typeof place.id === 'string' && Number.isFinite(place.x) && Number.isFinite(place.z);

// Keep every nearby place: a chooser can resolve close or coincident markers
// without moving their authoritative world coordinates or hiding a location.
export function hitAtlasPlaces(places, pointPx, view, viewport, bounds, radius = 24) {
  const [x, y] = pair(pointPx);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return [];
  const limit = Math.max(0, finite(radius, 24));
  return places.map((place, index) => {
    if (!positioned(place)) return null;
    const [px, py] = projectAtlasPoint([place.x, place.z], view, viewport, bounds);
    return { place, distance: Math.hypot(px - x, py - y), index };
  }).filter(hit => hit && hit.distance <= limit)
    .sort((a, b) => a.distance - b.distance || a.index - b.index)
    .map(({ place, distance }) => ({ place, distance }));
}

const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

// Arrow direction stays spatial in both RTL and LTR. The caller may reveal an
// offscreen result; filtered input limits movement to the visible category.
export function nextAtlasPlace(places, id, direction, view, viewport, bounds) {
  const candidates = places.filter(positioned), current = candidates.find(place => place.id === id);
  if (!current) return candidates[0]?.id ?? null;
  const vector = directions[direction];
  if (!vector) return current.id;
  const point = place => viewport && bounds ? projectAtlasPoint([place.x, place.z], view, viewport, bounds) : [place.x, place.z];
  const [x, y] = point(current), [vx, vy] = vector;
  let best = null, score = Infinity;
  for (const place of candidates) {
    if (place.id === current.id) continue;
    const [px, py] = point(place), dx = px - x, dy = py - y, forward = dx * vx + dy * vy;
    if (forward <= 1e-8) continue;
    const candidateScore = Math.hypot(dx, dy) + 2 * Math.abs(dx * vy - dy * vx);
    if (candidateScore < score - 1e-8) { best = place; score = candidateScore; }
  }
  return best?.id ?? current.id;
}

export function fitAtlasPlaces(places, viewport, bounds) {
  const candidates = places.filter(positioned);
  if (!candidates.length) return clampAtlasView({}, bounds, viewport);
  const f = frame(viewport, bounds), xs = candidates.map(place => place.x), zs = candidates.map(place => place.z);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const scale = Math.min(maxX > minX ? f.innerWidth / (maxX - minX) : Infinity, maxZ > minZ ? f.innerHeight / (maxZ - minZ) : Infinity);
  return clampAtlasView({ centerX: (minX + maxX) / 2, centerZ: (minZ + maxZ) / 2, zoom: Number.isFinite(scale) ? scale / f.baseScale : ATLAS_VIEW_LIMITS.maxZoom }, bounds, viewport);
}

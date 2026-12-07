import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLD_PLACES } from '../src/world-plan.js';
import { REGIONS, WORLD_BOUNDS } from '../src/world-layout.js';
import { ATLAS_CATEGORIES, searchAtlasPlaces } from '../src/atlas-search.js';
import { ATLAS_VIEW_LIMITS, clampAtlasView, projectAtlasPoint, unprojectAtlasPoint, atlasViewBox, zoomAtlasAt, panAtlasBy, hitAtlasPlaces, nextAtlasPlace, fitAtlasPlaces } from '../src/atlas-model.js';

const places = WORLD_PLACES.map(place => ({ ...place, x: REGIONS[place.id].x, z: REGIONS[place.id].z }));
const viewports = [{ width: 1200, height: 760 }, { width: 390, height: 640 }, { width: 320, height: 440 }];
const close = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 1e-8, `${message ?? ''}: ${actual} != ${expected}`);

test('the atlas fits the entire world with equal scale and a real 24px margin at every size', () => {
  const view = clampAtlasView({}, WORLD_BOUNDS);
  assert.deepEqual(view, { centerX: 5, centerZ: -70, zoom: 1 });
  for (const viewport of viewports) {
    for (const x of [WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX]) for (const z of [WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ]) {
      const [px, py] = projectAtlasPoint([x, z], view, viewport, WORLD_BOUNDS);
      assert.ok(px >= 24 - 1e-8 && px <= viewport.width - 24 + 1e-8);
      assert.ok(py >= 24 - 1e-8 && py <= viewport.height - 24 + 1e-8);
    }
    const origin = projectAtlasPoint([0, 0], view, viewport, WORLD_BOUNDS);
    const alongX = projectAtlasPoint([50, 0], view, viewport, WORLD_BOUNDS);
    const alongZ = projectAtlasPoint([0, 50], view, viewport, WORLD_BOUNDS);
    close(alongX[0] - origin[0], alongZ[1] - origin[1], 'both map axes use the same scale');
    for (const place of places) {
      const point = projectAtlasPoint([place.x, place.z], view, viewport, WORLD_BOUNDS);
      assert.ok(point[0] >= 24 && point[0] <= viewport.width - 24 && point[1] >= 24 && point[1] <= viewport.height - 24, place.id);
    }
  }
});

test('SVG world-coordinate viewBox and pixel projection round-trip the exact place centers', () => {
  for (const viewport of viewports) for (const zoom of [1, 2.5, 6]) {
    const view = clampAtlasView({ centerX: 155, centerZ: -130, zoom }, WORLD_BOUNDS, viewport);
    const box = atlasViewBox(view, viewport, WORLD_BOUNDS);
    close(box[2] / box[3], viewport.width / viewport.height, 'viewBox preserves viewport aspect');
    for (const place of places) {
      const pixel = projectAtlasPoint([place.x, place.z], view, viewport, WORLD_BOUNDS);
      const restored = unprojectAtlasPoint(pixel, view, viewport, WORLD_BOUNDS);
      close(restored[0], place.x, place.id); close(restored[1], place.z, place.id);
      close(box[0] + pixel[0] / viewport.width * box[2], place.x, 'SVG X matches model X');
      close(box[1] + pixel[1] / viewport.height * box[3], place.z, 'SVG Z matches model Y');
    }
  }
});

test('pointer zoom keeps its world anchor, clamps at both limits, and ignores invalid gesture values', () => {
  for (const viewport of viewports) {
    const start = clampAtlasView({ zoom: 2 }, WORLD_BOUNDS, viewport), pointer = [viewport.width * .55, viewport.height * .52];
    const anchor = unprojectAtlasPoint(pointer, start, viewport, WORLD_BOUNDS);
    const zoomed = zoomAtlasAt(start, 1.8, pointer, viewport, WORLD_BOUNDS);
    const after = projectAtlasPoint(anchor, zoomed, viewport, WORLD_BOUNDS);
    close(after[0], pointer[0]); close(after[1], pointer[1]);
    const restored = zoomAtlasAt(zoomed, 1 / 1.8, pointer, viewport, WORLD_BOUNDS);
    close(restored.centerX, start.centerX); close(restored.centerZ, start.centerZ); close(restored.zoom, start.zoom);
    const maximum = zoomAtlasAt(start, 100, pointer, viewport, WORLD_BOUNDS);
    assert.equal(maximum.zoom, 6);
    assert.deepEqual(zoomAtlasAt(maximum, 2, pointer, viewport, WORLD_BOUNDS), maximum);
    assert.deepEqual(zoomAtlasAt(start, .0001, pointer, viewport, WORLD_BOUNDS), clampAtlasView({}, WORLD_BOUNDS));
    for (const factor of [NaN, Infinity, 0, -1]) assert.deepEqual(zoomAtlasAt(start, factor, pointer, viewport, WORLD_BOUNDS), start);
  }
});

test('panning follows the dragged map and cannot lose the navigable world', () => {
  for (const viewport of viewports) {
    const start = clampAtlasView({ zoom: 4 }, WORLD_BOUNDS, viewport), probe = [0, -40];
    const before = projectAtlasPoint(probe, start, viewport, WORLD_BOUNDS), delta = [21, -13];
    const panned = panAtlasBy(start, delta, viewport, WORLD_BOUNDS), after = projectAtlasPoint(probe, panned, viewport, WORLD_BOUNDS);
    close(after[0] - before[0], delta[0]); close(after[1] - before[1], delta[1]);
    for (const delta of [[1e9, 1e9], [-1e9, -1e9]]) {
      const edge = panAtlasBy(start, delta, viewport, WORLD_BOUNDS);
      assert.ok(edge.centerX >= WORLD_BOUNDS.minX && edge.centerX <= WORLD_BOUNDS.maxX);
      assert.ok(edge.centerZ >= WORLD_BOUNDS.minZ && edge.centerZ <= WORLD_BOUNDS.maxZ);
      assert.deepEqual(panAtlasBy(edge, delta, viewport, WORLD_BOUNDS), edge, 'dragging beyond an edge stays bounded');
    }
    const fitted = clampAtlasView({}, WORLD_BOUNDS);
    assert.deepEqual(panAtlasBy(fitted, [1e9, -1e9], viewport, WORLD_BOUNDS), fitted);
    assert.deepEqual(panAtlasBy(start, [NaN, Infinity], viewport, WORLD_BOUNDS), start);
  }
  const hidden = atlasViewBox({ centerX: NaN, centerZ: Infinity, zoom: NaN }, { width: 0, height: 0 }, WORLD_BOUNDS);
  assert.ok(hidden.every(Number.isFinite));
  assert.throws(() => clampAtlasView({}, { minX: 1, maxX: 1, minZ: 0, maxZ: 5 }), TypeError);
});

test('nearby and coincident atlas places stay distinct in a stable distance-sorted chooser', () => {
  const viewport = viewports[1], view = clampAtlasView({}, WORLD_BOUNDS);
  const tartarus = places.find(place => place.id === 'tartarus'), pointer = projectAtlasPoint([tartarus.x, tartarus.z], view, viewport, WORLD_BOUNDS);
  const hits = hitAtlasPlaces(places, pointer, view, viewport, WORLD_BOUNDS);
  assert.equal(hits[0].place.id, 'tartarus');
  assert.ok(hits.some(hit => hit.place.id === 'titan-prison'));
  assert.ok(hits.some(hit => hit.place.id === 'punishments'));
  assert.ok(hits.every((hit, i) => hit.distance <= 24 && (!i || hits[i - 1].distance <= hit.distance)));
  const coincident = [{ id: 'one', x: 0, z: 0 }, { id: 'two', x: 0, z: 0 }, { id: 'invalid', x: NaN, z: 0 }];
  const same = projectAtlasPoint([0, 0], view, viewport, WORLD_BOUNDS);
  assert.deepEqual(hitAtlasPlaces(coincident, same, view, viewport, WORLD_BOUNDS, 0).map(hit => hit.place.id), ['one', 'two']);
  assert.deepEqual(hitAtlasPlaces(places, [NaN, 0], view, viewport, WORLD_BOUNDS), []);
});

test('arrow selection is cardinal, deterministic and stable across map zoom and RTL-independent screen axes', () => {
  const points = [{ id: 'center', x: 0, z: 0 }, { id: 'east', x: 10, z: 0 }, { id: 'west', x: -10, z: 0 }, { id: 'north', x: 0, z: -10 }, { id: 'south', x: 0, z: 10 }];
  for (const [direction, expected] of [['ArrowLeft', 'west'], ['ArrowRight', 'east'], ['ArrowUp', 'north'], ['ArrowDown', 'south']]) {
    assert.equal(nextAtlasPlace(points, 'center', direction), expected);
    assert.equal(nextAtlasPlace(points, 'center', direction, { zoom: 6 }, viewports[1], WORLD_BOUNDS), expected);
  }
  assert.equal(nextAtlasPlace(points, 'east', 'ArrowRight'), 'east');
  assert.equal(nextAtlasPlace(points, 'missing', 'ArrowRight'), 'center');
  assert.equal(nextAtlasPlace([], 'missing', 'ArrowRight'), null);
  assert.equal(nextAtlasPlace(points, 'center', 'Escape'), 'center');
});

test('fitting every category keeps all matching destinations visible and does not mutate coordinates', () => {
  const before = structuredClone(places);
  for (const viewport of viewports) for (const category of ATLAS_CATEGORIES) {
    const matches = searchAtlasPlaces(places, '', { category: category.id }), view = fitAtlasPlaces(matches, viewport, WORLD_BOUNDS);
    assert.ok(view.zoom >= ATLAS_VIEW_LIMITS.minZoom && view.zoom <= ATLAS_VIEW_LIMITS.maxZoom);
    for (const place of matches) {
      const [x, y] = projectAtlasPoint([place.x, place.z], view, viewport, WORLD_BOUNDS);
      assert.ok(x >= 24 - 1e-8 && x <= viewport.width - 24 + 1e-8 && y >= 24 - 1e-8 && y <= viewport.height - 24 + 1e-8, `${category.id}/${place.id}`);
    }
  }
  assert.deepEqual(places, before);
  assert.deepEqual(fitAtlasPlaces([], viewports[0], WORLD_BOUNDS), clampAtlasView({}, WORLD_BOUNDS));
  assert.equal(fitAtlasPlaces([places[0]], viewports[0], WORLD_BOUNDS).zoom, 6);
});

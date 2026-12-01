import { PROCESSION_ROUTES, ISLAND_LANDFORMS } from './world-layout.js';
import { WORLD_LANDFORMS, WORLD_CONNECTIONS, ATLAS_WATER_REACHES, ATLAS_WATER_BODIES, TERRAIN_APRONS, RELIEF_HILLS, ringOutline, hillOutline, acheronOutline } from './world-geography.js';

// Both atlas sizes draw the same authored ground, coastlines and road geometry.
export function atlasTerrainMarkup({ project = point => point, scale = 1, layers = {}, full = false } = {}) {
  const path = points => points.map((point, index) => {
    const [x, y] = project(point);
    return `${index ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`;
  }).join(' ');
  const groundPath = outline => `${path(outline)}Z`;
  const spacePath = points => path(points.map(point => [point[0], point[2]]));
  const attribute = full ? 'data-explorer-map-layer' : 'data-layer';
  const group = (name, content) => `<g ${attribute}="${name}" class="atlas-map-layer${layers[name] === false ? ' is-layer-hidden' : ''}">${content}</g>`;
  return group('water', ATLAS_WATER_BODIES.filter(body => body.kind === 'sea').map(body => `<path class="minimap-ocean" data-water-body="${body.id}" d="${groundPath(body.outline)}"/>`).join('') +
    `<path class="minimap-ocean" d="${groundPath([[-461, -174], [-344, -174], [-344, -35], [-461, -35]])}"/>`) +
    WORLD_LANDFORMS.map(landform => `<path class="minimap-contour" fill-rule="evenodd" d="${[landform.outline, ...(landform.holes || [])].map(groundPath).join(' ')}"/>`).join('') +
    ISLAND_LANDFORMS.map(island => `<path class="minimap-contour" d="${groundPath(island.outline)}"/>`).join('') +
    group('relief', TERRAIN_APRONS.map(apron => [.3, .65, 1].map(t => `<path class="minimap-relief" d="${groundPath(ringOutline(apron.outline, apron.reach * t))}"/>`).join('')).join('') +
      RELIEF_HILLS.map(hill => [.35, .67, 1].map(t => `<path class="minimap-relief" d="${groundPath(hillOutline(hill, t))}"/>`).join('')).join('')) +
    group('water', `<path class="minimap-river" d="${spacePath(acheronOutline())}Z"/>` +
      ATLAS_WATER_BODIES.filter(body => body.kind !== 'sea').map(body => `<path class="minimap-lake" data-water-body="${body.id}" d="${groundPath(body.outline)}"/>`).join('') +
      ATLAS_WATER_REACHES.map(reach => `<path class="minimap-stream ${reach.kind}" style="stroke-width:${Math.max(full ? .1 : .7, reach.width * scale).toFixed(2)}" d="${spacePath(reach.points)}"/>`).join('')) +
    group('roads', PROCESSION_ROUTES.map(route => `<path class="minimap-route" d="${spacePath(route.points)}"/>`).join('') +
      WORLD_CONNECTIONS.map(route => `<path class="minimap-route${route.bridge ? ' is-bridge' : ''}" d="${spacePath(route.points)}"/>`).join(''));
}

// The crowd is an artistic population of the designed world. These numbers
// are neither a census from an ancient source nor simulated human agents.
export const POPULATION_SIZE = 4800;
export const VECTOR_MOVING_SOULS = 48;
const TAU = Math.PI * 2;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function randomSequence(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function finite(value, name) {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite.`);
  return value;
}

function allocate(total, definitions) {
  const weights = definitions.map((entry) => Math.max(0, Number(entry.count ?? entry.weight ?? 1)) || 0);
  const sum = weights.reduce((value, weight) => value + weight, 0);
  if (!sum && total) throw new Error('A nonempty population needs a positive district or route weight.');
  const quotas = weights.map((weight) => sum ? total * weight / sum : 0);
  const counts = quotas.map(Math.floor);
  const remainder = total - counts.reduce((value, count) => value + count, 0);
  const order = quotas.map((value, index) => ({ index, fraction: value - counts[index] }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (let i = 0; i < remainder; i++) counts[order[i].index]++;
  return counts;
}

export function preparePopulationRoute(route) {
  if (!route.id || !Array.isArray(route.points) || route.points.length < 2) {
    throw new TypeError('A procession route needs an id and at least two points.');
  }
  const points = route.points.map((point) => {
    if (!Array.isArray(point) || point.length !== 3) throw new TypeError(`Invalid point on ${route.id}.`);
    return point.map((value) => finite(value, `Route ${route.id} coordinate`));
  });
  const cumulative = [0];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (length < 0.001) throw new Error(`Route ${route.id} has a zero-length segment.`);
    cumulative.push(cumulative.at(-1) + length);
  }
  const width = Math.max(0.5, finite(route.width ?? 5, `Route ${route.id} width`));
  // A shared cross-section at each joint prevents lateral lanes jumping when
  // the active segment changes. Average (do not normalize) adjacent normals
  // so the lateral envelope never expands at bends.
  const normals = points.slice(1).map((b, i) => {
    const a = points[i], dx = b[0] - a[0], dz = b[2] - a[2];
    const horizontal = Math.hypot(dx, dz) || 1;
    return [dz / horizontal, -dx / horizontal];
  });
  const laneNormals = points.map((_, i) => {
    if (i === 0) return normals[0];
    if (i === points.length - 1) return normals.at(-1);
    return [(normals[i - 1][0] + normals[i][0]) / 2, (normals[i - 1][1] + normals[i][1]) / 2];
  });
  // Unwrap segment bearings once, so turns take the short arc even across ±π.
  const headings = normals.map(([nx, nz]) => Math.atan2(-nz, nx));
  for (let i = 1; i < headings.length; i++) {
    const delta = headings[i] - headings[i - 1];
    headings[i] = headings[i - 1] + Math.atan2(Math.sin(delta), Math.cos(delta));
  }
  const jointWindows = cumulative.map((d, i) => {
    if (i === 0 || i === cumulative.length - 1) return 0;
    return Math.min(1.2, (d - cumulative[i - 1]) / 4, (cumulative[i + 1] - d) / 4);
  });
  if (route.circulation) {
    const { pairs, radius, pitch } = route.circulation;
    if (route.circulation.svgDedicatedTrack && pairs !== 3)
      throw new RangeError('SVG dedicated track requires exactly three circulation pairs.');
    if (!Number.isInteger(pairs) || pairs < 1 || !Number.isFinite(radius) || radius <= 0 ||
        !Number.isFinite(pitch) || pitch < radius * 2 ||
        (pairs - 1) * pitch / 2 + radius > width * .44 ||
        cumulative.at(-1) <= radius * 2 || points.some(p => p[1] !== points[0][1]))
      throw new RangeError('Circulation needs a flat, sufficiently wide and long supported corridor.');
    const rows = route.circulation.svgStaticRows;
    if (rows !== undefined && (!route.circulation.svgDedicatedTrack || !Array.isArray(rows) || !rows.length ||
        rows.some((offset, i) => !Number.isFinite(offset) || Math.abs(offset) > width * .44 ||
          Math.abs(offset) < radius + .65 || (i > 0 && offset - rows[i - 1] < .65))))
      throw new RangeError('SVG static rows need ordered, separated offsets inside the supported corridor.');
  }
  if (route.bobAmplitude !== undefined && (finite(route.bobAmplitude, 'Route bob amplitude') < 0 || route.bobAmplitude > .025))
    throw new RangeError('Route bob amplitude must be between zero and .025.');
  const turnStart = Math.min(.9, cumulative[1] / 4);
  const turnEnd = Math.min(.9, (cumulative.at(-1) - cumulative.at(-2)) / 4);
  return { ...route, points, width, cumulative, laneNormals, headings, jointWindows, turnStart, turnEnd, length: cumulative.at(-1), speed: Math.max(0, finite(route.speed ?? 0.5, `Route ${route.id} speed`)) };
}

function smoothUnit(t) {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}

// Zero slope at the endpoint, unit slope at the outside edge.
function easeTurnDistance(distance, window) {
  const u = distance / window;
  return window * u * u * (2 - u);
}

// Open processions walk back along the same supported ground at their endpoint.
// Reflected motion avoids teleporting souls across a river or a camera view.
export function sampleProcession(route, distance, lateral = 0, out = {}) {
  const period = route.length * 2;
  const wrapped = ((distance % period) + period) % period;
  const forward = wrapped <= route.length;
  let travel = forward ? wrapped : period - wrapped;
  // Brake before reversing and accelerate away on the same supported lane.
  // The original period, endpoints and lane geometry remain unchanged.
  if (travel < route.turnStart) travel = easeTurnDistance(travel, route.turnStart);
  else if (route.length - travel < route.turnEnd)
    travel = route.length - easeTurnDistance(route.length - travel, route.turnEnd);
  let segment = 1;
  while (segment < route.points.length - 1 && travel > route.cumulative[segment]) segment++;
  const a = route.points[segment - 1], b = route.points[segment];
  const part = Math.min(1, Math.max(0, (travel - route.cumulative[segment - 1]) / (route.cumulative[segment] - route.cumulative[segment - 1])));
  const dx = b[0] - a[0], dz = b[2] - a[2];
  const n0 = route.laneNormals[segment - 1], n1 = route.laneNormals[segment];
  const nx = n0[0] + (n1[0] - n0[0]) * part;
  const nz = n0[1] + (n1[1] - n0[1]) * part;
  out.x = a[0] + dx * part + nx * lateral;
  out.y = a[1] + (b[1] - a[1]) * part;
  out.z = a[2] + dz * part + nz * lateral;
  // Blend bearings only near joints, preserving the straight-segment facing.
  const start = route.cumulative[segment - 1], end = route.cumulative[segment];
  const w0 = route.jointWindows[segment - 1], w1 = route.jointWindows[segment];
  let heading = route.headings[segment - 1];
  if (w0 && travel - start < w0) {
    const prev = route.headings[segment - 2];
    heading = prev + (heading - prev) * smoothUnit(.5 + (travel - start) / (2 * w0));
  } else if (w1 && end - travel < w1) {
    const next = route.headings[segment];
    heading += (next - heading) * smoothUnit(.5 - (end - travel) / (2 * w1));
  }
  // Turn on the existing path near each reflection; no extra state or position
  // changes. The period seam differs by 2π, the same physical orientation.
  let turn = forward ? 0 : Math.PI;
  if (Math.abs(wrapped - route.length) < route.turnEnd) {
    turn = Math.PI * smoothUnit((wrapped - route.length + route.turnEnd) / (2 * route.turnEnd));
  } else if (wrapped < route.turnStart) {
    turn = Math.PI * (smoothUnit((wrapped + route.turnStart) / (2 * route.turnStart)) - 1);
  } else if (wrapped > period - route.turnStart) {
    turn = Math.PI * (1 + smoothUnit((wrapped - period + route.turnStart) / (2 * route.turnStart)));
  }
  out.heading = heading + turn;
  return out;
}

// A pilot of parallel one-way racetracks. Turns stay within the existing
// longitudinal endpoints and lateral lane envelope; no off-road teleport.
export function circulationPeriod(route) {
  const radius = route.circulation.radius;
  return 2 * (route.length - 2 * radius) + 2 * Math.PI * radius;
}

function circulationPoint(route, distance, center, out) {
  const r = route.circulation.radius, straight = route.length - 2 * r, arc = Math.PI * r;
  const period = circulationPeriod(route);
  let u = ((distance % period) + period) % period, travel, lateral;
  if (u < straight) { travel = r + u; lateral = center - r; }
  else if ((u -= straight) < arc) {
    const angle = u / r;
    travel = route.length - r + r * Math.sin(angle); lateral = center - r * Math.cos(angle);
  } else if ((u -= arc) < straight) {
    travel = route.length - r - u; lateral = center + r;
  } else {
    const angle = (u - straight) / r;
    travel = r - r * Math.sin(angle); lateral = center + r * Math.cos(angle);
  }
  let segment = 1;
  while (segment < route.points.length - 1 && travel > route.cumulative[segment]) segment++;
  const a = route.points[segment - 1], b = route.points[segment];
  const t = (travel - route.cumulative[segment - 1]) / (route.cumulative[segment] - route.cumulative[segment - 1]);
  const n0 = route.laneNormals[segment - 1], n1 = route.laneNormals[segment];
  out.x = a[0] + (b[0] - a[0]) * t + (n0[0] + (n1[0] - n0[0]) * t) * lateral;
  out.y = a[1] + (b[1] - a[1]) * t;
  out.z = a[2] + (b[2] - a[2]) * t + (n0[1] + (n1[1] - n0[1]) * t) * lateral;
  return out;
}

export function sampleCirculation(route, distance, center, out = {}) {
  circulationPoint(route, distance, center, out);
  // Reuse the caller's scratch pose for the symmetric tangent. This avoids
  // two temporary objects per circulating soul per update, including SVG.
  const x = out.x, y = out.y, z = out.z;
  circulationPoint(route, distance - .08, center, out);
  const ax = out.x, az = out.z;
  circulationPoint(route, distance + .08, center, out);
  out.heading = Math.atan2(out.x - ax, out.z - az);
  out.x = x; out.y = y; out.z = z;
  return out;
}

export function soulPoseAt(record, time, out = {}) {
  if (record.route) {
    const sample = record.route.circulation ? sampleCirculation : sampleProcession;
    sample(record.route, record.distance + Math.max(0, time) * record.speed, record.lateral, out);
    out.y += Math.sin(time * 1.5 + record.phase) * (record.route.bobAmplitude ?? .025);
    out.heading += Math.sin(time * 0.43 + record.phase) * 0.035;
  } else {
    out.x = record.x; out.y = record.y; out.z = record.z; out.heading = record.heading;
  }
  return out;
}

// Conservative horizontal capsule around each supported walking segment.
// A static shade must not occupy a moving procession's full lane envelope.
function insideProcessionClearance(record, route, margin) {
  return route.points.slice(1).some((b, i) => {
    const a = route.points[i], dx = b[0] - a[0], dz = b[2] - a[2];
    const lengthSquared = dx * dx + dz * dz;
    const t = lengthSquared ? Math.max(0, Math.min(1, ((record.x - a[0]) * dx + (record.z - a[2]) * dz) / lengthSquared)) : 0;
    return Math.hypot(record.x - a[0] - t * dx, record.z - a[2] - t * dz) < route.width / 2 + margin;
  });
}

export function createPopulationPlan({ districts = [], routes = [], total = POPULATION_SIZE, seed = 3173 } = {}) {
  if (!Number.isInteger(total) || total < 0 || total > 20000) throw new RangeError('Population total must be an integer from 0 to 20000.');
  // The authored corridor can include a reserved boarding pocket at its end.
  // Only the ambient crowd turns earlier; atlas geometry and ferry paths
  // retain the original endpoint and all population IDs/counts are preserved.
  const preparedRoutes = routes.map(route => {
    if (route.terminalClearance === undefined) return preparePopulationRoute(route);
    const full = preparePopulationRoute(route);
    const clearance = finite(route.terminalClearance, 'Route terminal clearance');
    const a = full.points.at(-2), b = full.points.at(-1);
    const length = full.length - full.cumulative.at(-2);
    if (clearance < 0 || clearance >= length - 0.001) throw new RangeError('Terminal clearance must leave a supported final segment.');
    if (clearance === 0) return full;
    const end = b.map((v, i) => v + (a[i] - v) * clearance / length);
    return preparePopulationRoute({ ...route, points: [...full.points.slice(0, -1), end] });
  });
  const definitions = [...districts, ...preparedRoutes];
  if (new Set(definitions.map((entry) => entry.id)).size !== definitions.length) throw new Error('Population district and route ids must be unique.');
  if (total && !definitions.length) throw new Error('Population needs at least one supported district or route.');
  const counts = allocate(total, definitions), random = randomSequence(seed), records = [], distribution = [];
  const makeRecord = (id, index) => ({
    id: `${id}:${index}`, zoneId: id, height: 1.5 + random() * 0.33,
    width: 0.86 + random() * 0.24, phase: random() * TAU,
    tone: Math.floor(random() * 4), silhouette: Math.floor(random() * 3),
  });
  districts.forEach((district, definitionIndex) => {
    const count = counts[definitionIndex], x = finite(district.x, 'District x'), y = finite(district.y, 'District y'), z = finite(district.z, 'District z');
    const radiusX = finite(district.radiusX, 'District x radius'), radiusZ = finite(district.radiusZ, 'District z radius');
    if (!district.id || radiusX <= 0 || radiusZ <= 0) throw new Error('A population district needs an id and positive radii.');
    const minimum = Math.max(0, Math.min(0.95, district.minRadius ?? 0));
    const excludedRoutes = (district.excludeRoutes ?? []).map(id => {
      const route = preparedRoutes.find(entry => entry.id === id);
      if (!route) throw new Error(`Unknown population exclusion route ${id}.`);
      return route;
    });
    const routeClearance = finite(district.routeClearance ?? 0, 'Population route clearance');
    if (routeClearance < 0) throw new RangeError('Population route clearance must not be negative.');
    const firstRecord = records.length;
    distribution.push({ id: district.id, kind: 'district', count });
    for (let i = 0; i < count; i++) {
      const record = makeRecord(district.id, i);
      let placed = false, retryRandom;
      for (let attempt = 0; attempt < 40; attempt++) {
        // Rejected placements must not shift the seeded population in other districts.
        const candidateRandom = attempt ? (retryRandom ??= randomSequence(seed ^ Math.imul(definitionIndex + 1, 0x9e3779b1) ^ Math.imul(i + 1, 0x85ebca6b))) : random;
        const fraction = attempt ? candidateRandom() : (i + 0.35 + candidateRandom() * 0.3) / Math.max(1, count);
        const radius = Math.sqrt(minimum * minimum + fraction * (1 - minimum * minimum));
        const angle = i * GOLDEN_ANGLE + (candidateRandom() - 0.5) * 0.38 + attempt * 1.7;
        record.x = x + Math.cos(angle) * radiusX * radius;
        record.y = y;
        record.z = z + Math.sin(angle) * radiusZ * radius;
        if ((district.exclusions || []).some((area) => Math.hypot(record.x - area.x, record.z - area.z) < area.radius)) continue;
        placed = true; break;
      }
      if (!placed) throw new Error(`No supported placement for soul in ${district.id}.`);
      record.heading = random() * TAU;
      record.kind = 'waiting'; record.route = null;
      records.push(record);
    }
    // Relocate only conflicting bodies after the district is fully populated.
    // Keep the original RNG sequence, unaffected positions and identities;
    // choose a free destination, not another stationary body's footprint.
    if (excludedRoutes.length) {
      const local = records.slice(firstRecord);
      const blocked = point => excludedRoutes.some(route => insideProcessionClearance(point, route, routeClearance));
      for (let i = 0; i < local.length; i++) {
        const record = local[i];
        if (!blocked(record)) continue;
        const retry = randomSequence(seed ^ Math.imul(definitionIndex + 1, 0x85ebca6b) ^ Math.imul(i + 1, 0xc2b2ae35));
        let destination = null;
        for (let attempt = 0; attempt < 200; attempt++) {
          const radius = Math.sqrt(minimum * minimum + retry() * (1 - minimum * minimum));
          const angle = retry() * TAU;
          const point = { x: x + Math.cos(angle) * radiusX * radius, z: z + Math.sin(angle) * radiusZ * radius };
          if (blocked(point)) continue;
          if ((district.exclusions || []).some(area => Math.hypot(point.x - area.x, point.z - area.z) < area.radius)) continue;
          if (local.some(other => other !== record && Math.hypot(point.x - other.x, point.z - other.z) < .75)) continue;
          destination = point; break;
        }
        if (!destination) throw new Error(`No free relocation for soul in ${district.id}.`);
        Object.assign(record, destination);
      }
    }
    // Opt-in local repair for a district's stationary centre clearance.
    // Preserve identities and RNG draws; only move a later conflicting member.
    const staticClearance = finite(district.staticClearance ?? 0, 'Static soul clearance');
    if (staticClearance < 0) throw new RangeError('Static soul clearance must not be negative.');
    if (staticClearance > 0) {
      const local = records.slice(firstRecord), gap2 = staticClearance ** 2;
      // Dense districts may need finer angular resolution without increasing the relocation radius.
      const directions = district.staticClearanceDirections ?? 32;
      if (!Number.isInteger(directions) || directions < 32 || directions > 128) throw new RangeError('Static clearance directions must be an integer from 32 to 128.');
      const distance2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
      // Local cells avoid scanning the whole district for each trial point.
      // The exact distance predicate and the order of trial points are unchanged.
      // Fall back to the original scan outside the safe numerical grid range.
      const cells = new Map();
      const cellOf = point => [Math.floor(point.x / staticClearance), Math.floor(point.z / staticClearance)];
      const key = (a, b) => a + ',' + b;
      const safe = ([a,b]) => Number.isSafeInteger(a) && Number.isSafeInteger(b) &&
        Math.abs(a) < 2 ** 40 && Math.abs(b) < 2 ** 40;
      let indexed = local.every(point => safe(cellOf(point)));
      const insert = (point, i) => {
        const k = key(...cellOf(point));
        if (!cells.has(k)) cells.set(k, new Set());
        cells.get(k).add(i);
      };
      if (indexed) local.forEach(insert);
      const occupied = (point, i, previousOnly = false) => {
        const valid = j => j !== i && (!previousOnly || j < i) && distance2(point, local[j]) < gap2;
        const cell = cellOf(point);
        if (!indexed || !safe(cell)) return local.some((_, j) => valid(j));
        // Include a second cell at the edge to tolerate rounded cell division.
        for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
          for (const j of cells.get(key(cell[0] + a, cell[1] + b)) ?? []) {
            if (valid(j)) return true;
          }
        }
        return false;
      };
      for (let i = 0; i < local.length; i++) {
        const record = local[i];
        if (!occupied(record, i, true)) continue;
        let destination = null;
        // Search near the original point and preserve all authored exclusions.
        for (let ring = 1; ring <= 12 && !destination; ring++) {
          const radius = ring * .125;
          for (let j = 0; j < directions; j++) {
            const angle = j * TAU / directions + i * GOLDEN_ANGLE;
            const point = { x: record.x + radius * Math.cos(angle), z: record.z + radius * Math.sin(angle) };
            const ellipse = ((point.x - x) / radiusX) ** 2 + ((point.z - z) / radiusZ) ** 2;
            if (ellipse > 1 || ellipse < minimum ** 2) continue;
            if ((district.exclusions || []).some(area => Math.hypot(point.x - area.x, point.z - area.z) < area.radius)) continue;
            if (excludedRoutes.some(route => insideProcessionClearance(point, route, routeClearance))) continue;
            if (occupied(point, i)) continue;
            destination = point; break;
          }
        }
        if (!destination) throw new Error(`No local static clearance for soul ${record.id}.`);
        if (indexed) cells.get(key(...cellOf(record))).delete(i);
        Object.assign(record, destination);
        if (indexed && !safe(cellOf(record))) indexed = false;
        if (indexed) insert(record, i);
      }
    }
  });
  preparedRoutes.forEach((route, routeIndex) => {
    const count = counts[districts.length + routeIndex], lanes = Math.max(1, Math.floor(route.width / 1.15));
    const rows = Math.max(1, Math.ceil(count / lanes));
    distribution.push({ id: route.id, kind: 'procession', count });
    for (let i = 0; i < count; i++) {
      const record = makeRecord(route.id, i), lane = i % lanes, row = Math.floor(i / lanes);
      record.kind = 'walking'; record.route = route;
      record.distance = (row + 0.25 + random() * 0.3) / rows * route.length;
      if (lane % 2) record.distance = route.length * 2 - record.distance;
      record.lateral = ((lane + 0.5) / lanes - 0.5) * route.width * 0.88 + (random() - 0.5) * 0.22;
      // Preserve the seeded draw for the following records, but keep every
      // member of a procession at the same phase velocity. Independent speeds
      // let a following shade overtake its neighbours on the same lane.
      random();
      record.speed = route.speed;
      if (route.circulation) {
        const { pairs, pitch } = route.circulation;
        const pair = i % pairs, members = Math.ceil((count - pair) / pairs);
        record.lateral = (pair - (pairs - 1) / 2) * pitch;
        record.distance = (Math.floor(i / pairs) + .5) * circulationPeriod(route) / members;
      }
      soulPoseAt(record, 0, record);
      records.push(record);
    }
  });
  return { total: records.length, records, routes: preparedRoutes, distribution, seed };
}

// Spread the limited fallback movement across every procession, so a focused
// region never inherits all of its motion budget from a distant district.
export function selectMovingSouls(plan, limit = VECTOR_MOVING_SOULS) {
  const candidates = plan.records.filter((record) => record.route);
  const budget = Math.max(0, Math.min(candidates.length, Math.floor(limit)));
  if (budget === candidates.length) return candidates;
  const selected = [];
  for (let i = 0; i < budget; i++) selected.push(candidates[Math.floor((i + 0.5) * candidates.length / budget)]);
  return selected;
}


// SVG has a fixed motion budget. On explicitly supported three-track routes,
// reserve the middle racetrack for moving walkers and bake the remaining
// walkers evenly on the two outer racetracks (or authored static rows when
// the racetracks have insufficient capacity). Keep identities and the native
// plan intact; an arbitrary subset of one shared track cannot safely move
// through frozen neighbours. No new geometry or motion roots are introduced.
export function createVectorPopulationPlan(plan, limit = VECTOR_MOVING_SOULS) {
  const selected = new Set(selectMovingSouls(plan, limit).map(record => record.id));
  const replacements = new Map();
  for (const route of plan.routes) {
    if (!route.circulation?.svgDedicatedTrack) continue;
    const members = plan.records.filter(record => record.route === route);
    const moving = members.filter(record => selected.has(record.id));
    const fixed = members.filter(record => !selected.has(record.id));
    if (!moving.length || !fixed.length) continue;
    const period = circulationPeriod(route), { pitch } = route.circulation;
    const place = (record, lateral, distance) => {
      const copy = { ...record, lateral, distance };
      soulPoseAt(copy, 0, copy);
      replacements.set(copy.id, copy);
    };
    moving.forEach((record, i) => place(record, 0, (i + .5) * period / moving.length));
    const rows = route.circulation.svgStaticRows;
    if (rows) {
      // Frozen rows use only the straight part of the track; distribute
      // stationary souls across the authored corridor without occupying turns.
      const radius = route.circulation.radius, straight = route.length - 2 * radius;
      fixed.forEach((record, i) => {
        const lane = i % rows.length, count = Math.ceil((fixed.length - lane) / rows.length);
        place(record, rows[lane] + radius, (Math.floor(i / rows.length) + .5) * straight / count);
      });
    } else fixed.forEach((record, i) => {
      const lane = i % 2, count = Math.ceil((fixed.length - lane) / 2);
      place(record, lane ? -pitch : pitch, (Math.floor(i / 2) + .5) * period / count);
    });
  }
  return replacements.size ? { ...plan, records: plan.records.map(record => replacements.get(record.id) ?? record) } : plan;
}

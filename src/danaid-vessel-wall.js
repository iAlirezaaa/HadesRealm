// A continuous twelve-sided masonry shell; the mouth and the gap below the
// wall stay open. Apothem, thickness and height match the authored panels.
export function danaidVesselWall() {
  const sides = 12, apothem = 4.05, thickness = .38, bottom = .6, top = 3.3;
  const halfAngle = Math.PI / sides;
  const corner = (i, radius, y) => {
    const angle = ((i + sides) % sides) * 2 * halfAngle - halfAngle;
    return [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
  };
  const outer = (apothem + thickness / 2) / Math.cos(halfAngle);
  const inner = (apothem - thickness / 2) / Math.cos(halfAngle);
  const positions = [];
  const quad = (a, b, c, d) => positions.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    const a = corner(i, outer, bottom), b = corner(j, outer, bottom);
    const c = corner(j, outer, top), d = corner(i, outer, top);
    const e = corner(i, inner, bottom), f = corner(j, inner, bottom);
    const g = corner(j, inner, top), h = corner(i, inner, top);
    quad(a, b, c, d); // outward
    quad(f, e, h, g); // inward
    quad(d, c, g, h); // annular top, no lid
    quad(e, f, b, a); // annular bottom, no floor
  }
  return positions;
}

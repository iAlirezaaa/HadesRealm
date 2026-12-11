// Keep Three's projection SVG detached. Reuse the attached path elements in
// paint order, touching only attributes that changed. Geometry and ordering
// still come entirely from SVGRenderer.
const SVG_NS = 'http://www.w3.org/2000/svg';
const plainPath = node => node?.namespaceURI === SVG_NS && node.localName === 'path' && !node.hasChildNodes();

export function syncSvgViewport(source, target) {
  for (const name of ['viewBox', 'width', 'height']) {
    const value = source.getAttribute(name);
    if (target.getAttribute(name) === value) continue;
    if (value === null) target.removeAttribute(name);
    else target.setAttribute(name, value);
  }
}

// Clone into a detached fragment: one attached-tree insertion, no variadic
// argument limit for a large mixed SVGObject/path projection.
function cloneSuffix(nodes, start, document) {
  const fragment = document.createDocumentFragment();
  for (let i = start; i < nodes.length; i++) fragment.appendChild(nodes[i].cloneNode(true));
  return fragment;
}

export function syncSvgPaths(source, target) {
  const stats = { reused: 0, inserted: 0, removed: 0, attributeWrites: 0, fallback: false };
  const incoming = source.childNodes;
  // A renderer SVGObject or any unfamiliar node must preserve its subtree;
  // don't attempt path reconciliation in that case.
  for (let i = 0; i < incoming.length; i++) {
    if (!plainPath(incoming[i])) {
      stats.fallback = true;
      stats.removed = target.childNodes.length;
      stats.inserted = incoming.length;
      target.replaceChildren(cloneSuffix(incoming, 0, target.ownerDocument));
      return stats;
    }
  }
  for (let i = 0; i < incoming.length; i++) {
    const from = incoming[i], to = target.childNodes[i];
    if (!to) {
      target.appendChild(cloneSuffix(incoming, i, target.ownerDocument));
      stats.inserted += incoming.length - i;
      break;
    }
    if (!plainPath(to)) {
      target.replaceChild(from.cloneNode(true), to);
      stats.removed++;
      stats.inserted++;
      continue;
    }
    stats.reused++;
    // NamedNodeMap is live; reverse traversal permits removals without a
    // temporary attribute array per retained SVG path.
    const previousAttributes = to.attributes;
    const nextAttributes = from.attributes;
    // SVGRenderer normally emits exactly d and style. Avoid walking both
    // NamedNodeMaps for that case; unusual or namespaced attributes still use
    // the full reconciliation below. Empty attribute values are valid.
    if (previousAttributes.length === 2 && nextAttributes.length === 2) {
      const d = from.getAttributeNS(null, 'd'), style = from.getAttributeNS(null, 'style');
      const oldD = to.getAttributeNS(null, 'd'), oldStyle = to.getAttributeNS(null, 'style');
      if (d !== null && style !== null && oldD !== null && oldStyle !== null) {
        if (d !== oldD) { to.setAttributeNS(null, 'd', d); stats.attributeWrites++; }
        if (style !== oldStyle) { to.setAttributeNS(null, 'style', style); stats.attributeWrites++; }
        continue;
      }
    }
    for (let j = previousAttributes.length - 1; j >= 0; j--) {
      const attr = previousAttributes[j];
      if (!from.hasAttributeNS(attr.namespaceURI, attr.localName)) {
        to.removeAttributeNS(attr.namespaceURI, attr.localName);
        stats.attributeWrites++;
      }
    }
    for (let j = 0; j < nextAttributes.length; j++) {
      const attr = nextAttributes[j];
      if (to.getAttributeNS(attr.namespaceURI, attr.localName) !== attr.value) {
        to.setAttributeNS(attr.namespaceURI, attr.name, attr.value);
        stats.attributeWrites++;
      }
    }
  }
  while (target.childNodes.length > incoming.length) {
    target.removeChild(target.lastChild);
    stats.removed++;
  }
  return stats;
}

// Minimal namespaced DOM for native Three.js SVGRenderer tests, not a renderer.
// Keep mutations faithful to the DOM so the production path mirror is exercised.
const SVG_NS = 'http://www.w3.org/2000/svg';

export class SvgElement {
  constructor(tagName, namespaceURI = SVG_NS) {
    this.nodeType = tagName === '#document-fragment' ? 11 : 1;
    this.tagName = tagName;
    this.localName = tagName.split(':').at(-1);
    this.namespaceURI = namespaceURI;
    this.childNodes = [];
    this._attributes = new Map();
    this.style = {};
    this.classList = { add: (...names) => {
      const classes = new Set((this.getAttribute('class') || '').split(/\s+/).filter(Boolean));
      names.forEach(name => classes.add(name));
      this.setAttribute('class', [...classes].join(' '));
    } };
    this.parentNode = null;
  }
  get ownerDocument() { return fixtureDocument; }
  get attributes() { return [...this._attributes.values()]; }
  get firstChild() { return this.childNodes[0] ?? null; }
  get lastChild() { return this.childNodes.at(-1) ?? null; }
  get childElementCount() { return this.childNodes.length; }
  hasChildNodes() { return this.childNodes.length !== 0; }
  _key(namespaceURI, localName) { return JSON.stringify([namespaceURI, localName]); }
  setAttribute(name, value) { this.setAttributeNS(null, name, value); }
  getAttribute(name) { return this.getAttributeNS(null, name); }
  removeAttribute(name) { this.removeAttributeNS(null, name); }
  setAttributeNS(namespaceURI, name, value) {
    const localName = namespaceURI ? name.split(':').at(-1) : name;
    this._attributes.set(this._key(namespaceURI, localName), { namespaceURI, name, localName, value: String(value) });
  }
  getAttributeNS(namespaceURI, localName) { return this._attributes.get(this._key(namespaceURI, localName))?.value ?? null; }
  hasAttributeNS(namespaceURI, localName) { return this._attributes.has(this._key(namespaceURI, localName)); }
  removeAttributeNS(namespaceURI, localName) { this._attributes.delete(this._key(namespaceURI, localName)); }
  cloneNode(deep = false) {
    const clone = new SvgElement(this.tagName, this.namespaceURI);
    for (const attr of this.attributes) clone.setAttributeNS(attr.namespaceURI, attr.name, attr.value);
    Object.assign(clone.style, this.style);
    if (deep) for (const child of this.childNodes) clone.appendChild(child.cloneNode(true));
    return clone;
  }
  appendChild(child) { return this.insertBefore(child, null); }
  insertBefore(child, before) {
    if (before !== null && before.parentNode !== this) throw new Error('Reference node is not a child');
    if (child === before) return child;
    // A fragment transfers its children, in order, without being attached.
    if (child.nodeType === 11) {
      for (const node of [...child.childNodes]) this.insertBefore(node, before);
      return child;
    }
    child.remove();
    const index = before === null ? this.childNodes.length : this.childNodes.indexOf(before);
    this.childNodes.splice(index, 0, child);
    child.parentNode = this;
    return child;
  }
  removeChild(child) {
    const index = this.childNodes.indexOf(child);
    if (index < 0) throw new Error('Node is not a child');
    this.childNodes.splice(index, 1);
    child.parentNode = null;
    return child;
  }
  replaceChild(child, old) {
    if (old.parentNode !== this) throw new Error('Node is not a child');
    if (child !== old) { this.insertBefore(child, old); this.removeChild(old); }
    return old;
  }
  replaceChildren(...children) {
    while (this.firstChild) this.removeChild(this.firstChild);
    children.forEach(child => this.appendChild(child));
  }
  remove() { this.parentNode?.removeChild(this); }
}

const fixtureDocument = {
  createDocumentFragment: () => new SvgElement('#document-fragment', null),
};

import catalogData from './catalog.json';
export interface Property { key: string; type: string; values?: string[] }
export interface Definition { id: string; key: string; symbol: string; props: Record<string, Property>; children: string[] }
export const catalog = catalogData as Record<string, Definition>;
export interface Part { family: string; props: Record<string, string | boolean>; children: Record<string, Part> }
export function part(family: string, props: object = {}, children: Record<string, Part> = {}): Part {
  const result = { family, props: { ...props }, children } as Part;
  validatePart(result); return result;
}
/** Validate recipes before touching Figma. No executable model output is accepted. */
export function validatePart(input: unknown, depth = 0, budget = { count: 0 }, path = 'component'): asserts input is Part {
  if (depth > 12 || ++budget.count > 500) throw new Error(`${path}: Component recipe exceeds nesting or size limit.`);
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error(`${path}: Expected a component recipe object {family, props, children}; received ${input === null ? 'null' : Array.isArray(input) ? 'array' : typeof input}. Omit unused child slots; use children: {} on leaves.`);
  const p = input as Part;
  const def = Object.prototype.hasOwnProperty.call(catalog, p.family) ? catalog[p.family] : undefined;
  if (!def) throw new Error(`${path}.family: Unknown component family: ${p.family}`);
  if (!p.props || typeof p.props !== 'object' || Array.isArray(p.props) || !p.children || typeof p.children !== 'object' || Array.isArray(p.children)) throw new Error(`${path}: Component props and children must be objects. Use props: {} and children: {} when empty.`);
  for (const [name, value] of Object.entries(p.props)) {
    const schema = Object.prototype.hasOwnProperty.call(def.props, name) ? def.props[name] : undefined;
    if (!schema) throw new Error(`${path}.props[${JSON.stringify(name)}]: Unknown property ${p.family}.${name}`);
    if (schema.type === 'BOOLEAN' ? typeof value !== 'boolean' : typeof value !== 'string') throw new Error(`${path}.props[${JSON.stringify(name)}]: Invalid value for ${name}`);
    if (typeof value === 'string' && value.length > 5000) throw new Error(`${path}.props[${JSON.stringify(name)}]: Text too long: ${name}`);
    if (schema.values && !schema.values.includes(String(value))) throw new Error(`${path}.props[${JSON.stringify(name)}]: Unsupported ${name}: ${value}. Allowed: ${schema.values.join(", ")}`);
  }
  for (const [name, child] of Object.entries(p.children)) {
    if (!def.children.includes(name)) throw new Error(`${path}.children[${JSON.stringify(name)}]: Unknown child slot ${p.family}.${name}`);
    validatePart(child, depth + 1, budget, `${path}.children[${JSON.stringify(name)}]`);
  }
}

// forked from design-sync lib/dts.mjs — relax isComponentName for @jambonz/ui-kit's
// terse typographic component names. The stock heuristic rejects any name matching
// /^[A-Z][A-Z0-9_]+$/ as a constant/enum (e.g. API, URL). This DS exports real React
// components under exactly such names — H1–H6 (heading levels), MS / MXS (meta-small,
// meta-xtra-small) — so they were silently dropped from the import. M and P survive the
// stock check only because they're single characters. Everything else is unchanged.
//
// Thin wrapper: re-export the real module's API, override only isComponentName.
export {
  findTypesRoot,
  partitionSubcomponents,
  exportedNames,
  loadDts,
  propsBodyFor,
  smartDefaultProps,
  jsdocFor,
} from '../../.ds-sync/lib/dts.mjs';

// Real components in this DS that the stock all-caps/-digit constant heuristic
// misclassifies. Scoped to an explicit allowlist so genuine constants/enums are
// still rejected.
const TERSE_COMPONENTS = new Set(['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'MS', 'MXS']);

export const isComponentName = (n) =>
  TERSE_COMPONENTS.has(n) ||
  (!n.endsWith('Props') &&
    !/^[A-Z][A-Z0-9_]+$/.test(n) &&
    !/(?:Manager|Placements|Context)$/.test(n) &&
    !/^use[A-Z]/.test(n));

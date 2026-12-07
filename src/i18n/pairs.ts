/**
 * Persian <-> English page pairs.
 *
 * The English site is a consulting-focused companion to the Persian learning site,
 * not a full translation, so only these pages have counterparts. They drive:
 *  - the language switch button (falls back to the other site's home page), and
 *  - reciprocal hreflang links, which Google requires to pair the two versions.
 */
export const LANG_PAIRS: Array<{ fa: string; en: string }> = [
  { fa: '/', en: '/en/' },
  { fa: '/consultation/', en: '/en/services/' },
  { fa: '/projects/', en: '/en/projects/' },
  { fa: '/instructors/dr-soroudi/', en: '/en/about/' },
  { fa: '/contact/', en: '/en/contact/' },
];

/**
 * Notes that have an English companion under /en/notes/<slug>/ (the
 * `notesEn` collection, src/content/notes-en/<slug>/). A note's slug is
 * listed here only once its English version is actually published —
 * adding a translation is as simple as dropping the slug in below.
 */
const TRANSLATED_NOTE_SLUGS: string[] = [
  'last-time-buy-spare-parts-problem',
  'pyomo-solvers',
  'google-colab',
  'facility-location-problem',
  'knapsack-project-selection',
  'vendor-managed-inventory',
  'risk-pooling-safety-stock',
  'mathematical-modeling-art',
  'time-dependent-vrp',
  'bin-packing-truck-loading',
  'epsilon-constraint-bi-objective',
  'stochastic-supply-chain-design',
  'uncertainty-modeling-note',
  'pyomo-optimization-guide',
  'cp-intro',
  'infeasible-model-diagnosis',
  'kkt-conditions-examples',
  'job-shop-scheduling-cp-sat',
  'cutting-stock-problem',
  'domino-fit-cp',
  'cp-debug',
  'cpsat-only-enforce-if-vs-big-m',
  'linearizing-binary-products',
  'sequential-solving-constraintlist-pyomo',
  'cpsat-scheduling-guide',
  'three-traits-good-optimization-model',
  'ten-lessons-optimization',
  'optimization-production-lessons',
  'paper-data-myth',
  'puzzle-calendar-cp',
  'tiling-puzzle-cp',
  'tsp-add-circuit',
  'linkedin-patches-cp',
  'large-neighborhood-search-guide',
  'gams-to-python-why-switch',
  'gams-good-coding-practices',
  'excel-python-io',
  'gams-to-python-supply-chain-network',
  'gams-to-python-production-inventory',
  'gams-to-python-supplier-selection',
  'gams-to-python-dynamic-economic-dispatch',
  'gdx2xls',
  'bilevel-optimization-stackelberg',
  'generalized-vehicle-routing-problem',
  'network-interdiction-problem',
  'eoq-quantity-discount',
  'multi-depot-vehicle-routing-problem',
  'vrp-with-backhauls',
  'two-echelon-vrp-micro-hub',
  'hydrothermal-scheduling',
  'pmu-allocation-cp-sat',
  'power-restoration-crew-scheduling',
  'pyomo-unit-commitment-guide',
  'seasonal-storage-arbitrage-problem',
  'transmission-expansion-planning-milp',
  'transmission-maintenance-scheduling',
  'volt-var-optimization',
  'wind-farm-layout-optimization',
  'blood-bank-inventory-management',
  'blood-inventory-management',
  'blood-supply-chain-optimization',
  'hospital-pharmacy-inventory',
  'medical-oxygen-crisis-distribution',
  'medical-residency-matching-problem',
  'medical-waste-collection-routing',
  'cold-chain-vaccine-routing',
  'organ-transport-logistics',
  'lab-specimen-courier-routing',
  'operating-room-scheduling',
  'outpatient-appointment-scheduling',
  'physician-on-call-scheduling',
  'hospital-staff-scheduling-lns',
  'chemotherapy-chair-scheduling',
  'dialysis-chair-scheduling',
  'mri-ct-scanner-scheduling',
  'radiotherapy-scheduling-optimization',
  'surgical-instrument-sterilization-scheduling',
  'ambulance-dispatch-location-optimization',
  'ambulance-location-mclp',
  'ambulance-relocation-problem',
  'battery-storage-scheduling-milp',
  'capacitor-placement-distribution-milp',
  'carbon-cap-and-trade-supply-chain',
  'carbon-constrained-lot-sizing',
  'dc-opf',
  'demand-response-scheduling-milp',
  'dist-reconfiguration',
  'economic-emission-dispatch',
  'energy-hub-optimization',
  'ev-charging-station-siting-milp',
  'p2p-energy-trading-optimization',
  'smart-grid-optimization',
  'ac-studies',
  'contraflow-lane-reversal-evacuation',
  'debris-clearance-arc-routing',
  'disaster-debris-management-network',
  'disaster-relief-donation-sorting',
  'disaster-volunteer-scheduling',
  'food-rescue-network-optimization',
  'max-flow-evacuation-planning',
  'post-disaster-damage-assessment-routing',
  'post-disaster-reconstruction-scheduling',
  'refugee-camp-location-planning',
  'search-rescue-team-routing',
  'truck-drone-relief-delivery',
  'wildfire-suppression-resource-allocation',
  'container-loading-optimization',
  'container-relocation-problem',
  'container-stowage-planning',
  'cross-docking-truck-scheduling',
  'empty-container-repositioning',
  'berth-allocation-problem',
  'green-intermodal-mode-selection',
  'omnichannel-order-fulfillment-allocation',
  'returnable-packaging-pooling-network',
  'transportation-economies-of-scale',
  'warehouse-slotting-optimization',
  'bike-sharing-rebalancing-problem',
  'green-fleet-size-mix-vrp',
  'milk-collection-routing-problem',
  'closed-loop-supply-chain',
  'green-fleet-replacement-planning',
  "airline-crew-planning",
  "crew-pairing-problem",
  "employee-shift-scheduling-cp-sat",
  "retail-staff-scheduling-cp-sat",
  "brick-factory-scheduling",
  "sales-territory-design-districting",
  "vaccination-center-location-allocation",
  "dial-a-ride-patient-transport",
  "pandemic-vaccine-dose-allocation",
  "consignment-inventory-medical-devices",
  "emergency-department-discrete-event-simulation",
  "freight-procurement-combinatorial-auction",
  "industrial-symbiosis-network-design",
  "multi-item-inventory-budget-allocation",
  "parcel-locker-location-allocation",
  "health-systems-thesis-topics",
  'liner-shipping-speed-optimization',
  'optimization-model-types-taxonomy',
  'nurse-rescheduling-optimization',
  'physician-multi-specialty-scheduling',
  'hospital-staffing-uncertain-demand',
  'fairness-constraints-healthcare-scheduling',
  'pareto-frontier-generation-python',
  'augmecon-multi-objective-optimization',
  'lexicographic-optimization-or-tools',
  'cp-sat-conflicting-constraints',
];

const withSlash = (p: string) => (p.endsWith('/') ? p : `${p}/`);

/** Counterpart of a /notes/<slug>/ <-> /en/notes/<slug>/ pair, if the note is translated. */
function noteCounterpart(p: string): { lang: 'fa' | 'en'; path: string } | undefined {
  const faMatch = p.match(/^\/notes\/([^/]+)\/$/);
  if (faMatch && TRANSLATED_NOTE_SLUGS.includes(faMatch[1])) {
    return { lang: 'en', path: `/en/notes/${faMatch[1]}/` };
  }
  const enMatch = p.match(/^\/en\/notes\/([^/]+)\/$/);
  if (enMatch && TRANSLATED_NOTE_SLUGS.includes(enMatch[1])) {
    return { lang: 'fa', path: `/notes/${enMatch[1]}/` };
  }
  return undefined;
}

/** Counterpart of a path in the other language, or undefined if it has none. */
export function counterpart(pathname: string): { lang: 'fa' | 'en'; path: string } | undefined {
  const p = withSlash(decodeURI(pathname));
  for (const pair of LANG_PAIRS) {
    if (pair.fa === p) return { lang: 'en', path: pair.en };
    if (pair.en === p) return { lang: 'fa', path: pair.fa };
  }
  return noteCounterpart(p);
}

/** Where the language button should go from this page. */
export function switchTarget(pathname: string): string {
  const pair = counterpart(pathname);
  if (pair) return pair.path;
  return decodeURI(pathname).startsWith('/en/') ? '/' : '/en/';
}

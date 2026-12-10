import type { ConceptTemplate, ConsultationTier, PortfolioProject } from '../types';

export const HERO_IMAGE_PATH = '/src/assets/images/hero_penthouse_living_1796892998107.jpg';

export const STUDIO_CONTACT = {
  brandName: 'DR Interior Works',
  shortName: 'Dr Interiors',
  tagline: 'Design Space · Define Living',
  subTagline: 'Designing Spaces, Defining Lifestyles',
  city: 'Bengaluru, India',
  principal: 'Dileep Kumar Reddy',
  phone: '8123569994',
  phoneDisplay: '+91 81235 69994',
  instagramHandle: '@dr_interior_works',
  logoCrestImage: '/assets/aistudio/Screenshot_2026-12-10-14-35-11-511_com.instagram.android_9a1ecded.jpg',
  rateFlyerImage: '/assets/aistudio/Screenshot_2026-12-10-14-35-00-621_com.instagram.android_cb3823d2.jpg',
};

export interface CoreServiceItem {
  id: string;
  title: string;
  detail: string;
}

export const CORE_SERVICES: CoreServiceItem[] = [
  {
    id: 'modular-kitchen',
    title: 'Modular Kitchen',
    detail: 'Ergonomic L, U, and island layouts in BWP marine-grade ply.',
  },
  {
    id: 'wardrobe',
    title: 'Wardrobe',
    detail: 'Floor-to-ceiling hinged and sliding wardrobes with custom organizers.',
  },
  {
    id: 'tv-unit',
    title: 'TV Unit',
    detail: 'Fluted paneling, concealed cable conduits, and floating stone ledges.',
  },
  {
    id: 'furniture',
    title: 'Furniture',
    detail: 'Bespoke upholstered seating, dining tables, and storage box beds.',
  },
  {
    id: 'false-ceiling',
    title: 'False Ceiling',
    detail: 'Layered gypsum coves, recessed linear profiles, and warm ambient dimming.',
  },
  {
    id: 'complete-solutions',
    title: 'Complete Interior Solutions',
    detail: 'End-to-end residential & commercial execution across Bengaluru.',
  },
];

export interface MaterialRateItem {
  id: string;
  workType: string;
  minRateInr: number;
  maxRateInr: number;
  defaultSqFt: number;
  imageUrl: string;
}

export const MATERIAL_RATE_CARD: MaterialRateItem[] = [
  {
    id: 'modular-kitchen',
    workType: 'Modular Kitchen',
    minRateInr: 1199,
    maxRateInr: 2199,
    defaultSqFt: 110,
    imageUrl: '/src/assets/images/portfolio_obsidian_kitchen_1796892997532.jpg',
  },
  {
    id: 'wardrobe',
    workType: 'Wardrobe',
    minRateInr: 899,
    maxRateInr: 1899,
    defaultSqFt: 140,
    imageUrl: '/src/assets/images/portfolio_travertine_suite_1796892999128.jpg',
  },
  {
    id: 'tv-unit',
    workType: 'TV Unit',
    minRateInr: 1099,
    maxRateInr: 2099,
    defaultSqFt: 55,
    imageUrl: '/src/assets/images/hero_penthouse_living_1796892998107.jpg',
  },
  {
    id: 'crockery-unit',
    workType: 'Crockery Unit',
    minRateInr: 1199,
    maxRateInr: 2199,
    defaultSqFt: 45,
    imageUrl: '/src/assets/images/portfolio_dining_gallery_1796892996684.jpg',
  },
  {
    id: 'shoe-rack',
    workType: 'Shoe Rack',
    minRateInr: 799,
    maxRateInr: 1599,
    defaultSqFt: 24,
    imageUrl: '/src/assets/images/portfolio_atrium_lounge_1796892997104.jpg',
  },
  {
    id: 'wall-paneling',
    workType: 'Wall Paneling',
    minRateInr: 699,
    maxRateInr: 1599,
    defaultSqFt: 120,
    imageUrl: '/src/assets/images/portfolio_travertine_suite_1796892999128.jpg',
  },
  {
    id: 'box-bed',
    workType: 'Box Bed',
    minRateInr: 999,
    maxRateInr: 1899,
    defaultSqFt: 42,
    imageUrl: '/src/assets/images/portfolio_travertine_suite_1796892999128.jpg',
  },
];

export const MATERIAL_COST_INCLUDES: string[] = [
  'BWP / BWR Plywood (Brand as per selection)',
  'Laminate (Brand as per selection)',
  'Edge Band',
  'Screws & Adhesive',
  'Basic Fitting Material',
];

export const EXTRA_CHARGES_EXCLUDED: string[] = [
  'Premium Hardware (Hettich / Ebco / Häfele)',
  'Glass / Mirror / Acrylic / PU Finish',
  'Electrical & Plumbing Work',
  'Transportation',
  'GST (if applicable)',
];

export const QUOTATION_NOTE =
  'Above prices are approximate and may vary according to design, material brand, site condition, and total quantity. Final quotation will be provided after site visit and design confirmation.';

export const PORTFOLIO_IMAGE_PRESETS: { label: string; url: string }[] = [
  { label: 'Obsidian Sky Penthouse', url: '/src/assets/images/hero_penthouse_living_1796892998107.jpg' },
  { label: 'Nero Marquina Kitchen', url: '/src/assets/images/portfolio_obsidian_kitchen_1796892997532.jpg' },
  { label: 'Walnut & Travertine Suite', url: '/src/assets/images/portfolio_travertine_suite_1796892999128.jpg' },
  { label: 'Vespera Lounge Atrium', url: '/src/assets/images/portfolio_atrium_lounge_1796892997104.jpg' },
  { label: 'Smoked Bronze Wine Salon', url: '/src/assets/images/portfolio_dining_gallery_1796892996684.jpg' },
];

export const INITIAL_PORTFOLIO_PROJECTS: PortfolioProject[] = [
  {
    id: 'obsidian-sky-penthouse',
    title: 'Indiranagar Sky Penthouse',
    category: 'Living Spaces',
    location: 'Indiranagar, Bengaluru',
    areaSqFt: 4200,
    year: 2026,
    summary:
      'A double-aspect Bengaluru residence anchored by smoked walnut TV paneling, false ceiling linear coves, monolithic travertine tables, and brushed champagne brass luminaires.',
    materials: ['Smoked Walnut', 'BWP Marine Plywood', 'Honed Travertine', 'Brushed Brass'],
    imageUrl: '/src/assets/images/hero_penthouse_living_1796892998107.jpg',
    featured: true,
  },
  {
    id: 'nero-marquina-atelier',
    title: 'Koramangala Modular Culinary Atelier',
    category: 'Kitchens & Dining',
    location: 'Koramangala, Bengaluru',
    areaSqFt: 1450,
    year: 2026,
    summary:
      'Bespoke modular kitchen centered around a mitered Nero Marquina waterfall island, fluted dark oak tall wardrobes and cabinetry, Häfele soft-close hardware, and 2700K coves.',
    materials: ['BWP Plywood', 'Fluted Dark Oak Laminate', 'Nero Marquina', 'Häfele Hardware'],
    imageUrl: '/src/assets/images/portfolio_obsidian_kitchen_1796892997532.jpg',
    featured: false,
  },
  {
    id: 'travertine-sanctuary-suite',
    title: 'Sadashivanagar Master Suite & Box Bed',
    category: 'Master Suites',
    location: 'Sadashivanagar, Bengaluru',
    areaSqFt: 1180,
    year: 2025,
    summary:
      'Quiet acoustic master suite featuring floor-to-ceiling ribbed walnut wall paneling, custom hydraulic storage box bed, sliding wardrobe wall, and grazing false ceiling coves.',
    materials: ['Ribbed Walnut Paneling', 'BWR Plywood', 'Travertine Plinths', 'Charcoal Linen'],
    imageUrl: '/src/assets/images/portfolio_travertine_suite_1796892999128.jpg',
    featured: false,
  },
  {
    id: 'vespera-private-atrium',
    title: 'Lavelle Road Private Lounge Atrium',
    category: 'Commercial',
    location: 'Lavelle Road, Bengaluru',
    areaSqFt: 6800,
    year: 2026,
    summary:
      'Double-height hospitality reception sculpted from dark mineral plaster columns, custom reception furniture, a curved travertine desk, and suspended champagne bronze lighting.',
    materials: ['Charcoal Mineral Plaster', 'Fluted Travertine', 'Cast Bronze', 'Custom Furniture'],
    imageUrl: '/src/assets/images/portfolio_atrium_lounge_1796892997104.jpg',
    featured: true,
  },
  {
    id: 'smoked-bronze-wine-salon',
    title: 'Jayanagar Crockery & Dining Salon',
    category: 'Kitchens & Dining',
    location: 'Jayanagar, Bengaluru',
    areaSqFt: 980,
    year: 2025,
    summary:
      'Intimate private dining room featuring an illuminated walnut crockery unit with tinted glass shutters, smoked bronze dining table, and textured charcoal limewash walls.',
    materials: ['Tinted Glass Shutters', 'American Walnut', 'Limewash Charcoal', 'Hettich Hinges'],
    imageUrl: '/src/assets/images/portfolio_dining_gallery_1796892996684.jpg',
    featured: false,
  },
];

export const CONSULTATION_TIERS: ConsultationTier[] = [
  {
    id: 'discovery',
    name: 'Concept Discovery',
    duration: '45 min',
    priceUsd: 999,
    deliverable: 'Spatial direction & material mood summary',
    summary: 'Studio consultation for single-room makeovers, TV units, wardrobes, or kitchen planning.',
  },
  {
    id: 'space-audit',
    name: 'Site Visit & Space Audit',
    duration: '90 min',
    priceUsd: 2499,
    deliverable: 'Bengaluru site measurement & itemized ₹/sq.ft. quotation',
    summary: 'On-site inspection across Bengaluru with Dileep Kumar Reddy’s team for layout & budget clarity.',
  },
  {
    id: 'turnkey-blueprint',
    name: 'Turnkey Residence Blueprint',
    duration: '120 min',
    priceUsd: 4999,
    deliverable: 'Full home 2D zoning, false ceiling plan & final execution roadmap',
    summary: 'Complete end-to-end interior charter for apartments, villas, and commercial offices.',
  },
];

export const DAILY_TIME_SLOTS: string[] = [
  '10:00 AM',
  '11:30 AM',
  '02:00 PM',
  '04:00 PM',
  '06:00 PM',
];

export const STUDIO_METRICS: { value: string; label: string }[] = [
  { value: 'Bengaluru', label: 'Primary Studio & Execution Base' },
  { value: '₹699+', label: 'Material Rates Per Sq. Ft.' },
  { value: 'BWP / BWR', label: 'Moisture-Resistant Plywood Core' },
  { value: '8123569994', label: 'Direct Studio Line · Dileep Kumar Reddy' },
];

export const CONCEPT_TEMPLATES: ConceptTemplate[] = [
  {
    id: 'penthouse-plan',
    title: 'Penthouse Living Floor Plan',
    roomType: 'Living & Dining Residence',
    drawingMode: 'Architectural Floor Plan',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 560" width="900" height="560">
  <g id="layer-canvas" data-layer-name="01. Studio Background & Grid">
    <rect x="0" y="0" width="900" height="560" fill="#0F0F13" />
    <path d="M60 60 H840 M60 160 H840 M60 260 H840 M60 360 H840 M60 460 H840 M180 60 V500 M360 60 V500 M540 60 V500 M720 60 V500" stroke="#24242C" stroke-width="1" stroke-dasharray="4 6" fill="none" />
  </g>
  <g id="layer-walls" data-layer-name="02. Structural Walls & Glazing">
    <rect x="80" y="70" width="740" height="420" fill="none" stroke="#F4F2EE" stroke-width="6" />
    <line x1="80" y1="70" x2="820" y2="70" stroke="#D4AF6A" stroke-width="3" />
    <line x1="520" y1="70" x2="520" y2="310" stroke="#F4F2EE" stroke-width="5" />
    <line x1="520" y1="390" x2="520" y2="490" stroke="#F4F2EE" stroke-width="5" />
    <rect x="110" y="64" width="380" height="12" fill="#2A2A34" stroke="#D4AF6A" stroke-width="1.5" />
  </g>
  <g id="layer-millwork" data-layer-name="03. Walnut Millwork & Stone">
    <rect x="100" y="420" width="220" height="48" rx="2" fill="#3C2F27" stroke="#8C6D46" stroke-width="1.5" />
    <rect x="555" y="105" width="235" height="62" rx="2" fill="#23232B" stroke="#D4AF6A" stroke-width="1.5" />
    <rect x="580" y="215" width="180" height="72" rx="3" fill="#1C1C22" stroke="#A1A1AA" stroke-width="1.5" />
  </g>
  <g id="layer-furniture" data-layer-name="04. Furniture & Seating">
    <rect x="135" y="155" width="295" height="190" rx="6" fill="#191920" stroke="#52525B" stroke-width="1.5" />
    <path d="M165 180 H400 V245 H235 V320 H165 Z" fill="#2B2B34" stroke="#F4F2EE" stroke-width="1.5" />
    <rect x="260" y="265" width="120" height="58" rx="2" fill="#C7B299" stroke="#D4AF6A" stroke-width="1.5" />
    <circle cx="445" cy="285" r="24" fill="#2B2B34" stroke="#D4AF6A" stroke-width="1.5" />
  </g>
  <g id="layer-lighting" data-layer-name="05. Champagne Lighting Plan">
    <line x1="210" y1="220" x2="380" y2="220" stroke="#D4AF6A" stroke-width="2.5" />
    <circle cx="210" cy="220" r="6" fill="#D4AF6A" />
    <circle cx="380" cy="220" r="6" fill="#D4AF6A" />
    <circle cx="670" cy="251" r="14" fill="none" stroke="#D4AF6A" stroke-width="1.5" stroke-dasharray="3 3" />
    <circle cx="670" cy="251" r="4" fill="#D4AF6A" />
  </g>
  <g id="layer-annotations" data-layer-name="06. Room Labels & Dimensions">
    <text x="165" y="130" fill="#F4F2EE" font-family="Plus Jakarta Sans, sans-serif" font-size="16" font-weight="600">INDIRANAGAR LIVING SALON</text>
    <text x="165" y="148" fill="#D4AF6A" font-family="JetBrains Mono, monospace" font-size="12">28' 0" x 18' 6" — 518 SQ FT</text>
    <text x="580" y="340" fill="#F4F2EE" font-family="Plus Jakarta Sans, sans-serif" font-size="16" font-weight="600">MODULAR KITCHEN</text>
    <text x="580" y="358" fill="#D4AF6A" font-family="JetBrains Mono, monospace" font-size="12">18' 0" x 14' 0" — BWP PLYWOOD</text>
    <text x="112" y="405" fill="#A1A1AA" font-family="Plus Jakarta Sans, sans-serif" font-size="13">FLUTED WALNUT TV UNIT &amp; PANELING</text>
    <text x="115" y="518" fill="#A1A1AA" font-family="JetBrains Mono, monospace" font-size="12">DR INTERIOR WORKS · BENGALURU · SCALE 1:50</text>
  </g>
</svg>`,
  },
  {
    id: 'kitchen-elevation',
    title: 'Modular Kitchen Elevation',
    roomType: 'Bespoke Culinary Atelier',
    drawingMode: 'Interior Elevation',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 560" width="900" height="560">
  <g id="elev-bg" data-layer-name="01. Elevation Backdrop">
    <rect x="0" y="0" width="900" height="560" fill="#101014" />
    <line x1="70" y1="450" x2="830" y2="450" stroke="#52525B" stroke-width="2" />
  </g>
  <g id="elev-joinery" data-layer-name="02. BWP Modular Cabinetry">
    <rect x="90" y="90" width="150" height="360" fill="#3B2D23" stroke="#8C6D46" stroke-width="1.5" />
    <rect x="240" y="90" width="380" height="125" fill="#3B2D23" stroke="#8C6D46" stroke-width="1.5" />
    <rect x="620" y="90" width="190" height="360" fill="#3B2D23" stroke="#8C6D46" stroke-width="1.5" />
    <rect x="240" y="325" width="380" height="125" fill="#2A2019" stroke="#8C6D46" stroke-width="1.5" />
  </g>
  <g id="elev-stone" data-layer-name="03. Marble Backsplash & Island">
    <rect x="240" y="215" width="380" height="110" fill="#1A1A20" stroke="#A1A1AA" stroke-width="1.5" />
    <path d="M265 290 L355 235 L465 280 L590 225" stroke="#D4AF6A" stroke-width="1" stroke-opacity="0.55" fill="none" />
    <rect x="290" y="355" width="320" height="95" fill="#16161B" stroke="#D4AF6A" stroke-width="2" />
  </g>
  <g id="elev-fixtures" data-layer-name="04. Champagne Brass Fixtures">
    <line x1="250" y1="220" x2="610" y2="220" stroke="#D4AF6A" stroke-width="3" />
    <line x1="380" y1="60" x2="380" y2="195" stroke="#D4AF6A" stroke-width="1.5" />
    <circle cx="380" cy="205" r="14" fill="#D4AF6A" fill-opacity="0.25" stroke="#D4AF6A" stroke-width="2" />
    <line x1="520" y1="60" x2="520" y2="195" stroke="#D4AF6A" stroke-width="1.5" />
    <circle cx="520" cy="205" r="14" fill="#D4AF6A" fill-opacity="0.25" stroke="#D4AF6A" stroke-width="2" />
  </g>
  <g id="elev-text" data-layer-name="05. Material Callouts">
    <text x="95" y="72" fill="#F4F2EE" font-family="Plus Jakarta Sans, sans-serif" font-size="16" font-weight="600">BWP MARINE PLYWOOD &amp; LAMINATE FINISH</text>
    <text x="255" y="275" fill="#F4F2EE" font-family="Plus Jakarta Sans, sans-serif" font-size="14">NERO MARQUINA BACKSPLASH</text>
    <text x="320" y="408" fill="#D4AF6A" font-family="JetBrains Mono, monospace" font-size="13">MODULAR ISLAND · ₹1,199–2,199/SQ.FT</text>
    <text x="90" y="492" fill="#A1A1AA" font-family="JetBrains Mono, monospace" font-size="12">DR INTERIOR WORKS · BENGALURU · HÄFELE / HETTICH READY</text>
  </g>
</svg>`,
  },
];

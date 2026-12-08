import type { EncroachmentObservation, EnvironmentalAlert } from '../../src/types/jalraksh';

/**
 * Seed records carried over from the original project.
 *
 * DATA-INTEGRITY POLICY
 * None of these records ships with a verifiable source link, and this project has not independently
 * confirmed any of them. Therefore every seed record:
 *   - is marked citationStatus = 'needs_citation' with sourceUrl = null,
 *   - has its verification status reset to 'Unverified Observation',
 *   - has any legal / "officially documented" classification reduced to 'Potential encroachment',
 *   - has confidence reduced to the lowest level,
 *   - has the unverified original source text preserved but explicitly labelled as an unverified claim,
 *   - has its satellite-comparison reference removed (no such comparison was run by this project).
 * No replacement values were invented. An admin can attach a real https:// source link and raise the
 * status again through the admin-protected PATCH endpoint.
 */
export const SEED_CREATED_AT = '2026-12-07T00:00:00.000Z';

const CLAIM = 'Unverified claim, no source link supplied: ';
const NEEDS = 'Needs citation — ';

export const SEED_OBSERVATIONS: EncroachmentObservation[] = [
  {
    id: 'obs-ameenpur-2024-ftl',
    lakeId: 'ameenpur-lake',
    lakeName: 'Ameenpur Lake',
    locationDescription: 'Northern & eastern FTL/buffer fringe near Ameenpur residential layouts',
    coordinates: { lat: 17.5231, lng: 78.3324 },
    observationDate: '2024-08-25',
    changeCategory: 'FTL buffer change',
    classification: 'Potential encroachment',
    confidenceLevel: 'Low',
    supportingSource: `${CLAIM}HYDRAA / Sangareddy Revenue Department FTL Demarcation Enforcement (2024)`,
    evidenceSummary:
      `${NEEDS}Unauthorized structures within notified Full Tank Level (FTL) and buffer zone documented and cleared during state enforcement surveys at Ameenpur Biodiversity Heritage Site.`,
    sourceUrl: null,
    citationStatus: 'needs_citation',
    verificationStatus: 'Unverified Observation',
    createdAt: SEED_CREATED_AT,
  },
  {
    id: 'obs-durgam-2023-buffer',
    lakeId: 'durgam-cheruvu',
    lakeName: 'Durgam Cheruvu',
    locationDescription: 'North-western catchment interface toward Madhapur / Kavuri Hills',
    coordinates: { lat: 17.4342, lng: 78.3872 },
    observationDate: '2024-07-15',
    changeCategory: 'Built-up expansion',
    classification: 'Potential encroachment',
    confidenceLevel: 'Low',
    supportingSource: `${CLAIM}Telangana High Court & HMDA Lake Protection Committee FTL Notices`,
    evidenceSummary:
      `${NEEDS}High-density commercial/residential intensification bordering the 30 m buffer zone documented in municipal FTL demarcation notices; subject to ongoing legal/survey verification.`,
    sourceUrl: null,
    citationStatus: 'needs_citation',
    verificationStatus: 'Unverified Observation',
    createdAt: SEED_CREATED_AT,
  },
  {
    id: 'obs-fox-sagar-tail',
    lakeId: 'fox-sagar',
    lakeName: 'Fox Sagar',
    locationDescription: 'South-western tail-end margin near Jeedimetla Industrial Area',
    coordinates: { lat: 17.5162, lng: 78.4648 },
    observationDate: '2024-05-10',
    changeCategory: 'Land-use conversion',
    classification: 'Detected land-use change',
    confidenceLevel: 'Low',
    supportingSource: `${CLAIM}Landsat Collection 2 archive (2002–2024) visual boundary inspection`,
    evidenceSummary:
      `${NEEDS}Long-term conversion of shallow seasonal tail-end wetland to hardened industrial/warehouse surfaces observable across 2002–2024 Landsat archives; requires official HMDA cadastral overlay for legal FTL attribution.`,
    sourceUrl: null,
    citationStatus: 'needs_citation',
    verificationStatus: 'Unverified Observation',
    createdAt: SEED_CREATED_AT,
  },
  {
    id: 'obs-malkam-restoration',
    lakeId: 'malkam-cheruvu',
    lakeName: 'Malkam Cheruvu',
    locationDescription: 'Main tank basin & eastern shoreline',
    coordinates: { lat: 17.4094, lng: 78.3811 },
    observationDate: '2023-11-18',
    changeCategory: 'Water spread reduction',
    classification: 'Detected land-use change',
    confidenceLevel: 'Low',
    supportingSource: `${CLAIM}HMDA / GHMC Raidurgam Lake Restoration Record`,
    evidenceSummary:
      `${NEEDS}Shoreline reconfiguration associated with engineered bunding, walkway construction, and removal of invasive water hyacinth mats (positive open-water restoration visibility).`,
    sourceUrl: null,
    citationStatus: 'needs_citation',
    verificationStatus: 'Unverified Observation',
    createdAt: SEED_CREATED_AT,
  },
];

export const SEED_ALERTS: EnvironmentalAlert[] = [
  {
    id: 'alert-ameenpur-bhs',
    lakeId: 'ameenpur-lake',
    lakeName: 'Ameenpur Lake',
    location: 'Ameenpur Mandal, Sangareddy District',
    detectionDate: '2024-08-25',
    category: 'Potential encroachment',
    title: 'FTL & Buffer Zone Enforcement Around Biodiversity Heritage Site',
    evidence:
      `${NEEDS}Revenue and HYDRAA field surveys identified unauthorized residential plots and structures encroaching within the notified FTL buffer perimeter.`,
    source: `${CLAIM}Telangana State Biodiversity Board / Sangareddy Revenue Records`,
    sourceUrl: null,
    citationStatus: 'needs_citation',
    confidenceLevel: 'Preliminary',
    verificationStatus: 'Unverified Observation',
  },
  {
    id: 'alert-hussain-sagar-hyacinth',
    lakeId: 'hussain-sagar',
    lakeName: 'Hussain Sagar',
    location: 'Central Hyderabad (Kukatpally & Banjara Nala Inlets)',
    detectionDate: '2024-06-12',
    category: 'Land-use changes',
    title: 'Seasonal Eutrophication & Macrophyte Cover at Northern Nala Inlets',
    evidence:
      `${NEEDS}TSPCB water quality monitoring and Sentinel-2 optical scenes document recurring dense water hyacinth mats driven by nutrient-rich stormwater/sewage inflows.`,
    source: `${CLAIM}Telangana Pollution Control Board (TGPCB) & HMDA`,
    sourceUrl: null,
    citationStatus: 'needs_citation',
    confidenceLevel: 'Preliminary',
    verificationStatus: 'Unverified Observation',
  },
  {
    id: 'alert-mir-alam-eutrophication',
    lakeId: 'mir-alam-tank',
    lakeName: 'Mir Alam Tank',
    location: 'Bahadurpura, South Hyderabad',
    detectionDate: '2024-04-18',
    category: 'Vegetation loss',
    title: 'Severe Macrophyte Mat Expansion & Dissolved Oxygen Stress',
    evidence:
      `${NEEDS}Persistent aquatic weed coverage across western arms and untreated nala inflows impacting adjacent Nehru Zoological Park wetland buffer.`,
    source: `${CLAIM}TSPCB Surface Water Monitoring Bulletins`,
    sourceUrl: null,
    citationStatus: 'needs_citation',
    confidenceLevel: 'Preliminary',
    verificationStatus: 'Unverified Observation',
  },
  {
    id: 'alert-malkam-rehab',
    lakeId: 'malkam-cheruvu',
    lakeName: 'Malkam Cheruvu',
    location: 'Raidurg, West Hyderabad',
    detectionDate: '2023-12-05',
    category: 'Environmental conservation updates',
    title: 'Ecological Rehabilitation & Open-Water Surface Recovery',
    evidence:
      `${NEEDS}Post-restoration satellite scenes and HMDA updates confirm clearance of dense hyacinth mats, bund stabilization, and floating wetland deployment.`,
    source: `${CLAIM}HMDA / GHMC Urban Lake Restoration Records`,
    sourceUrl: null,
    citationStatus: 'needs_citation',
    confidenceLevel: 'Preliminary',
    verificationStatus: 'Unverified Observation',
  },
  {
    id: 'alert-kapra-cd-waste',
    lakeId: 'kapra-lake',
    lakeName: 'Kapra Lake',
    location: 'Kapra / Sainikpuri, North-East Hyderabad',
    detectionDate: '2024-03-22',
    category: 'Significant shoreline changes',
    title: 'Shoreline Debris Dumping & Feeder Channel Constriction Reported',
    evidence:
      `${NEEDS}Municipal inspections and historical optical imagery comparison indicate localized filling along eastern fringe requiring FTL pillar verification.`,
    source: `${CLAIM}GHMC Kapra Circle & Citizen Conservation Documentation`,
    sourceUrl: null,
    citationStatus: 'needs_citation',
    confidenceLevel: 'Preliminary',
    verificationStatus: 'Unverified Observation',
  },
];

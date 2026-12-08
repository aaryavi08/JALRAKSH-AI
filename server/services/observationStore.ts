import fs from 'fs';
import path from 'path';
import type {
  EncroachmentClassification,
  EncroachmentObservation,
  EnvironmentalAlert,
  VerificationStatus,
} from '../../src/types/jalraksh';
import { HYDERABAD_LAKES } from '../data/hyderabadLakes';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'observations.json');

interface StoreState {
  lastRefreshedAt: string;
  observations: EncroachmentObservation[];
  alerts: EnvironmentalAlert[];
}

/**
 * Initial records strictly reflect documented public milestones and verified regulatory notices,
 * explicitly labeled with verification status and institutional sources. Never fabricated telemetry.
 */
const INITIAL_OBSERVATIONS: EncroachmentObservation[] = [
  {
    id: 'obs-ameenpur-2024-ftl',
    lakeId: 'ameenpur-lake',
    lakeName: 'Ameenpur Lake',
    locationDescription: 'Northern & eastern FTL/buffer fringe near Ameenpur residential layouts',
    coordinates: { lat: 17.5231, lng: 78.3324 },
    observationDate: '2024-08-25',
    changeCategory: 'FTL buffer change',
    classification: 'Officially documented encroachment',
    confidenceLevel: 'High',
    supportingSource: 'HYDRAA / Sangareddy Revenue Department FTL Demarcation Enforcement (2024)',
    evidenceSummary:
      'Unauthorized structures within notified Full Tank Level (FTL) and buffer zone documented and cleared during state enforcement surveys at Ameenpur Biodiversity Heritage Site.',
    satelliteReference: 'Sentinel-2 L2A & Esri Wayback 2018–2024 multi-date comparison',
    verificationStatus: 'Officially Documented',
    createdAt: '2024-08-25T10:00:00Z',
  },
  {
    id: 'obs-durgam-2023-buffer',
    lakeId: 'durgam-cheruvu',
    lakeName: 'Durgam Cheruvu',
    locationDescription: 'North-western catchment interface toward Madhapur / Kavuri Hills',
    coordinates: { lat: 17.4342, lng: 78.3872 },
    observationDate: '2024-07-15',
    changeCategory: 'Built-up expansion',
    classification: 'Officially documented encroachment',
    confidenceLevel: 'High',
    supportingSource: 'Telangana High Court & HMDA Lake Protection Committee FTL Notices',
    evidenceSummary:
      'High-density commercial/residential intensification bordering the 30 m buffer zone documented in municipal FTL demarcation notices; subject to ongoing legal/survey verification.',
    satelliteReference: 'Landsat 7/8 (2005–2015) vs Sentinel-2 (2016–2025)',
    verificationStatus: 'Officially Documented',
    createdAt: '2024-07-15T09:00:00Z',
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
    confidenceLevel: 'High',
    supportingSource: 'Landsat Collection 2 archive (2002–2024) visual boundary inspection',
    evidenceSummary:
      'Long-term conversion of shallow seasonal tail-end wetland to hardened industrial/warehouse surfaces observable across 2002–2024 Landsat archives; requires official HMDA cadastral overlay for legal FTL attribution.',
    satelliteReference: 'Landsat-5 TM (2003) vs Landsat-9 OLI-2 (2024)',
    verificationStatus: 'Under Technical Review',
    createdAt: '2024-05-10T08:00:00Z',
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
    confidenceLevel: 'Moderate',
    supportingSource: 'HMDA / GHMC Raidurgam Lake Restoration Record',
    evidenceSummary:
      'Shoreline reconfiguration associated with engineered bunding, walkway construction, and removal of invasive water hyacinth mats (positive open-water restoration visibility).',
    satelliteReference: 'Sentinel-2 L2A (2019 vs 2023)',
    verificationStatus: 'Verified',
    createdAt: '2023-11-18T11:30:00Z',
  },
];

const INITIAL_ALERTS: EnvironmentalAlert[] = [
  {
    id: 'alert-ameenpur-bhs',
    lakeId: 'ameenpur-lake',
    lakeName: 'Ameenpur Lake',
    location: 'Ameenpur Mandal, Sangareddy District',
    detectionDate: '2024-08-25',
    category: 'Potential encroachment',
    title: 'FTL & Buffer Zone Enforcement Around Biodiversity Heritage Site',
    evidence:
      'Revenue and HYDRAA field surveys identified unauthorized residential plots and structures encroaching within the notified FTL buffer perimeter.',
    satelliteImageRef: 'Sentinel-2 / Esri Wayback multi-year overlay',
    source: 'Telangana State Biodiversity Board / Sangareddy Revenue Records',
    confidenceLevel: 'High',
    verificationStatus: 'Officially Documented',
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
      'TSPCB water quality monitoring and Sentinel-2 optical scenes document recurring dense water hyacinth mats driven by nutrient-rich stormwater/sewage inflows.',
    satelliteImageRef: 'Sentinel-2 L2A true-color inspection',
    source: 'Telangana Pollution Control Board (TGPCB) & HMDA',
    confidenceLevel: 'High',
    verificationStatus: 'Officially Documented',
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
      'Persistent aquatic weed coverage across western arms and untreated nala inflows impacting adjacent Nehru Zoological Park wetland buffer.',
    source: 'TSPCB Surface Water Monitoring Bulletins',
    confidenceLevel: 'High',
    verificationStatus: 'Officially Documented',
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
      'Post-restoration satellite scenes and HMDA updates confirm clearance of dense hyacinth mats, bund stabilization, and floating wetland deployment.',
    source: 'HMDA / GHMC Urban Lake Restoration Records',
    confidenceLevel: 'High',
    verificationStatus: 'Verified',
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
      'Municipal inspections and historical optical imagery comparison indicate localized filling along eastern fringe requiring FTL pillar verification.',
    source: 'GHMC Kapra Circle & Citizen Conservation Documentation',
    confidenceLevel: 'Moderate',
    verificationStatus: 'Under Technical Review',
  },
];

let memoryState: StoreState | null = null;

function ensureStore(): StoreState {
  if (memoryState) return memoryState;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as StoreState;
      if (Array.isArray(parsed.observations) && Array.isArray(parsed.alerts)) {
        memoryState = parsed;
        return memoryState;
      }
    }
  } catch {
    // Fallback to initial seeded state if file unreadable
  }

  memoryState = {
    lastRefreshedAt: new Date().toISOString(),
    observations: INITIAL_OBSERVATIONS,
    alerts: INITIAL_ALERTS,
  };
  persistStore(memoryState);
  return memoryState;
}

function persistStore(state: StoreState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), 'utf-8');
  } catch {
    // Non-fatal in read-only environments; memoryState remains active
  }
}

export function getObservations(lakeId?: string): EncroachmentObservation[] {
  const state = ensureStore();
  if (!lakeId) return state.observations;
  return state.observations.filter((o) => o.lakeId === lakeId);
}

export function addObservation(input: {
  lakeId: string;
  locationDescription: string;
  lat: number;
  lng: number;
  observationDate: string;
  changeCategory: EncroachmentObservation['changeCategory'];
  classification: EncroachmentClassification;
  confidenceLevel: EncroachmentObservation['confidenceLevel'];
  supportingSource: string;
  evidenceSummary: string;
  satelliteReference?: string;
}): EncroachmentObservation {
  const lake = HYDERABAD_LAKES.find((l) => l.id === input.lakeId);
  if (!lake) {
    throw new Error('Unknown lake ID');
  }

  const state = ensureStore();
  // Enforce evidence discipline: never auto-verify without official documentation
  const verificationStatus: VerificationStatus =
    input.classification === 'Verified encroachment'
      ? 'Under Technical Review'
      : input.classification === 'Officially documented encroachment'
      ? 'Officially Documented'
      : 'Unverified Observation';

  const record: EncroachmentObservation = {
    id: `obs-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    lakeId: lake.id,
    lakeName: lake.name,
    locationDescription: input.locationDescription.trim(),
    coordinates: { lat: input.lat, lng: input.lng },
    observationDate: input.observationDate,
    changeCategory: input.changeCategory,
    classification: input.classification,
    confidenceLevel: input.confidenceLevel,
    supportingSource: input.supportingSource.trim(),
    evidenceSummary: input.evidenceSummary.trim(),
    satelliteReference: input.satelliteReference?.trim() || undefined,
    verificationStatus,
    createdAt: new Date().toISOString(),
  };

  state.observations = [record, ...state.observations];
  state.lastRefreshedAt = new Date().toISOString();
  persistStore(state);
  return record;
}

export function updateObservationVerification(
  id: string,
  verificationStatus: VerificationStatus,
  classification?: EncroachmentClassification
): EncroachmentObservation | null {
  const state = ensureStore();
  const idx = state.observations.findIndex((o) => o.id === id);
  if (idx === -1) return null;

  state.observations[idx] = {
    ...state.observations[idx],
    verificationStatus,
    ...(classification ? { classification } : {}),
  };
  state.lastRefreshedAt = new Date().toISOString();
  persistStore(state);
  return state.observations[idx];
}

export function getAlerts(): { alerts: EnvironmentalAlert[]; lastRefreshedAt: string } {
  const state = ensureStore();
  return {
    alerts: state.alerts,
    lastRefreshedAt: state.lastRefreshedAt,
  };
}

export function touchRefreshTimestamp(): string {
  const state = ensureStore();
  state.lastRefreshedAt = new Date().toISOString();
  persistStore(state);
  return state.lastRefreshedAt;
}

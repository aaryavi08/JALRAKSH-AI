export type NavSection =
  | 'overview'
  | 'directory'
  | 'satellite'
  | 'comparison'
  | 'encroachment'
  | 'alerts'
  | 'profile'
  | 'reports';

export type BoundarySourceType =
  | 'osm_verified'
  | 'official_ftl_geojson'
  | 'bbox_fallback';

export type EncroachmentClassification =
  | 'Detected land-use change'
  | 'Potential encroachment'
  | 'Officially documented encroachment'
  | 'Verified encroachment';

export type VerificationStatus =
  | 'Unverified Observation'
  | 'Under Technical Review'
  | 'Officially Documented'
  | 'Verified';

export type AlertCategory =
  | 'Water spread reduction'
  | 'Potential encroachment'
  | 'New construction'
  | 'Vegetation loss'
  | 'Significant shoreline changes'
  | 'Land-use changes'
  | 'Environmental conservation updates';

export interface OfficialReference {
  title: string;
  institution: string;
  year: string;
  type: 'Government Record' | 'Regulatory / Legal' | 'Research / Atlas' | 'Conservation Portal';
  url: string;
  notes: string;
}

export interface LakeRecord {
  id: string;
  name: string;
  alternateNames?: string[];
  location: string;
  mandalDistrict: string;
  basinZone: 'Musi Central' | 'Upper Musi / Osmansagar' | 'Hussain Sagar Sub-Basin' | 'East Hyderabad / Uppal' | 'North Hyderabad / Medchal' | 'West / IT Corridor';
  coordinates: {
    lat: number;
    lng: number;
  };
  /** [minLng, minLat, maxLng, maxLat] */
  bbox: [number, number, number, number];
  documentedSurfaceAreaHa: number | null;
  documentedAreaSource: string;
  ftlStatus: {
    notified: 'Yes' | 'Partial / Under Survey' | 'Status Pending Verification';
    ftlElevationMeters?: number | null;
    officialFtlShapefileLoaded: boolean;
    notes: string;
  };
  historicalBackground: string;
  originAndSignificance: string;
  geographicalDetails: string;
  environmentalStatus: {
    waterSpreadNotes: string;
    historicalTrends: string;
    vegetationCondition: string;
    surroundingDevelopment: string;
    knownPollutionIssues: string;
  };
  conservationInfo: {
    designation: string;
    initiatives: string[];
    concerns: string[];
    restorationActivities: string[];
  };
  officialReferences: OfficialReference[];
}

export interface LakeBoundaryPayload {
  lakeId: string;
  sourceType: BoundarySourceType;
  sourceLabel: string;
  fetchedAt: string;
  geojson: GeoJSON.FeatureCollection;
  osmId?: string;
  isOfficialFtl: boolean;
}

export interface SatelliteScene {
  id: string;
  provider: 'planetary-computer' | 'earth-search';
  collection: 'sentinel-2-l2a' | 'landsat-c2-l2';
  platform: string;
  datetime: string;
  dateFormatted: string;
  cloudCover: number | null;
  sunElevation: number | null;
  bbox: [number, number, number, number];
  previewUrl: string | null;
  tileUrlTemplate: string | null;
  stacItemUrl: string;
  resolutionMeters: number;
  availableBands: string[];
  attribution: string;
}

export interface WaybackRelease {
  releaseNum: number;
  date: string;
  title: string;
  tileUrl: string;
}

export interface EncroachmentObservation {
  id: string;
  lakeId: string;
  lakeName: string;
  locationDescription: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  observationDate: string;
  changeCategory:
    | 'New construction'
    | 'Built-up expansion'
    | 'Vegetation loss'
    | 'Water spread reduction'
    | 'FTL buffer change'
    | 'Land-use conversion';
  classification: EncroachmentClassification;
  confidenceLevel: 'High' | 'Moderate' | 'Low';
  supportingSource: string;
  evidenceSummary: string;
  satelliteReference?: string;
  verificationStatus: VerificationStatus;
  createdAt: string;
}

export interface EnvironmentalAlert {
  id: string;
  lakeId: string;
  lakeName: string;
  location: string;
  detectionDate: string;
  category: AlertCategory;
  title: string;
  evidence: string;
  satelliteImageRef?: string;
  source: string;
  confidenceLevel: 'High' | 'Moderate' | 'Preliminary';
  verificationStatus: VerificationStatus;
}

export interface ProviderStatusItem {
  id: string;
  name: string;
  role: string;
  configured: boolean;
  requiresCredentials: boolean;
  requiredEnvVars: string[];
  mode: 'Live Public API' | 'Configured' | 'Credentials Required';
  notes: string;
}

export interface SatelliteSearchResponse {
  lakeId: string;
  scenes: SatelliteScene[];
  queriedProviders: string[];
  warnings: string[];
  queriedAt: string;
}

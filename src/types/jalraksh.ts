export type NavSection =
  | 'overview'
  | 'directory'
  | 'satellite'
  | 'comparison'
  | 'encroachment'
  | 'alerts'
  | 'profile'
  | 'reports'
  | 'signin';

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

/**
 * 'cited'          – the record links to a public https:// source supplied by the admin.
 * 'needs_citation' – no verifiable source link is attached; shown with a visible warning.
 */
export type CitationStatus = 'cited' | 'needs_citation';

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
  /** Public https:// link to the official source (required for uploaded official FTL boundaries). */
  sourceUrl?: string | null;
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
  /** Public https:// link backing the supporting source; null when none was supplied. */
  sourceUrl: string | null;
  citationStatus: CitationStatus;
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
  sourceUrl: string | null;
  citationStatus: CitationStatus;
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
  mode: 'Live Public API' | 'Configured' | 'Not configured' | 'Not implemented';
  notes: string;
}

export interface SatelliteSearchResponse {
  lakeId: string;
  scenes: SatelliteScene[];
  queriedProviders: string[];
  warnings: string[];
  queriedAt: string;
}

export type TrendDirection =
  | 'increasing'
  | 'decreasing'
  | 'stable'
  | 'seasonal_fluctuation'
  | 'insufficient_data';
export type Severity = 'low' | 'moderate' | 'high' | 'unknown';
export type ConfidenceLevel = 'low' | 'moderate' | 'high';

export interface LakeHealthAnalysis {
  lakeId: string;
  lakeName: string;
  model: string;
  generatedAt: string;
  summary: string;
  waterSpreadTrend: {
    direction: TrendDirection;
    description: string;
    seasonalContext: string;
  };
  riskIndicators: Array<{ indicator: string; severity: Severity; evidence: string }>;
  recommendedChecks: string[];
  dataConfidence: { level: ConfidenceLevel; reason: string };
  /** Evidence limitations the person should read before relying on this brief. */
  dataLimitations: string[];
  /**
   * Number of database-backed evidence records supplied to the model:
   * water_spread_observations rows + encroachment observations + alerts for this lake.
   */
  groundedMetricsCount: number;
  /** Breakdown of the above, for display. */
  evidenceCounts: { waterSpreadRows: number; waterSpreadDates: number; observations: number; alerts: number };
  /** True when this response was served from the short-lived cache for identical evidence. */
  cached?: boolean;
}

import { CheckCircle2, Plus, ShieldAlert, Upload } from 'lucide-react';
import { useState } from 'react';
import { SectionHeader, StatusText } from '../components/Common/ProvenanceNote';
import { SatelliteMap } from '../components/Map/SatelliteMap';
import { api } from '../services/api';
import type {
  EncroachmentClassification,
  EncroachmentObservation,
  LakeBoundaryPayload,
  LakeRecord,
  VerificationStatus,
} from '../types/jalraksh';

interface EncroachmentViewProps {
  lake: LakeRecord;
  lakes: LakeRecord[];
  boundary: LakeBoundaryPayload | null;
  observations: EncroachmentObservation[];
  onObservationsChange: (next: EncroachmentObservation[]) => void;
  onBoundaryUpdated: (next: LakeBoundaryPayload) => void;
  onSelectLake: (lakeId: string) => void;
}

const CLASSIFICATIONS: EncroachmentClassification[] = [
  'Detected land-use change',
  'Potential encroachment',
  'Officially documented encroachment',
  'Verified encroachment',
];

const CHANGE_CATEGORIES: EncroachmentObservation['changeCategory'][] = [
  'New construction',
  'Built-up expansion',
  'Vegetation loss',
  'Water spread reduction',
  'FTL buffer change',
  'Land-use conversion',
];

export function EncroachmentView({
  lake,
  lakes,
  boundary,
  observations,
  onObservationsChange,
  onBoundaryUpdated,
  onSelectLake,
}: EncroachmentViewProps) {
  const [filterLake, setFilterLake] = useState<string>('all');
  const [filterClass, setFilterClass] = useState<string>('all');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showFtlImport, setShowFtlImport] = useState(false);

  // Create observation form state
  const [formLakeId, setFormLakeId] = useState(lake.id);
  const [locationDescription, setLocationDescription] = useState('');
  const [lat, setLat] = useState(String(lake.coordinates.lat));
  const [lng, setLng] = useState(String(lake.coordinates.lng));
  const [observationDate, setObservationDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [changeCategory, setChangeCategory] =
    useState<EncroachmentObservation['changeCategory']>('New construction');
  const [classification, setClassification] = useState<EncroachmentClassification>(
    'Detected land-use change'
  );
  const [confidenceLevel, setConfidenceLevel] = useState<'High' | 'Moderate' | 'Low'>(
    'Moderate'
  );
  const [supportingSource, setSupportingSource] = useState('');
  const [evidenceSummary, setEvidenceSummary] = useState('');
  const [satelliteReference, setSatelliteReference] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // FTL GeoJSON import state
  const [ftlSourceLabel, setFtlSourceLabel] = useState('HMDA Official FTL GeoJSON');
  const [ftlGeojsonText, setFtlGeojsonText] = useState('');
  const [ftlError, setFtlError] = useState<string | null>(null);
  const [ftlSuccess, setFtlSuccess] = useState<string | null>(null);

  const visibleObservations = observations.filter((o) => {
    const matchLake = filterLake === 'all' || o.lakeId === filterLake;
    const matchClass = filterClass === 'all' || o.classification === filterClass;
    return matchLake && matchClass;
  });

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const { observation } = await api.createEncroachment({
        lakeId: formLakeId,
        locationDescription,
        lat: Number(lat),
        lng: Number(lng),
        observationDate,
        changeCategory,
        classification,
        confidenceLevel,
        supportingSource,
        evidenceSummary,
        satelliteReference,
      });
      onObservationsChange([observation, ...observations]);
      setShowCreateForm(false);
      setLocationDescription('');
      setSupportingSource('');
      setEvidenceSummary('');
      setSatelliteReference('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to log observation');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateVerification = async (
    id: string,
    verificationStatus: VerificationStatus,
    nextClass?: EncroachmentClassification
  ) => {
    try {
      const { observation } = await api.updateEncroachmentVerification(
        id,
        verificationStatus,
        nextClass
      );
      onObservationsChange(
        observations.map((o) => (o.id === observation.id ? observation : o))
      );
    } catch {
      // Handled gracefully
    }
  };

  const handleFtlImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setFtlError(null);
    setFtlSuccess(null);
    try {
      const parsed = JSON.parse(ftlGeojsonText) as GeoJSON.FeatureCollection;
      const saved = await api.uploadFtlBoundary(lake.id, parsed, ftlSourceLabel);
      onBoundaryUpdated(saved);
      setFtlSuccess(`Loaded official FTL boundary overlay for ${lake.name}.`);
      setFtlGeojsonText('');
    } catch (err) {
      setFtlError(
        err instanceof Error
          ? err.message
          : 'Invalid GeoJSON FeatureCollection payload'
      );
    }
  };

  const handleFtlFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFtlGeojsonText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Encroachment & Land-Use Change Detection"
        subtitle="Evidence-based tracking around lake perimeters and FTL buffers. Land-use changes are never labeled illegal encroachment without supporting legal or official HMDA/Revenue evidence."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowFtlImport((v) => !v);
                setShowCreateForm(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0E1520] px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/40"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import FTL GeoJSON</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFormLakeId(lake.id);
                setLat(String(lake.coordinates.lat));
                setLng(String(lake.coordinates.lng));
                setShowCreateForm((v) => !v);
                setShowFtlImport(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500/15 border border-cyan-500/40 px-3.5 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Log Evidence Record</span>
            </button>
          </div>
        }
      />

      {/* FTL GeoJSON Importer */}
      {showFtlImport && (
        <form
          onSubmit={handleFtlImport}
          className="rounded-lg border border-cyan-500/30 bg-[#0E1520] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-100">
              Import Official FTL GeoJSON Boundary for {lake.name}
            </h3>
            <input
              type="file"
              accept=".geojson,.json"
              onChange={handleFtlFileUpload}
              className="text-xs text-slate-300 file:mr-3 file:rounded file:border-0 file:bg-slate-800 file:px-3 file:py-1 file:text-xs file:text-slate-200"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Official Source Citation
              </label>
              <input
                type="text"
                value={ftlSourceLabel}
                onChange={(e) => setFtlSourceLabel(e.target.value)}
                required
                className="w-full h-9 rounded border border-slate-700 bg-[#090E17] px-3 text-xs text-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Target Lake
              </label>
              <select
                value={lake.id}
                onChange={(e) => onSelectLake(e.target.value)}
                className="w-full h-9 rounded border border-slate-700 bg-[#090E17] px-3 text-xs text-slate-200"
              >
                {lakes.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              GeoJSON FeatureCollection Payload
            </label>
            <textarea
              rows={4}
              value={ftlGeojsonText}
              onChange={(e) => setFtlGeojsonText(e.target.value)}
              placeholder='{"type":"FeatureCollection","features":[...]}'
              required
              className="w-full rounded border border-slate-700 bg-[#090E17] p-3 font-mono text-xs text-slate-200"
            />
          </div>

          {ftlError && <div className="text-xs text-rose-400">{ftlError}</div>}
          {ftlSuccess && <div className="text-xs text-emerald-400">{ftlSuccess}</div>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowFtlImport(false)}
              className="px-3 py-1.5 text-xs text-slate-400 hover:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-cyan-500/20 border border-cyan-500/40 px-4 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/30"
            >
              Save FTL Overlay
            </button>
          </div>
        </form>
      )}

      {/* New Observation Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="rounded-lg border border-slate-700 bg-[#0E1520] p-5 space-y-4"
        >
          <h3 className="font-display text-sm font-semibold text-slate-100">
            Log Field or Satellite Change Observation
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Lake</label>
              <select
                value={formLakeId}
                onChange={(e) => setFormLakeId(e.target.value)}
                className="w-full h-9 rounded border border-slate-700 bg-[#090E17] px-3 text-xs text-slate-200"
              >
                {lakes.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Observation Date</label>
              <input
                type="date"
                value={observationDate}
                onChange={(e) => setObservationDate(e.target.value)}
                required
                className="w-full h-9 rounded border border-slate-700 bg-[#090E17] px-3 font-mono text-xs text-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Change Category</label>
              <select
                value={changeCategory}
                onChange={(e) =>
                  setChangeCategory(
                    e.target.value as EncroachmentObservation['changeCategory']
                  )
                }
                className="w-full h-9 rounded border border-slate-700 bg-[#090E17] px-3 text-xs text-slate-200"
              >
                {CHANGE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Classification</label>
              <select
                value={classification}
                onChange={(e) =>
                  setClassification(e.target.value as EncroachmentClassification)
                }
                className="w-full h-9 rounded border border-slate-700 bg-[#090E17] px-3 text-xs text-slate-200"
              >
                {CLASSIFICATIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Latitude</label>
              <input
                type="number"
                step="0.0001"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                required
                className="w-full h-9 rounded border border-slate-700 bg-[#090E17] px-3 font-mono text-xs text-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Longitude</label>
              <input
                type="number"
                step="0.0001"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                required
                className="w-full h-9 rounded border border-slate-700 bg-[#090E17] px-3 font-mono text-xs text-slate-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Location Description (Perimeter Sector / Nala)
              </label>
              <input
                type="text"
                value={locationDescription}
                onChange={(e) => setLocationDescription(e.target.value)}
                required
                placeholder="e.g., North-eastern weir margin near survey no. 42"
                className="w-full h-9 rounded border border-slate-700 bg-[#090E17] px-3 text-xs text-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Supporting Source / Authority
              </label>
              <input
                type="text"
                value={supportingSource}
                onChange={(e) => setSupportingSource(e.target.value)}
                required
                placeholder="e.g., Sentinel-2 2025-02-10 comparison / HMDA notice"
                className="w-full h-9 rounded border border-slate-700 bg-[#090E17] px-3 text-xs text-slate-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs text-slate-400 mb-1">Evidence Summary</label>
              <textarea
                rows={2}
                value={evidenceSummary}
                onChange={(e) => setEvidenceSummary(e.target.value)}
                required
                placeholder="Describe observable land-cover transition or official FTL demarcation evidence..."
                className="w-full rounded border border-slate-700 bg-[#090E17] p-2.5 text-xs text-slate-200"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-xs text-slate-400">Confidence Level</label>
              <select
                value={confidenceLevel}
                onChange={(e) =>
                  setConfidenceLevel(e.target.value as 'High' | 'Moderate' | 'Low')
                }
                className="w-full h-9 rounded border border-slate-700 bg-[#090E17] px-3 text-xs text-slate-200"
              >
                <option value="High">High</option>
                <option value="Moderate">Moderate</option>
                <option value="Low">Low</option>
              </select>
              <input
                type="text"
                value={satelliteReference}
                onChange={(e) => setSatelliteReference(e.target.value)}
                placeholder="Optional scene ID / date ref"
                className="w-full h-9 rounded border border-slate-700 bg-[#090E17] px-3 text-xs text-slate-200"
              />
            </div>
          </div>

          {formError && <div className="text-xs text-rose-400">{formError}</div>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-3 py-1.5 text-xs text-slate-400 hover:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-cyan-500/20 border border-cyan-500/40 px-4 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/30 disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Submit Observation'}
            </button>
          </div>
        </form>
      )}

      {/* Map + Classification Filters */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-5 space-y-3">
          <div className="text-xs font-medium text-slate-300">
            Geospatial Perimeter & Observation Overlay ({lake.name})
          </div>
          <SatelliteMap
            lake={lake}
            boundary={boundary}
            observations={observations.filter((o) => o.lakeId === lake.id)}
            heightClass="h-[420px]"
          />
          <div className="rounded-lg border border-slate-800 bg-[#0E1520] p-4 space-y-2 text-xs">
            <div className="font-medium text-slate-200">
              Classification Taxonomy Standard
            </div>
            <ul className="space-y-1.5 text-slate-400">
              <li>
                <span className="text-cyan-300 font-medium">Detected land-use change:</span>{' '}
                Satellite-observed transition (built-up, vegetation, water) without legal FTL claim.
              </li>
              <li>
                <span className="text-amber-300 font-medium">Potential encroachment:</span>{' '}
                Change intersecting buffer/OSM margin requiring revenue/FTL survey.
              </li>
              <li>
                <span className="text-rose-300 font-medium">Officially documented encroachment:</span>{' '}
                Supported by HMDA / GHMC / HYDRAA / Court notice.
              </li>
              <li>
                <span className="text-emerald-300 font-medium">Verified encroachment:</span>{' '}
                Confirmed against official cadastral FTL shapefile & field inspection.
              </li>
            </ul>
          </div>
        </div>

        <div className="xl:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={filterLake}
              onChange={(e) => setFilterLake(e.target.value)}
              aria-label="Filter observations by lake"
              className="h-9 rounded-md border border-slate-800 bg-[#0E1520] px-3 text-xs text-slate-200"
            >
              <option value="all">All Lakes ({observations.length})</option>
              {lakes.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>

            <select
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
              aria-label="Filter observations by classification"
              className="h-9 rounded-md border border-slate-800 bg-[#0E1520] px-3 text-xs text-slate-200"
            >
              <option value="all">All Classifications</option>
              {CLASSIFICATIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            {visibleObservations.map((obs) => (
              <div
                key={obs.id}
                className="rounded-lg border border-slate-800 bg-[#0E1520] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <button
                        type="button"
                        onClick={() => onSelectLake(obs.lakeId)}
                        className="font-medium text-cyan-300 hover:underline"
                      >
                        {obs.lakeName}
                      </button>
                      <span aria-hidden="true">·</span>
                      <span>{obs.changeCategory}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{obs.observationDate}</span>
                    </div>
                    <h4 className="font-display text-sm font-semibold text-slate-100 mt-1">
                      {obs.locationDescription}
                    </h4>
                  </div>

                  <StatusText
                    tone={
                      obs.classification === 'Verified encroachment' ||
                      obs.classification === 'Officially documented encroachment'
                        ? 'critical'
                        : obs.classification === 'Potential encroachment'
                        ? 'caution'
                        : 'satellite'
                    }
                    label={obs.classification}
                  />
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{obs.evidenceSummary}</p>

                <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <div className="space-y-0.5">
                    <div>
                      Source: <span className="text-slate-300">{obs.supportingSource}</span> ·
                      Confidence: <span className="text-slate-200">{obs.confidenceLevel}</span>
                    </div>
                    <div className="font-mono tabular-nums text-slate-500">
                      {obs.coordinates.lat.toFixed(4)}° N, {obs.coordinates.lng.toFixed(4)}° E
                      {obs.satelliteReference ? ` · Ref: ${obs.satelliteReference}` : ''}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-slate-300 font-medium">{obs.verificationStatus}</span>
                    {obs.verificationStatus !== 'Verified' && (
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateVerification(
                            obs.id,
                            'Officially Documented',
                            'Officially documented encroachment'
                          )
                        }
                        className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-[11px] text-slate-200 hover:border-cyan-500/40"
                      >
                        <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                        <span>Mark Officially Documented</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {visibleObservations.length === 0 && (
              <div className="rounded-lg border border-slate-800 bg-[#0E1520] p-8 text-center text-xs text-slate-400">
                <ShieldAlert className="h-5 w-5 text-slate-500 mx-auto mb-2" />
                No encroachment or land-use observations match this filter.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

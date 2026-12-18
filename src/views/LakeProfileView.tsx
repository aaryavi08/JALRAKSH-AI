import { BulletText } from '../components/Common/BulletText';
import { ArrowRight, ExternalLink, MapPin, Satellite } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AiLakeAnalystCard } from '../components/Common/AiLakeAnalystCard';
import { SectionHeader, StatusText } from '../components/Common/ProvenanceNote';
import { SatelliteMap } from '../components/Map/SatelliteMap';
import { api } from '../services/api';
import type {
  EncroachmentObservation,
  LakeBoundaryPayload,
  LakeRecord,
  NavSection,
  SatelliteScene,
} from '../types/jalraksh';

interface LakeProfileViewProps {
  lake: LakeRecord;
  boundary: LakeBoundaryPayload | null;
  observations: EncroachmentObservation[];
  onNavigate: (section: NavSection) => void;
}

export function LakeProfileView({
  lake,
  boundary,
  observations,
  onNavigate,
}: LakeProfileViewProps) {
  const [recentScenes, setRecentScenes] = useState<SatelliteScene[]>([]);
  const [selectedScene, setSelectedScene] = useState<SatelliteScene | null>(null);
  const [loadingScenes, setLoadingScenes] = useState(false);

  const lakeObservations = observations.filter((o) => o.lakeId === lake.id);

  useEffect(() => {
    setLoadingScenes(true);
    api
      .searchSatelliteScenes({
        lakeId: lake.id,
        startDate: '2015-01-01',
        endDate: new Date().toISOString().slice(0, 10),
        maxCloud: 30,
        collections: ['sentinel-2-l2a', 'landsat-c2-l2'],
        limit: 8,
      })
      .then((res) => {
        setRecentScenes(res.scenes);
        setSelectedScene(res.scenes[0] || null);
      })
      .catch(() => setRecentScenes([]))
      .finally(() => setLoadingScenes(false));
  }, [lake.id]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title={lake.name}
        subtitle={`${lake.location} · ${lake.mandalDistrict} · ${lake.basinZone}`}
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('comparison')}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0E1520] px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/40"
            >
              <span>Before / After Compare</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500/15 border border-cyan-500/40 px-3.5 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25"
            >
              <span>Export Lake Report</span>
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Main Profile Column (8 cols) */}
        <div className="xl:col-span-8 space-y-6">
          <AiLakeAnalystCard key={lake.id} lakeId={lake.id} lakeName={lake.name} />

          {/* 1. Lake Overview */}
          <section className="rounded-lg border border-slate-800 bg-[#0E1520] p-5 space-y-4">
            <h3 className="font-display text-base font-semibold text-slate-100 pb-2 border-b border-slate-800/80">
              1. Lake Overview
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <div className="text-slate-400">Coordinates (WGS84)</div>
                <div className="font-mono tabular-nums text-slate-100 mt-1 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                  <span>
                    {lake.coordinates.lat.toFixed(4)}° N, {lake.coordinates.lng.toFixed(4)}° E
                  </span>
                </div>
              </div>
              <div>
                <div className="text-slate-400">Documented Surface Area</div>
                <div className="font-mono tabular-nums text-slate-100 mt-1">
                  {lake.documentedSurfaceAreaHa
                    ? `${lake.documentedSurfaceAreaHa} ha`
                    : 'Not published'}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {lake.documentedAreaSource}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Alternate Names</div>
                <div className="text-slate-200 mt-1">
                  {lake.alternateNames?.join(', ') || 'None recorded'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-xs leading-relaxed">
              <div className="space-y-1">
                <div className="text-slate-400 font-medium">Historical Background</div>
                <BulletText text={lake.historicalBackground} className="space-y-1 list-disc pl-4 text-slate-300" />
              </div>
              <div className="space-y-1">
                <div className="text-slate-400 font-medium">Origin & Significance</div>
                <BulletText text={lake.originAndSignificance} className="space-y-1 list-disc pl-4 text-slate-300" />
              </div>
            </div>

            <div className="text-xs leading-relaxed pt-1">
              <div className="text-slate-400 font-medium">Geographical Details</div>
              <BulletText text={lake.geographicalDetails} className="space-y-1 list-disc pl-4 text-slate-300 mt-1" />
            </div>
          </section>

          {/* 2. Environmental Status */}
          <section className="rounded-lg border border-slate-800 bg-[#0E1520] p-5 space-y-4">
            <h3 className="font-display text-base font-semibold text-slate-100 pb-2 border-b border-slate-800/80">
              2. Environmental Status
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
              <div>
                <div className="text-slate-400 font-medium">Water-Spread Observations</div>
                <BulletText text={lake.environmentalStatus.waterSpreadNotes} className="space-y-1 list-disc pl-4 text-slate-300 mt-1" />
              </div>
              <div>
                <div className="text-slate-400 font-medium">Historical Trends</div>
                <BulletText text={lake.environmentalStatus.historicalTrends} className="space-y-1 list-disc pl-4 text-slate-300 mt-1" />
              </div>
              <div>
                <div className="text-slate-400 font-medium">Vegetation Condition</div>
                <BulletText text={lake.environmentalStatus.vegetationCondition} className="space-y-1 list-disc pl-4 text-slate-300 mt-1" />
              </div>
              <div>
                <div className="text-slate-400 font-medium">Surrounding Development</div>
                <p className="text-slate-300 mt-1">
                  {lake.environmentalStatus.surroundingDevelopment}
                </p>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-800/70 text-xs leading-relaxed">
              <div className="text-amber-300 font-medium">Known Pollution & Ecological Stressors</div>
              <p className="text-slate-300 mt-1">
                {lake.environmentalStatus.knownPollutionIssues}
              </p>
            </div>
          </section>

          {/* 4. Encroachment & FTL Monitoring */}
          <section className="rounded-lg border border-slate-800 bg-[#0E1520] p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
              <h3 className="font-display text-base font-semibold text-slate-100">
                3. Encroachment & FTL Boundary Monitoring
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('encroachment')}
                className="text-xs text-cyan-300 hover:text-cyan-200"
              >
                Manage observations
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <div className="text-slate-400">FTL Notification Status</div>
                <div className="mt-1">
                  <StatusText
                    tone={lake.ftlStatus.notified === 'Yes' ? 'verified' : 'caution'}
                    label={lake.ftlStatus.notified}
                  />
                </div>
              </div>
              <div>
                <div className="text-slate-400">FTL Benchmark Elevation</div>
                <div className="font-mono tabular-nums text-slate-200 mt-1">
                  {lake.ftlStatus.ftlElevationMeters
                    ? `+${lake.ftlStatus.ftlElevationMeters} m MSL`
                    : 'Not published in open registry'}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Active GIS Boundary</div>
                <div className="text-slate-200 mt-1">
                  {boundary?.isOfficialFtl
                    ? 'Official FTL GeoJSON'
                    : boundary?.sourceType === 'osm_verified'
                    ? 'OSM Waterbody Polygon'
                    : 'Bounding Box Fallback'}
                </div>
              </div>
            </div>

            <BulletText text={lake.ftlStatus.notes} className="space-y-1 list-disc pl-4 text-xs text-slate-400" />

            {lakeObservations.length > 0 ? (
              <div className="divide-y divide-slate-800/70 pt-2 border-t border-slate-800/80">
                {lakeObservations.map((obs) => (
                  <div key={obs.id} className="py-3 space-y-1 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-slate-200">
                        {obs.changeCategory} · {obs.locationDescription}
                      </span>
                      <StatusText
                        tone={
                          obs.classification === 'Verified encroachment' ||
                          obs.classification === 'Officially documented encroachment'
                            ? 'critical'
                            : 'caution'
                        }
                        label={obs.classification}
                      />
                    </div>
                    <BulletText text={obs.evidenceSummary} className="space-y-1 list-disc pl-4 text-slate-400" />
                    <div className="text-[11px] text-slate-500">
                      Observed {obs.observationDate} · Source: {obs.supportingSource} · Status:{' '}
                      {obs.verificationStatus}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-400 pt-2 border-t border-slate-800/80">
                No encroachment observations currently logged for {lake.name}. Use Encroachment
                Detection to log evidence or upload an official FTL shapefile.
              </div>
            )}
          </section>

          {/* 5. Conservation History */}
          <section className="rounded-lg border border-slate-800 bg-[#0E1520] p-5 space-y-4">
            <h3 className="font-display text-base font-semibold text-slate-100 pb-2 border-b border-slate-800/80">
              4. Conservation History & Initiatives
            </h3>
            <div className="text-xs">
              <span className="text-slate-400">Designation: </span>
              <span className="text-cyan-300 font-medium">
                {lake.conservationInfo.designation}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="space-y-1.5">
                <div className="font-medium text-slate-200">Conservation Initiatives</div>
                <ul className="space-y-1.5 text-slate-400 list-disc pl-4">
                  {lake.conservationInfo.initiatives.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-1.5">
                <div className="font-medium text-slate-200">Environmental Concerns</div>
                <ul className="space-y-1.5 text-slate-400 list-disc pl-4">
                  {lake.conservationInfo.concerns.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-1.5">
                <div className="font-medium text-slate-200">Restoration Activities</div>
                <ul className="space-y-1.5 text-slate-400 list-disc pl-4">
                  {lake.conservationInfo.restorationActivities.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* 6. Official References */}
          <section className="rounded-lg border border-slate-800 bg-[#0E1520] p-5 space-y-3">
            <h3 className="font-display text-base font-semibold text-slate-100 pb-2 border-b border-slate-800/80">
              5. Official References & Institutional Portals
            </h3>
            <div className="divide-y divide-slate-800/70">
              {lake.officialReferences.map((ref, idx) => (
                <div
                  key={idx}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-medium text-slate-100">{ref.title}</div>
                    <div className="text-slate-400 mt-0.5">
                      {ref.institution} · {ref.type} · {ref.year}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{ref.notes}</div>
                  </div>
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-cyan-300 hover:text-cyan-200 font-medium whitespace-nowrap shrink-0"
                  >
                    <span>Open Source</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Dedicated Satellite Monitoring Sidebar (4 cols) */}
        <aside className="xl:col-span-4 space-y-4">
          <div className="rounded-lg border border-slate-800 bg-[#0E1520] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Satellite className="h-4 w-4 text-cyan-400" />
                <span>Satellite Monitoring Sidebar</span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('satellite')}
                className="text-xs text-cyan-300 hover:text-cyan-200"
              >
                Full Explorer
              </button>
            </div>

            <SatelliteMap
              lake={lake}
              boundary={boundary}
              observations={lakeObservations}
              activeScene={selectedScene}
              baseLayerMode={selectedScene?.tileUrlTemplate ? 'stac-scene' : 'esri-current'}
              heightClass="h-[280px]"
            />

            <div className="space-y-2 pt-2 border-t border-slate-800/80">
              <div className="text-xs font-medium text-slate-300">
                Recent Cloud-Filtered Scenes ({recentScenes.length})
              </div>
              {loadingScenes ? (
                <div className="text-xs text-slate-400 py-3">Querying STAC archives...</div>
              ) : recentScenes.length === 0 ? (
                <div className="text-xs text-slate-400 py-3">
                  No scenes returned in default 30% cloud filter. Open Satellite Monitoring to
                  widen search parameters.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {recentScenes.map((scene) => (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => setSelectedScene(scene)}
                      className={`w-full text-left rounded border px-3 py-2 text-xs transition-colors ${
                        selectedScene?.id === scene.id
                          ? 'border-cyan-500/45 bg-cyan-500/10 text-slate-100'
                          : 'border-slate-800 bg-[#090E17] text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono tabular-nums font-medium">
                          {scene.dateFormatted}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          Cloud {scene.cloudCover ?? '?'}%
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {scene.platform} · {scene.resolutionMeters}m
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('comparison')}
              className="w-full rounded-md bg-cyan-500/15 border border-cyan-500/35 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25 transition-colors"
            >
              Launch Two-Date Historical Comparison
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

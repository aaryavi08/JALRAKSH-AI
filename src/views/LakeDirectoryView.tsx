import { BulletText } from '../components/Common/BulletText';
import { ArrowRight, MapPin, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SectionHeader, StatusText } from '../components/Common/ProvenanceNote';
import type { LakeRecord, NavSection } from '../types/jalraksh';

interface LakeDirectoryViewProps {
  lakes: LakeRecord[];
  selectedLakeId: string;
  onSelectLake: (lakeId: string) => void;
  onNavigate: (section: NavSection) => void;
}

export function LakeDirectoryView({
  lakes,
  selectedLakeId,
  onSelectLake,
  onNavigate,
}: LakeDirectoryViewProps) {
  const [query, setQuery] = useState('');
  const [basinFilter, setBasinFilter] = useState<string>('all');
  const [viewLayout, setViewLayout] = useState<'grid' | 'table'>('grid');

  const basins = useMemo(
    () => Array.from(new Set(lakes.map((l) => l.basinZone))),
    [lakes]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lakes.filter((lake) => {
      const matchesBasin = basinFilter === 'all' || lake.basinZone === basinFilter;
      if (!matchesBasin) return false;
      if (!q) return true;
      return (
        lake.name.toLowerCase().includes(q) ||
        lake.location.toLowerCase().includes(q) ||
        lake.mandalDistrict.toLowerCase().includes(q) ||
        (lake.alternateNames || []).some((n) => n.toLowerCase().includes(q))
      );
    });
  }, [lakes, query, basinFilter]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Hyderabad Lake Directory"
        subtitle="Verified geospatial coordinates, historical context, FTL demarcation status, and conservation records across Hyderabad and surrounding urban mandals."
        action={
          <div className="flex items-center gap-1 p-1 rounded-md border border-slate-800 bg-[#0E1520]">
            <button
              type="button"
              onClick={() => setViewLayout('grid')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                viewLayout === 'grid'
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewLayout('table')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                viewLayout === 'table'
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Registry Table
            </button>
          </div>
        }
      />

      {/* Search & Basin Filter */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by lake name, alternate name, mandal, or locality..."
            className="w-full h-10 pl-9 pr-4 rounded-md border border-slate-800 bg-[#0E1520] text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <select
          value={basinFilter}
          onChange={(e) => setBasinFilter(e.target.value)}
          aria-label="Filter by basin zone"
          className="h-10 rounded-md border border-slate-800 bg-[#0E1520] px-3 text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
        >
          <option value="all">All Basins ({lakes.length})</option>
          {basins.map((basin) => (
            <option key={basin} value={basin}>
              {basin}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-slate-800 bg-[#0E1520] p-10 text-center space-y-2">
          <div className="text-sm font-medium text-slate-200">No lakes match your filter</div>
          <p className="text-xs text-slate-400">
            Clear the search query or switch basin filter to view all 16 Hyderabad waterbodies.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setBasinFilter('all');
            }}
            className="mt-2 inline-flex items-center px-3 py-1.5 rounded-md border border-slate-700 text-xs text-cyan-300 hover:bg-slate-800"
          >
            Reset Filters
          </button>
        </div>
      ) : viewLayout === 'table' ? (
        <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#0E1520]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-[#090E17] text-slate-400">
              <tr>
                <th className="py-3 px-4 font-medium">Lake</th>
                <th className="py-3 px-4 font-medium">Basin / Zone</th>
                <th className="py-3 px-4 font-medium">Coordinates</th>
                <th className="py-3 px-4 font-medium text-right">Doc. Area (ha)</th>
                <th className="py-3 px-4 font-medium">FTL Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filtered.map((lake) => {
                const isSelected = lake.id === selectedLakeId;
                return (
                  <tr
                    key={lake.id}
                    className={`hover:bg-slate-800/40 transition-colors ${
                      isSelected ? 'bg-cyan-500/8' : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-100">{lake.name}</div>
                      <div className="text-slate-400">{lake.location}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-300">{lake.basinZone}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-300">
                      {lake.coordinates.lat.toFixed(4)}° N, {lake.coordinates.lng.toFixed(4)}° E
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                      {lake.documentedSurfaceAreaHa ?? '—'}
                    </td>
                    <td className="py-3 px-4">
                      <StatusText
                        tone={lake.ftlStatus.notified === 'Yes' ? 'verified' : 'caution'}
                        label={`FTL: ${lake.ftlStatus.notified}`}
                      />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectLake(lake.id);
                          onNavigate('satellite');
                        }}
                        className="text-slate-300 hover:text-cyan-300"
                      >
                        Monitor
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectLake(lake.id);
                          onNavigate('profile');
                        }}
                        className="text-cyan-300 hover:text-cyan-200 font-medium"
                      >
                        Profile
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((lake) => {
            const isSelected = lake.id === selectedLakeId;
            return (
              <div
                key={lake.id}
                className={`rounded-lg border p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isSelected
                    ? 'border-cyan-500/50 bg-[#111A28]'
                    : 'border-slate-800 bg-[#0E1520] hover:border-slate-700'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span>{lake.basinZone}</span>
                    <span className="font-mono tabular-nums">
                      {lake.documentedSurfaceAreaHa
                        ? `${lake.documentedSurfaceAreaHa} ha`
                        : 'Area pending'}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-100">
                      {lake.name}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                      <span className="truncate">{lake.location}</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                    {lake.historicalBackground}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-800/80">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono tabular-nums text-slate-300">
                      {lake.coordinates.lat.toFixed(4)}° N, {lake.coordinates.lng.toFixed(4)}° E
                    </span>
                    <StatusText
                      tone={lake.ftlStatus.notified === 'Yes' ? 'verified' : 'caution'}
                      label={`FTL: ${lake.ftlStatus.notified}`}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectLake(lake.id);
                        onNavigate('satellite');
                      }}
                      className="rounded-md border border-slate-700 bg-[#131C2B] py-1.5 px-3 text-xs font-medium text-slate-200 hover:border-cyan-500/40 hover:text-cyan-200 transition-colors"
                    >
                      Satellite View
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectLake(lake.id);
                        onNavigate('profile');
                      }}
                      className="inline-flex items-center justify-center gap-1 rounded-md bg-cyan-500/15 border border-cyan-500/35 py-1.5 px-3 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25 transition-colors"
                    >
                      <span>Lake Profile</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

import {
  AlertTriangle,
  BookOpen,
  Compass,
  FileBarChart2,
  GitCompare,
  Layers,
  MapPin,
  Satellite,
  ShieldAlert,
  X,
} from 'lucide-react';
import type { NavSection } from '../../types/jalraksh';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  alertCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof Compass;
}> = [
  { id: 'overview', label: 'Overview', icon: Compass },
  { id: 'directory', label: 'Lake Directory', icon: MapPin },
  { id: 'satellite', label: 'Satellite Monitoring', icon: Satellite },
  { id: 'comparison', label: 'Historical Comparison', icon: GitCompare },
  { id: 'encroachment', label: 'Encroachment Detection', icon: ShieldAlert },
  { id: 'alerts', label: 'Environmental Alerts', icon: AlertTriangle },
  { id: 'profile', label: 'Lake Profiles', icon: BookOpen },
  { id: 'reports', label: 'Reports & Analytics', icon: FileBarChart2 },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  alertCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navContent = (
    <div className="flex h-full flex-col bg-[#090E17] border-r border-slate-800/90">
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
            <Layers className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm font-semibold tracking-tight text-slate-100 whitespace-nowrap truncate">
              JALRAKSH AI
            </div>
            <div className="text-[11px] text-slate-400 whitespace-nowrap truncate">
              Hyderabad Lake Observatory
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 text-slate-400 hover:text-slate-100 rounded-md"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-cyan-500/12 text-cyan-200 border border-cyan-500/30'
                  : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-cyan-400' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'alerts' && alertCount > 0 && (
                <span className="font-mono text-xs tabular-nums text-amber-300 shrink-0">
                  {alertCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800/80 space-y-1.5 text-xs text-slate-400">
        <div className="text-slate-300 font-medium">Coverage Scope</div>
        <div className="font-mono tabular-nums text-[11px] text-slate-400">
          16 Lakes · Hyderabad Basin
        </div>
        <div className="text-[11px] text-slate-500">
          Landsat C2 · Sentinel-2 · OSM GIS
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 no-print">{navContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{navContent}</div>
        </div>
      )}
    </>
  );
}

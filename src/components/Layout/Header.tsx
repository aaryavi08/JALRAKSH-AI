import { Menu, FileDown } from 'lucide-react';
import { AccountControl } from '../Auth/AccountControl';
import type { LakeRecord, NavSection } from '../../types/jalraksh';

interface HeaderProps {
  activeSection: NavSection;
  selectedLake: LakeRecord;
  lakes: LakeRecord[];
  onSelectLake: (lakeId: string) => void;
  onOpenMobileMenu: () => void;
  onGoToReports: () => void;
  onOpenSignIn: () => void;
}

const SECTION_TITLES: Record<NavSection, string> = {
overview: 'Overview',
    directory: 'Hyderabad Lake Directory',
    satellite: 'Satellite Monitoring',
    comparison: 'Historical Satellite Comparison',
    encroachment: 'Encroachment & Land-Use Detection',
    alerts: 'Environmental Alerts',
    profile: 'Lake Profile',
    reports: 'Reports & Multi-Lake Analytics',
    signin: 'Sign In',
};

const UI_LABELS: { basin: string; report: string } = {
basin: 'Hyderabad Basin', report: 'Generate Report'
};

export function Header({
  activeSection,
  selectedLake,
  lakes,
  onSelectLake,
  onOpenMobileMenu,
  onGoToReports,
  onOpenSignIn,
}: HeaderProps) {
  const t = UI_LABELS;
  return (
    <header className="h-16 shrink-0 border-b border-slate-800/80 bg-[#090E17]/95 px-4 lg:px-6 flex items-center justify-between gap-4 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-md border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800/60"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 min-w-0 text-sm">
          <span className="text-slate-400 hidden sm:inline whitespace-nowrap">{t.basin}</span>
          <span className="text-slate-600 hidden sm:inline" aria-hidden="true">/</span>
          <h1 className="font-display font-semibold text-slate-100 truncate">
            {SECTION_TITLES[activeSection]}
          </h1>
          <span className="text-slate-600 hidden md:inline" aria-hidden="true">·</span>
          <span className="hidden md:inline font-mono text-xs text-cyan-300/90 truncate max-w-[200px]">
            {selectedLake.name}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">

        <label className="sr-only" htmlFor="global-lake-selector">Active Lake</label>
        <select
          id="global-lake-selector"
          value={selectedLake.id}
          onChange={(e) => onSelectLake(e.target.value)}
          className="h-9 rounded-md border border-slate-700/80 bg-[#0E1520] px-3 text-xs font-medium text-slate-200 focus:border-cyan-500 focus:outline-none max-w-[160px] sm:max-w-[200px]"
        >
          {lakes.map((lake) => (
            <option key={lake.id} value={lake.id}>{lake.name}</option>
          ))}
        </select>

        <button
          type="button"
          onClick={onGoToReports}
          className="hidden sm:inline-flex items-center gap-2 h-9 px-3.5 rounded-md bg-cyan-500/15 border border-cyan-500/35 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25 transition-colors whitespace-nowrap shrink-0"
        >
          <FileDown className="h-3.5 w-3.5" />
          <span>{t.report}</span>
        </button>

        <AccountControl onSignIn={onOpenSignIn} />
      </div>
    </header>
  );
}

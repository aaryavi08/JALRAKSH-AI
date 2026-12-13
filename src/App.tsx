import { useEffect, useRef, useState } from 'react';
import { Header } from './components/Layout/Header';
import { Sidebar } from './components/Layout/Sidebar';
import { api } from './services/api';
import type {
  EncroachmentObservation,
  EnvironmentalAlert,
  LakeBoundaryPayload,
  LakeRecord,
  NavSection,
  ProviderStatusItem,
} from './types/jalraksh';
import { useAuth } from './components/Auth/AuthProvider';
import { AlertsView } from './views/AlertsView';
import { EncroachmentView } from './views/EncroachmentView';
import { HistoricalComparisonView } from './views/HistoricalComparisonView';
import { LakeDirectoryView } from './views/LakeDirectoryView';
import { LakeProfileView } from './views/LakeProfileView';
import { OverviewView } from './views/OverviewView';
import { ReportsAnalyticsView } from './views/ReportsAnalyticsView';
import { SatelliteMonitoringView } from './views/SatelliteMonitoringView';
import { SignInView } from './views/SignInView';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [lakes, setLakes] = useState<LakeRecord[]>([]);
  const [selectedLakeId, setSelectedLakeId] = useState<string>('hussain-sagar');
  const [boundary, setBoundary] = useState<LakeBoundaryPayload | null>(null);
  const [observations, setObservations] = useState<EncroachmentObservation[]>([]);
  const [alerts, setAlerts] = useState<EnvironmentalAlert[]>([]);
  const [lastAlertsRefresh, setLastAlertsRefresh] = useState<string>(new Date().toISOString());
  const [providers, setProviders] = useState<ProviderStatusItem[]>([]);

  const [loadingInit, setLoadingInit] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);

  // Sign-in is optional: remember where the person came from so we can return there afterwards.
  const { user, loading: authLoading, recovery, isConfigured } = useAuth();
  const [returnTo, setReturnTo] = useState<NavSection>('overview');
  const openSignIn = () => {
    if (activeSection !== 'signin') setReturnTo(activeSection);
    setActiveSection('signin');
  };
  // A password-recovery link must land on the form where the new password is set.
  useEffect(() => {
    if (recovery) setActiveSection('signin');
  }, [recovery]);

  useEffect(() => {
    let active = true;
    if (authLoading) return; if (isConfigured && (!user || recovery)) return; async function loadInitial() {
      try {
        const [lakesRes, obsRes, alertsRes, providersRes] = await Promise.all([
          api.getLakes(),
          api.getEncroachments(),
          api.getAlerts(),
          api.getProvidersStatus(),
        ]);
        if (!active) return;
        setLakes(lakesRes.lakes);
        if (lakesRes.lakes.length > 0) {
          setSelectedLakeId(lakesRes.lakes[0].id);
        }
        setObservations(obsRes.observations);
        setAlerts(alertsRes.alerts);
        setLastAlertsRefresh(alertsRes.lastRefreshedAt);
        setProviders(providersRes.providers);
      } catch (err) {
        if (!active) return;
        setInitError(err instanceof Error ? err.message : 'Failed to initialize platform data');
      } finally {
        if (active) setLoadingInit(false);
      }
    }
    loadInitial();
    return () => {
      active = false;
    };
  }, [authLoading, isConfigured, user, recovery]);

  // Ignore boundary responses for a lake that is no longer selected (slow upstream OSM lookups).
  const latestLakeRef = useRef(selectedLakeId);
  latestLakeRef.current = selectedLakeId;

  const loadBoundary = async (lakeId: string, refresh = false) => {
    try {
      const data = await api.getLakeBoundary(lakeId, refresh);
      if (latestLakeRef.current === lakeId) setBoundary(data);
    } catch {
      if (latestLakeRef.current === lakeId) setBoundary(null);
    }
  };

  useEffect(() => {
    if (!selectedLakeId) return;
    // Drop the previous lake's polygon immediately so it never draws over the new lake.
    setBoundary(null);
    loadBoundary(selectedLakeId, false);
  }, [selectedLakeId]);

  const handleRefreshAlerts = async () => {
    const res = await api.refreshAlerts();
    setAlerts(res.alerts);
    setLastAlertsRefresh(res.lastRefreshedAt);
  };

  const selectedLake = lakes.find((l) => l.id === selectedLakeId) || lakes[0];

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#070B12] flex items-center justify-center p-6">
        <div className="rounded-lg border border-slate-800 bg-[#0E1520] px-6 py-5 text-sm text-slate-300">
          Checking authentication session...
        </div>
      </div>
    );
  }

  if (isConfigured && (!user || recovery)) {
    return (
      <div className="min-h-screen bg-[#070B12] text-slate-100 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md">
          <SignInView onAuthenticated={() => setActiveSection('overview')} />
        </div>
      </div>
    );
  }

  if (loadingInit) {
    return (
      <div className="min-h-screen bg-[#070B12] flex items-center justify-center p-6">
        <div className="rounded-lg border border-slate-800 bg-[#0E1520] px-6 py-5 text-sm text-slate-300">
          Loading JALRAKSH AI geospatial registry...
        </div>
      </div>
    );
  }

  if (initError || !selectedLake) {
    return (
      <div className="min-h-screen bg-[#070B12] flex items-center justify-center p-6">
        <div className="max-w-md rounded-lg border border-rose-500/30 bg-[#0E1520] p-6 space-y-2">
          <div className="font-display font-semibold text-rose-300">
            Unable to load platform data
          </div>
          <div className="text-xs text-slate-300">
            {initError || 'Lake registry is empty.'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#070B12] text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        alertCount={alerts.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          activeSection={activeSection}
          selectedLake={selectedLake}
          lakes={lakes}
          onSelectLake={setSelectedLakeId}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onGoToReports={() => setActiveSection('reports')}
          onOpenSignIn={openSignIn}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto">
          {activeSection === 'signin' && (
            <SignInView
              onAuthenticated={() => setActiveSection(returnTo)}
              onCancel={() => setActiveSection(returnTo)}
            />
          )}

          {activeSection === 'overview' && (
            <OverviewView
              lakes={lakes}
              selectedLake={selectedLake}
              boundary={boundary}
              observations={observations}
              alerts={alerts}
              lastAlertsRefresh={lastAlertsRefresh}
              providers={providers}
              onSelectLake={setSelectedLakeId}
              onNavigate={setActiveSection}
              onRefreshBoundary={() => loadBoundary(selectedLake.id, true)}
            />
          )}

          {activeSection === 'directory' && (
            <LakeDirectoryView
              lakes={lakes}
              selectedLakeId={selectedLake.id}
              onSelectLake={setSelectedLakeId}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'satellite' && (
            <SatelliteMonitoringView
              lake={selectedLake}
              boundary={boundary}
              observations={observations}
              providers={providers}
            />
          )}

          {activeSection === 'comparison' && (
            <HistoricalComparisonView
              lake={selectedLake}
              boundary={boundary}
              providers={providers}
            />
          )}

          {activeSection === 'encroachment' && (
            <EncroachmentView
              lake={selectedLake}
              lakes={lakes}
              boundary={boundary}
              observations={observations}
              onObservationsChange={setObservations}
              onBoundaryUpdated={setBoundary}
              onSelectLake={setSelectedLakeId}
            />
          )}

          {activeSection === 'alerts' && (
            <AlertsView
              alerts={alerts}
              lastRefreshedAt={lastAlertsRefresh}
              lakes={lakes}
              onRefresh={handleRefreshAlerts}
              onSelectLake={setSelectedLakeId}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'profile' && (
            <LakeProfileView
              lake={selectedLake}
              boundary={boundary}
              observations={observations}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'reports' && (
            <ReportsAnalyticsView
              lakes={lakes}
              selectedLake={selectedLake}
              observations={observations}
              alerts={alerts}
              providers={providers}
            />
          )}
        </main>
      </div>
    </div>
  );
}

import { useEffect, useState, useCallback, useRef } from 'react';
import { Shield, Terminal, RefreshCw } from 'lucide-react';
import { supabase, FirewallRule, SecurityEvent, AlertConfig, ScanResult } from './lib/supabase';
import { startScan, checkRulesForGaps } from './lib/threatEngine';
import { StatusBar } from './components/StatusBar';
import { ThreatFeed } from './components/ThreatFeed';
import { FirewallPanel } from './components/FirewallPanel';
import { AlertsPanel } from './components/AlertsPanel';
import { ScanHistory } from './components/ScanHistory';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

type AlertLog = { message: string; time: string; severity: string };

export default function App() {
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [rules, setRules] = useState<FirewallRule[]>([]);
  const [alertConfig, setAlertConfig] = useState<AlertConfig | null>(null);
  const [scans, setScans] = useState<ScanResult[]>([]);
  const [gaps, setGaps] = useState<string[]>([]);
  const [scanRunning, setScanRunning] = useState(false);
  const [alertLogs, setAlertLogs] = useState<AlertLog[]>([]);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const alertedIds = useRef<Set<string>>(new Set());

  const fetchEvents = useCallback(async () => {
    const { data } = await supabase
      .from('security_events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    setEvents(data ?? []);
  }, []);

  const fetchRules = useCallback(async () => {
    const { data } = await supabase.from('firewall_rules').select('*').order('priority');
    const loaded = data ?? [];
    setRules(loaded);
    const detectedGaps = await checkRulesForGaps(loaded);
    setGaps(detectedGaps);
  }, []);

  const fetchAlertConfig = useCallback(async () => {
    const { data } = await supabase.from('alert_configs').select('*').order('created_at', { ascending: false }).limit(1).maybeSingle();
    setAlertConfig(data);
  }, []);

  const fetchScans = useCallback(async () => {
    const { data } = await supabase.from('scan_results').select('*').order('started_at', { ascending: false }).limit(20);
    setScans(data ?? []);
    const running = (data ?? []).some((s) => s.status === 'running');
    setScanRunning(running);
  }, []);

  const dispatchAlerts = useCallback(async (newEvents: SecurityEvent[]) => {
    if (!alertConfig?.enabled || !alertConfig?.phone_number) return;
    for (const ev of newEvents) {
      if (alertedIds.current.has(ev.id)) continue;
      const shouldAlert =
        (ev.severity === 'critical' && alertConfig.alert_on_critical) ||
        (ev.severity === 'high' && alertConfig.alert_on_high) ||
        (ev.severity === 'medium' && alertConfig.alert_on_medium) ||
        (ev.severity === 'low' && alertConfig.alert_on_low);

      if (!shouldAlert) continue;
      alertedIds.current.add(ev.id);

      const message = `[SECURITY ALERT] ${ev.severity.toUpperCase()} — ${ev.description} | Src: ${ev.source_ip}`;
      fetch(`${SUPABASE_URL}/functions/v1/security-monitor?action=send-alert`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone_number: alertConfig.phone_number, message, severity: ev.severity }),
      }).catch(console.error);

      setAlertLogs((prev) => [
        { message, time: new Date().toLocaleTimeString(), severity: ev.severity },
        ...prev.slice(0, 19),
      ]);
    }
  }, [alertConfig]);

  useEffect(() => {
    fetchEvents();
    fetchRules();
    fetchAlertConfig();
    fetchScans();
  }, [fetchEvents, fetchRules, fetchAlertConfig, fetchScans]);

  // Real-time subscription for new security events
  useEffect(() => {
    const channel = supabase
      .channel('security-events-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'security_events' }, (payload) => {
        const newEvent = payload.new as SecurityEvent;
        setEvents((prev) => [newEvent, ...prev].slice(0, 50));
        setLastRefresh(new Date());
        dispatchAlerts([newEvent]);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [dispatchAlerts]);

  // Real-time subscription for scan updates
  useEffect(() => {
    const channel = supabase
      .channel('scan-results-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'scan_results' }, () => {
        fetchScans();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [fetchScans]);

  // Real-time subscription for firewall rules
  useEffect(() => {
    const channel = supabase
      .channel('firewall-rules-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'firewall_rules' }, () => {
        fetchRules();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [fetchRules]);

  async function handleStartScan(type: 'full' | 'quick' | 'targeted') {
    setScanRunning(true);
    await startScan(type);
  }

  const activeThreats = events.filter((e) => ['detected', 'monitoring'].includes(e.status));
  const blockedToday = events.filter((e) => e.status === 'blocked').length;
  const lastScan = scans.find((s) => s.status === 'completed');

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-950/95 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-xl">
              <Shield className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white tracking-tight">SecureBot</h1>
              <p className="text-xs text-gray-500">Autonomous Firewall Monitor</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-gray-500">
              <Terminal className="w-3.5 h-3.5" />
              <span>Last update: {lastRefresh.toLocaleTimeString()}</span>
            </div>
            <button
              onClick={() => { fetchEvents(); fetchRules(); fetchScans(); setLastRefresh(new Date()); }}
              className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white border border-gray-700 hover:border-gray-500 px-3 py-1.5 rounded-lg transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
            <div className="flex items-center gap-1.5 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-emerald-400 font-medium">Active</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-6 space-y-6">
        {/* Status Overview */}
        <StatusBar
          threatCount={activeThreats.length}
          blockedCount={blockedToday}
          rulesCount={rules.length}
          scanRunning={scanRunning}
          lastScanTime={lastScan?.completed_at ?? null}
        />

        {/* Main Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Threat Feed — takes 2 columns */}
          <div className="xl:col-span-2 space-y-6">
            <ThreatFeed events={events} />
            <FirewallPanel rules={rules} gaps={gaps} onRulesChanged={fetchRules} />
          </div>

          {/* Right sidebar */}
          <div className="space-y-6">
            <ScanHistory scans={scans} onStartScan={handleStartScan} scanRunning={scanRunning} />
            <AlertsPanel config={alertConfig} onConfigChanged={fetchAlertConfig} recentAlerts={alertLogs} />
          </div>
        </div>
      </main>
    </div>
  );
}

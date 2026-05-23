import { Clock, CheckCircle, XCircle, Loader2, Bug, ShieldCheck, Bot } from 'lucide-react';
import { ScanResult } from '../lib/supabase';

type Props = {
  scans: ScanResult[];
  onStartScan: (type: 'full' | 'quick' | 'targeted') => void;
  scanRunning: boolean;
};

const SCAN_TYPES = [
  { type: 'quick' as const, label: 'Quick Scan', desc: '~3s — checks active connections' },
  { type: 'targeted' as const, label: 'Targeted', desc: '~4s — scans open ports' },
  { type: 'full' as const, label: 'Full Scan', desc: '~6s — deep packet analysis' },
];

function formatDuration(start: string, end: string | null) {
  if (!end) return '—';
  const ms = new Date(end).getTime() - new Date(start).getTime();
  return `${(ms / 1000).toFixed(1)}s`;
}

export function ScanHistory({ scans, onStartScan, scanRunning }: Props) {
  return (
    <div className="bg-gray-900 border border-gray-700 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-700 flex items-center gap-2">
        <Bot className="w-5 h-5 text-teal-400" />
        <h2 className="text-sm font-semibold text-white uppercase tracking-wider">Security Bot Scans</h2>
      </div>

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-3 gap-2">
          {SCAN_TYPES.map(({ type, label, desc }) => (
            <button
              key={type}
              onClick={() => onStartScan(type)}
              disabled={scanRunning}
              className="flex flex-col items-center gap-1 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 border border-gray-700 hover:border-gray-500 rounded-lg p-3 transition-all text-center"
            >
              {scanRunning ? (
                <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
              ) : (
                <ShieldCheck className="w-5 h-5 text-teal-400" />
              )}
              <span className="text-xs font-medium text-gray-200">{label}</span>
              <span className="text-xs text-gray-500">{desc}</span>
            </button>
          ))}
        </div>

        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Scan History</p>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {scans.length === 0 && (
              <p className="text-xs text-gray-600 text-center py-4">No scans run yet</p>
            )}
            {scans.map((scan) => (
              <div key={scan.id} className="bg-gray-800/60 rounded-lg px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {scan.status === 'running' ? (
                    <Loader2 className="w-4 h-4 text-blue-400 animate-spin shrink-0" />
                  ) : scan.status === 'completed' ? (
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                  )}
                  <div>
                    <p className="text-xs font-medium text-gray-200 capitalize">{scan.scan_type} scan</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Clock className="w-3 h-3 text-gray-600" />
                      <span className="text-xs text-gray-500">{new Date(scan.started_at).toLocaleTimeString()}</span>
                      <span className="text-xs text-gray-600">({formatDuration(scan.started_at, scan.completed_at)})</span>
                    </div>
                  </div>
                </div>
                {scan.status === 'completed' && (
                  <div className="text-right shrink-0">
                    <div className="flex items-center gap-1.5 justify-end">
                      <Bug className="w-3 h-3 text-red-400" />
                      <span className="text-xs text-red-400">{scan.threats_found} threats</span>
                    </div>
                    {scan.gaps_patched > 0 && (
                      <div className="flex items-center gap-1.5 justify-end mt-0.5">
                        <Bot className="w-3 h-3 text-teal-400" />
                        <span className="text-xs text-teal-400">{scan.gaps_patched} gaps patched</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

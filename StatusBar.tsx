import { Shield, Activity, AlertTriangle, CheckCircle, Loader2 } from 'lucide-react';

type Props = {
  threatCount: number;
  blockedCount: number;
  rulesCount: number;
  scanRunning: boolean;
  lastScanTime: string | null;
};

export function StatusBar({ threatCount, blockedCount, rulesCount, scanRunning, lastScanTime }: Props) {
  const threatLevel = threatCount === 0 ? 'secure' : threatCount < 3 ? 'moderate' : 'high';

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div className="bg-gray-900 border border-gray-700 rounded-xl p-4 flex items-center gap-3">
        <div className={`p-2 rounded-lg ${threatLevel === 'secure' ? 'bg-emerald-500/20' : threatLevel === 'moderate' ? 'bg-amber-500/20' : 'bg-red-500/20'}`}>
          <Shield className={`w-5 h-5 ${threatLevel === 'secure' ? 'text-emerald-400' : threatLevel === 'moderate' ? 'text-amber-400' : 'text-red-400'}`} />
        </div>
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wider">Threat Level</p>
          <p className={`text-sm font-bold uppercase ${threatLevel === 'secure' ? 'text-emerald-400' : threatLevel === 'moderate' ? 'text-amber-400' : 'text-red-400'}`}>
            {threatLevel}
          </p>
        </div>
      </div>

      <div className="bg-gray-900 border border-gray-700 rounded-xl p-4 flex items-center gap-3">
        <div className="p-2 rounded-lg bg-red-500/20">
          <AlertTriangle className="w-5 h-5 text-red-400" />
        </div>
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wider">Active Threats</p>
          <p className="text-sm font-bold text-white">{threatCount}</p>
        </div>
      </div>

      <div className="bg-gray-900 border border-gray-700 rounded-xl p-4 flex items-center gap-3">
        <div className="p-2 rounded-lg bg-emerald-500/20">
          <CheckCircle className="w-5 h-5 text-emerald-400" />
        </div>
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wider">Blocked (24h)</p>
          <p className="text-sm font-bold text-white">{blockedCount}</p>
        </div>
      </div>

      <div className="bg-gray-900 border border-gray-700 rounded-xl p-4 flex items-center gap-3">
        <div className={`p-2 rounded-lg ${scanRunning ? 'bg-blue-500/20' : 'bg-gray-700/50'}`}>
          {scanRunning
            ? <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
            : <Activity className="w-5 h-5 text-gray-400" />
          }
        </div>
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wider">{scanRunning ? 'Scanning...' : 'Last Scan'}</p>
          <p className="text-sm font-bold text-white">
            {scanRunning ? 'In progress' : lastScanTime ? new Date(lastScanTime).toLocaleTimeString() : 'Never'}
          </p>
        </div>
      </div>
    </div>
  );
}

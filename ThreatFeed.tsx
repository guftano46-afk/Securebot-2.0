import { AlertTriangle, Bug, Eye, Zap, Info, ShieldAlert, ShieldCheck } from 'lucide-react';
import { SecurityEvent } from '../lib/supabase';

const EVENT_ICONS: Record<string, React.ReactNode> = {
  threat: <ShieldAlert className="w-4 h-4" />,
  intrusion: <Zap className="w-4 h-4" />,
  malware: <Bug className="w-4 h-4" />,
  adware: <Eye className="w-4 h-4" />,
  anomaly: <AlertTriangle className="w-4 h-4" />,
  info: <Info className="w-4 h-4" />,
};

const SEVERITY_STYLES: Record<string, { badge: string; icon: string; border: string }> = {
  critical: { badge: 'bg-red-500/20 text-red-400 border-red-500/30', icon: 'text-red-400', border: 'border-l-red-500' },
  high:     { badge: 'bg-orange-500/20 text-orange-400 border-orange-500/30', icon: 'text-orange-400', border: 'border-l-orange-500' },
  medium:   { badge: 'bg-amber-500/20 text-amber-400 border-amber-500/30', icon: 'text-amber-400', border: 'border-l-amber-500' },
  low:      { badge: 'bg-blue-500/20 text-blue-400 border-blue-500/30', icon: 'text-blue-400', border: 'border-l-blue-500' },
  info:     { badge: 'bg-gray-500/20 text-gray-400 border-gray-500/30', icon: 'text-gray-400', border: 'border-l-gray-600' },
};

const STATUS_STYLES: Record<string, string> = {
  blocked:    'text-emerald-400',
  detected:   'text-amber-400',
  monitoring: 'text-blue-400',
  resolved:   'text-gray-400',
};

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  return `${h}h ago`;
}

type Props = {
  events: SecurityEvent[];
};

export function ThreatFeed({ events }: Props) {
  return (
    <div className="bg-gray-900 border border-gray-700 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-700 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-red-400" />
          <h2 className="text-sm font-semibold text-white uppercase tracking-wider">Live Threat Feed</h2>
        </div>
        <span className="flex items-center gap-1.5 text-xs text-emerald-400">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          LIVE
        </span>
      </div>

      <div className="divide-y divide-gray-800 max-h-[520px] overflow-y-auto">
        {events.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-gray-500">
            <ShieldCheck className="w-10 h-10 mb-3 text-emerald-700" />
            <p className="text-sm">No threats detected — system clean</p>
          </div>
        )}
        {events.map((event) => {
          const sev = SEVERITY_STYLES[event.severity] ?? SEVERITY_STYLES.info;
          return (
            <div
              key={event.id}
              className={`px-5 py-4 border-l-4 ${sev.border} hover:bg-gray-800/50 transition-colors`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3 min-w-0">
                  <span className={`mt-0.5 shrink-0 ${sev.icon}`}>{EVENT_ICONS[event.event_type]}</span>
                  <div className="min-w-0">
                    <p className="text-sm text-gray-200 leading-snug">{event.description}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5">
                      <span className={`text-xs px-2 py-0.5 rounded-full border font-medium uppercase ${sev.badge}`}>
                        {event.severity}
                      </span>
                      <span className="text-xs text-gray-500">{event.source_ip} → {event.dest_ip}</span>
                      {event.port && <span className="text-xs text-gray-600">:{event.port}</span>}
                      <span className={`text-xs font-medium ${STATUS_STYLES[event.status] ?? 'text-gray-400'}`}>
                        {event.status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>
                <span className="text-xs text-gray-600 shrink-0">{timeAgo(event.created_at)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Bell, Phone, Save, CheckCircle, AlertTriangle } from 'lucide-react';
import { supabase, AlertConfig } from '../lib/supabase';

type Props = {
  config: AlertConfig | null;
  onConfigChanged: () => void;
  recentAlerts: { message: string; time: string; severity: string }[];
};

export function AlertsPanel({ config, onConfigChanged, recentAlerts }: Props) {
  const [phone, setPhone] = useState(config?.phone_number ?? '');
  const [crit, setCrit] = useState(config?.alert_on_critical ?? true);
  const [high, setHigh] = useState(config?.alert_on_high ?? true);
  const [med, setMed] = useState(config?.alert_on_medium ?? false);
  const [low, setLow] = useState(config?.alert_on_low ?? false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    if (!phone) return;
    setSaving(true);
    const payload = {
      phone_number: phone,
      alert_on_critical: crit,
      alert_on_high: high,
      alert_on_medium: med,
      alert_on_low: low,
      enabled: true,
    };

    if (config?.id) {
      await supabase.from('alert_configs').update(payload).eq('id', config.id);
    } else {
      await supabase.from('alert_configs').insert([payload]);
    }
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    onConfigChanged();
  }

  const SEVERITY_LABEL: Record<string, string> = {
    critical: 'text-red-400',
    high: 'text-orange-400',
    medium: 'text-amber-400',
    low: 'text-blue-400',
  };

  return (
    <div className="bg-gray-900 border border-gray-700 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-700 flex items-center gap-2">
        <Bell className="w-5 h-5 text-amber-400" />
        <h2 className="text-sm font-semibold text-white uppercase tracking-wider">Breach Alerts</h2>
      </div>

      <div className="p-5 space-y-5">
        <div>
          <label className="block text-xs text-gray-400 mb-1.5 uppercase tracking-wider">SMS Alert Number</label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                className="w-full bg-gray-800 border border-gray-600 text-gray-200 text-sm rounded-lg pl-9 pr-3 py-2 focus:outline-none focus:border-blue-500"
                placeholder="+1 (555) 000-0000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div>
          <p className="text-xs text-gray-400 mb-3 uppercase tracking-wider">Alert Thresholds</p>
          <div className="space-y-2">
            {[
              { label: 'Critical', color: 'text-red-400', checked: crit, set: setCrit },
              { label: 'High', color: 'text-orange-400', checked: high, set: setHigh },
              { label: 'Medium', color: 'text-amber-400', checked: med, set: setMed },
              { label: 'Low', color: 'text-blue-400', checked: low, set: setLow },
            ].map(({ label, color, checked, set }) => (
              <label key={label} className="flex items-center gap-3 cursor-pointer group">
                <div
                  onClick={() => set(!checked)}
                  className={`w-9 h-5 rounded-full transition-colors relative ${checked ? 'bg-blue-600' : 'bg-gray-700'}`}
                >
                  <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${checked ? 'translate-x-4' : 'translate-x-0.5'}`} />
                </div>
                <span className={`text-sm ${color}`}>{label}</span>
                <span className="text-xs text-gray-600">{checked ? 'Alerts enabled' : 'Silent'}</span>
              </label>
            ))}
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving || !phone}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium px-4 py-2.5 rounded-lg transition-colors"
        >
          {saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saved ? 'Saved!' : saving ? 'Saving...' : 'Save Alert Config'}
        </button>

        {recentAlerts.length > 0 && (
          <div>
            <p className="text-xs text-gray-400 mb-2 uppercase tracking-wider">Recent Alerts Sent</p>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {recentAlerts.map((a, i) => (
                <div key={i} className="flex items-start gap-2 text-xs">
                  <AlertTriangle className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${SEVERITY_LABEL[a.severity] ?? 'text-gray-400'}`} />
                  <div className="min-w-0">
                    <p className="text-gray-300 truncate">{a.message}</p>
                    <p className="text-gray-600">{a.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

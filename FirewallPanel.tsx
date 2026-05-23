import { useState } from 'react';
import { Shield, Plus, Trash2, ToggleLeft, ToggleRight, Bot, AlertCircle } from 'lucide-react';
import { supabase, FirewallRule } from '../lib/supabase';

type Props = {
  rules: FirewallRule[];
  gaps: string[];
  onRulesChanged: () => void;
};

const ACTION_COLORS: Record<string, string> = {
  allow: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  deny:  'text-red-400 bg-red-500/10 border-red-500/20',
  monitor: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
};

const TYPE_COLORS: Record<string, string> = {
  inbound:  'text-blue-400',
  outbound: 'text-orange-400',
  both:     'text-teal-400',
};

type NewRule = {
  rule_name: string;
  rule_type: 'inbound' | 'outbound' | 'both';
  action: 'allow' | 'deny' | 'monitor';
  protocol: 'tcp' | 'udp' | 'icmp' | 'all';
  source_ip: string;
  dest_ip: string;
  port_range: string;
  priority: number;
};

const BLANK: NewRule = {
  rule_name: '',
  rule_type: 'inbound',
  action: 'deny',
  protocol: 'tcp',
  source_ip: 'any',
  dest_ip: 'any',
  port_range: '',
  priority: 100,
};

export function FirewallPanel({ rules, gaps, onRulesChanged }: Props) {
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<NewRule>(BLANK);
  const [saving, setSaving] = useState(false);

  async function handleAdd() {
    if (!form.rule_name || !form.port_range) return;
    setSaving(true);
    await supabase.from('firewall_rules').insert([{ ...form, enabled: true, auto_generated: false }]);
    setForm(BLANK);
    setAdding(false);
    setSaving(false);
    onRulesChanged();
  }

  async function toggleRule(rule: FirewallRule) {
    await supabase.from('firewall_rules').update({ enabled: !rule.enabled }).eq('id', rule.id);
    onRulesChanged();
  }

  async function deleteRule(id: string) {
    await supabase.from('firewall_rules').delete().eq('id', id);
    onRulesChanged();
  }

  return (
    <div className="bg-gray-900 border border-gray-700 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-700 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-blue-400" />
          <h2 className="text-sm font-semibold text-white uppercase tracking-wider">Firewall Rules</h2>
          <span className="text-xs text-gray-500 ml-1">({rules.length})</span>
        </div>
        <button
          onClick={() => setAdding(!adding)}
          className="flex items-center gap-1.5 text-xs bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Rule
        </button>
      </div>

      {gaps.length > 0 && (
        <div className="px-5 py-3 bg-amber-500/10 border-b border-amber-500/20">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-amber-400 font-semibold mb-1">Detected Coverage Gaps</p>
              {gaps.map((g, i) => (
                <p key={i} className="text-xs text-amber-300/70">{g}</p>
              ))}
            </div>
          </div>
        </div>
      )}

      {adding && (
        <div className="px-5 py-4 bg-gray-800/50 border-b border-gray-700 space-y-3">
          <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">New Rule</p>
          <div className="grid grid-cols-2 gap-3">
            <input
              className="col-span-2 bg-gray-800 border border-gray-600 text-gray-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
              placeholder="Rule name"
              value={form.rule_name}
              onChange={(e) => setForm({ ...form, rule_name: e.target.value })}
            />
            <select
              className="bg-gray-800 border border-gray-600 text-gray-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
              value={form.rule_type}
              onChange={(e) => setForm({ ...form, rule_type: e.target.value as NewRule['rule_type'] })}
            >
              <option value="inbound">Inbound</option>
              <option value="outbound">Outbound</option>
              <option value="both">Both</option>
            </select>
            <select
              className="bg-gray-800 border border-gray-600 text-gray-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
              value={form.action}
              onChange={(e) => setForm({ ...form, action: e.target.value as NewRule['action'] })}
            >
              <option value="allow">Allow</option>
              <option value="deny">Deny</option>
              <option value="monitor">Monitor</option>
            </select>
            <select
              className="bg-gray-800 border border-gray-600 text-gray-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
              value={form.protocol}
              onChange={(e) => setForm({ ...form, protocol: e.target.value as NewRule['protocol'] })}
            >
              <option value="tcp">TCP</option>
              <option value="udp">UDP</option>
              <option value="icmp">ICMP</option>
              <option value="all">All</option>
            </select>
            <input
              className="bg-gray-800 border border-gray-600 text-gray-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
              placeholder="Port or range (e.g. 80 or 80-443)"
              value={form.port_range}
              onChange={(e) => setForm({ ...form, port_range: e.target.value })}
            />
            <input
              className="bg-gray-800 border border-gray-600 text-gray-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
              placeholder="Source IP (or 'any')"
              value={form.source_ip}
              onChange={(e) => setForm({ ...form, source_ip: e.target.value })}
            />
            <input
              className="bg-gray-800 border border-gray-600 text-gray-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
              placeholder="Dest IP (or 'any')"
              value={form.dest_ip}
              onChange={(e) => setForm({ ...form, dest_ip: e.target.value })}
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleAdd}
              disabled={saving || !form.rule_name || !form.port_range}
              className="text-sm bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg transition-colors"
            >
              {saving ? 'Saving...' : 'Save Rule'}
            </button>
            <button
              onClick={() => setAdding(false)}
              className="text-sm text-gray-400 hover:text-gray-200 px-4 py-2 rounded-lg transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="divide-y divide-gray-800 max-h-[440px] overflow-y-auto">
        {rules
          .slice()
          .sort((a, b) => a.priority - b.priority)
          .map((rule) => (
            <div
              key={rule.id}
              className={`px-5 py-3 flex items-center gap-3 hover:bg-gray-800/30 transition-colors ${!rule.enabled ? 'opacity-40' : ''}`}
            >
              <span className="text-xs text-gray-600 w-6 shrink-0 text-right">{rule.priority}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-200 truncate">{rule.rule_name}</span>
                  {rule.auto_generated && (
                    <span className="flex items-center gap-1 text-xs text-teal-400 bg-teal-500/10 border border-teal-500/20 px-1.5 py-0.5 rounded">
                      <Bot className="w-3 h-3" /> auto
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                  <span className={`text-xs font-medium ${TYPE_COLORS[rule.rule_type]}`}>{rule.rule_type}</span>
                  <span className={`text-xs px-2 py-0.5 rounded border font-medium uppercase ${ACTION_COLORS[rule.action]}`}>{rule.action}</span>
                  <span className="text-xs text-gray-500">{rule.protocol.toUpperCase()} :{rule.port_range}</span>
                  <span className="text-xs text-gray-600">{rule.source_ip} → {rule.dest_ip}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={() => toggleRule(rule)} className="text-gray-500 hover:text-gray-200 transition-colors">
                  {rule.enabled ? <ToggleRight className="w-5 h-5 text-emerald-400" /> : <ToggleLeft className="w-5 h-5" />}
                </button>
                <button onClick={() => deleteRule(rule.id)} className="text-gray-600 hover:text-red-400 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}

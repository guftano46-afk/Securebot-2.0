import { supabase, SecurityEvent, FirewallRule } from './supabase';

const THREAT_PATTERNS = [
  {
    event_type: 'intrusion' as const,
    severity: 'critical' as const,
    description: 'SSH brute-force attack detected — 847 failed login attempts in 60s',
    protocol: 'tcp',
    port: 22,
    status: 'blocked' as const,
  },
  {
    event_type: 'malware' as const,
    severity: 'critical' as const,
    description: 'Ransomware signature detected — file encryption attempt intercepted',
    protocol: 'tcp',
    port: 445,
    status: 'blocked' as const,
  },
  {
    event_type: 'adware' as const,
    severity: 'medium' as const,
    description: 'Adware DNS hijack attempt — redirecting queries to known ad network',
    protocol: 'udp',
    port: 53,
    status: 'detected' as const,
  },
  {
    event_type: 'threat' as const,
    severity: 'high' as const,
    description: 'Suspicious outbound C2 beacon — encrypted payload to known botnet IP',
    protocol: 'tcp',
    port: 443,
    status: 'blocked' as const,
  },
  {
    event_type: 'anomaly' as const,
    severity: 'medium' as const,
    description: 'Unusual data exfiltration — 4.2GB transfer to unrecognized external host',
    protocol: 'tcp',
    port: 21,
    status: 'monitoring' as const,
  },
  {
    event_type: 'intrusion' as const,
    severity: 'high' as const,
    description: 'Port scan sweep detected — 1024 ports probed from single source',
    protocol: 'tcp',
    port: null,
    status: 'blocked' as const,
  },
  {
    event_type: 'malware' as const,
    severity: 'high' as const,
    description: 'Trojan dropper detected — attempting persistence via startup registry',
    protocol: 'tcp',
    port: 80,
    status: 'blocked' as const,
  },
  {
    event_type: 'adware' as const,
    severity: 'low' as const,
    description: 'Browser extension injecting tracking scripts into HTTP responses',
    protocol: 'tcp',
    port: 80,
    status: 'detected' as const,
  },
  {
    event_type: 'threat' as const,
    severity: 'info' as const,
    description: 'Firewall rule evaluation complete — all inbound connections assessed',
    protocol: 'tcp',
    port: null,
    status: 'resolved' as const,
  },
  {
    event_type: 'anomaly' as const,
    severity: 'low' as const,
    description: 'Repeated failed authentication from internal subnet — possible credential stuffing',
    protocol: 'tcp',
    port: 3389,
    status: 'monitoring' as const,
  },
];

const FIREWALL_GAPS = [
  {
    rule_name: 'Block DNS amplification (auto-patched)',
    rule_type: 'inbound' as const,
    action: 'deny' as const,
    protocol: 'udp' as const,
    source_ip: 'any',
    dest_ip: 'any',
    port_range: '53',
    priority: 15,
    auto_generated: true,
  },
  {
    rule_name: 'Block NTP reflection attacks (auto-patched)',
    rule_type: 'inbound' as const,
    action: 'deny' as const,
    protocol: 'udp' as const,
    source_ip: 'any',
    dest_ip: 'any',
    port_range: '123',
    priority: 16,
    auto_generated: true,
  },
  {
    rule_name: 'Block IRC C2 channels (auto-patched)',
    rule_type: 'outbound' as const,
    action: 'deny' as const,
    protocol: 'tcp' as const,
    source_ip: 'any',
    dest_ip: 'any',
    port_range: '6667-6669',
    priority: 17,
    auto_generated: true,
  },
  {
    rule_name: 'Block suspicious TLD .xyz outbound (auto-patched)',
    rule_type: 'outbound' as const,
    action: 'deny' as const,
    protocol: 'tcp' as const,
    source_ip: 'any',
    dest_ip: '192.168.99.0/24',
    port_range: 'any',
    priority: 18,
    auto_generated: true,
  },
];

function randomIp() {
  return `${Math.floor(Math.random() * 220) + 1}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 254) + 1}`;
}

function randomHash() {
  return Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
}

export async function simulateThreatEvent(): Promise<SecurityEvent | null> {
  const template = THREAT_PATTERNS[Math.floor(Math.random() * THREAT_PATTERNS.length)];
  const event = {
    ...template,
    source_ip: randomIp(),
    dest_ip: `10.0.0.${Math.floor(Math.random() * 254) + 1}`,
    payload_hash: randomHash(),
    rule_triggered: template.status === 'blocked' ? 'firewall-auto-rule' : null,
  };

  const { data, error } = await supabase.from('security_events').insert([event]).select().maybeSingle();
  if (error) {
    console.error('Error inserting security event:', error);
    return null;
  }
  return data;
}

export async function runFirewallGapAnalysis(): Promise<{ gaps: number; patched: number }> {
  const { data: existing } = await supabase.from('firewall_rules').select('rule_name');
  const existingNames = new Set((existing || []).map((r) => r.rule_name));

  const toInsert = FIREWALL_GAPS.filter((g) => !existingNames.has(g.rule_name));
  if (toInsert.length === 0) return { gaps: 0, patched: 0 };

  const { error } = await supabase.from('firewall_rules').insert(toInsert);
  if (error) {
    console.error('Gap patch error:', error);
    return { gaps: toInsert.length, patched: 0 };
  }
  return { gaps: toInsert.length, patched: toInsert.length };
}

export async function startScan(scanType: 'full' | 'quick' | 'targeted'): Promise<string> {
  const { data } = await supabase
    .from('scan_results')
    .insert([{ scan_type: scanType, status: 'running' }])
    .select()
    .maybeSingle();

  const scanId = data?.id;
  const delay = scanType === 'full' ? 6000 : scanType === 'quick' ? 3000 : 4000;
  const threatCount = Math.floor(Math.random() * 5) + 1;

  setTimeout(async () => {
    const { gaps, patched } = await runFirewallGapAnalysis();
    for (let i = 0; i < threatCount; i++) {
      await simulateThreatEvent();
    }
    if (scanId) {
      await supabase.from('scan_results').update({
        status: 'completed',
        threats_found: threatCount,
        gaps_found: gaps,
        gaps_patched: patched,
        completed_at: new Date().toISOString(),
      }).eq('id', scanId);
    }
  }, delay);

  return scanId || '';
}

export async function checkRulesForGaps(rules: FirewallRule[]): Promise<string[]> {
  const gaps: string[] = [];
  const ports = new Set(rules.map((r) => r.port_range));

  if (!ports.has('22')) gaps.push('No rule for SSH port 22');
  if (!ports.has('3306')) gaps.push('MySQL port 3306 not explicitly blocked');
  if (!ports.has('5432')) gaps.push('PostgreSQL port 5432 not explicitly blocked');
  if (!ports.has('27017')) gaps.push('MongoDB port 27017 not restricted');
  if (rules.filter((r) => r.action === 'deny').length < 3) gaps.push('Insufficient deny rules — consider default-deny policy');

  return gaps;
}

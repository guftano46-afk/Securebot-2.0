import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type FirewallRule = {
  id: string;
  rule_name: string;
  rule_type: 'inbound' | 'outbound' | 'both';
  action: 'allow' | 'deny' | 'monitor';
  protocol: 'tcp' | 'udp' | 'icmp' | 'all';
  source_ip: string;
  dest_ip: string;
  port_range: string;
  priority: number;
  enabled: boolean;
  auto_generated: boolean;
  created_at: string;
};

export type SecurityEvent = {
  id: string;
  event_type: 'threat' | 'intrusion' | 'malware' | 'adware' | 'anomaly' | 'info';
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  source_ip: string;
  dest_ip: string;
  port: number | null;
  protocol: string;
  description: string;
  status: 'detected' | 'blocked' | 'resolved' | 'monitoring';
  rule_triggered: string | null;
  payload_hash: string | null;
  created_at: string;
};

export type AlertConfig = {
  id: string;
  phone_number: string;
  alert_on_critical: boolean;
  alert_on_high: boolean;
  alert_on_medium: boolean;
  alert_on_low: boolean;
  enabled: boolean;
  created_at: string;
};

export type ScanResult = {
  id: string;
  scan_type: 'full' | 'quick' | 'targeted';
  status: 'running' | 'completed' | 'failed';
  threats_found: number;
  gaps_found: number;
  gaps_patched: number;
  started_at: string;
  completed_at: string | null;
};

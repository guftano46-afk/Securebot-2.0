/*
  # Security Monitor Schema

  1. New Tables
    - `firewall_rules`
      - `id` (uuid, pk)
      - `rule_name` (text) - human readable name
      - `rule_type` (text) - inbound/outbound/both
      - `action` (text) - allow/deny/monitor
      - `protocol` (text) - tcp/udp/icmp/all
      - `source_ip` (text) - source IP or CIDR
      - `dest_ip` (text) - destination IP or CIDR
      - `port_range` (text) - port or range like 80 or 80-443
      - `priority` (int) - rule evaluation order
      - `enabled` (bool)
      - `auto_generated` (bool) - whether bot filled gap
      - `created_at` (timestamptz)

    - `security_events`
      - `id` (uuid, pk)
      - `event_type` (text) - threat/intrusion/malware/adware/anomaly/info
      - `severity` (text) - critical/high/medium/low/info
      - `source_ip` (text)
      - `dest_ip` (text)
      - `port` (int)
      - `protocol` (text)
      - `description` (text)
      - `status` (text) - detected/blocked/resolved/monitoring
      - `rule_triggered` (text) - which rule fired
      - `payload_hash` (text) - fingerprint
      - `created_at` (timestamptz)

    - `alert_configs`
      - `id` (uuid, pk)
      - `phone_number` (text)
      - `alert_on_critical` (bool)
      - `alert_on_high` (bool)
      - `alert_on_medium` (bool)
      - `alert_on_low` (bool)
      - `enabled` (bool)
      - `created_at` (timestamptz)

    - `scan_results`
      - `id` (uuid, pk)
      - `scan_type` (text) - full/quick/targeted
      - `status` (text) - running/completed/failed
      - `threats_found` (int)
      - `gaps_found` (int)
      - `gaps_patched` (int)
      - `started_at` (timestamptz)
      - `completed_at` (timestamptz)

  2. Security
    - RLS enabled on all tables
    - Anon users can read/write (single-user local app pattern)
*/

CREATE TABLE IF NOT EXISTS firewall_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_name text NOT NULL DEFAULT '',
  rule_type text NOT NULL DEFAULT 'inbound',
  action text NOT NULL DEFAULT 'deny',
  protocol text NOT NULL DEFAULT 'tcp',
  source_ip text NOT NULL DEFAULT 'any',
  dest_ip text NOT NULL DEFAULT 'any',
  port_range text NOT NULL DEFAULT 'any',
  priority int NOT NULL DEFAULT 100,
  enabled boolean NOT NULL DEFAULT true,
  auto_generated boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE firewall_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anon read firewall_rules"
  ON firewall_rules FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow anon insert firewall_rules"
  ON firewall_rules FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow anon update firewall_rules"
  ON firewall_rules FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow anon delete firewall_rules"
  ON firewall_rules FOR DELETE
  TO anon
  USING (true);


CREATE TABLE IF NOT EXISTS security_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL DEFAULT 'info',
  severity text NOT NULL DEFAULT 'low',
  source_ip text NOT NULL DEFAULT '',
  dest_ip text NOT NULL DEFAULT '',
  port int,
  protocol text NOT NULL DEFAULT 'tcp',
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'detected',
  rule_triggered text,
  payload_hash text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE security_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anon read security_events"
  ON security_events FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow anon insert security_events"
  ON security_events FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow anon update security_events"
  ON security_events FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);


CREATE TABLE IF NOT EXISTS alert_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number text NOT NULL DEFAULT '',
  alert_on_critical boolean NOT NULL DEFAULT true,
  alert_on_high boolean NOT NULL DEFAULT true,
  alert_on_medium boolean NOT NULL DEFAULT false,
  alert_on_low boolean NOT NULL DEFAULT false,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE alert_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anon read alert_configs"
  ON alert_configs FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow anon insert alert_configs"
  ON alert_configs FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow anon update alert_configs"
  ON alert_configs FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow anon delete alert_configs"
  ON alert_configs FOR DELETE
  TO anon
  USING (true);


CREATE TABLE IF NOT EXISTS scan_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_type text NOT NULL DEFAULT 'quick',
  status text NOT NULL DEFAULT 'running',
  threats_found int NOT NULL DEFAULT 0,
  gaps_found int NOT NULL DEFAULT 0,
  gaps_patched int NOT NULL DEFAULT 0,
  started_at timestamptz DEFAULT now(),
  completed_at timestamptz
);

ALTER TABLE scan_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anon read scan_results"
  ON scan_results FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow anon insert scan_results"
  ON scan_results FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow anon update scan_results"
  ON scan_results FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);


-- Seed some baseline firewall rules
INSERT INTO firewall_rules (rule_name, rule_type, action, protocol, source_ip, dest_ip, port_range, priority, enabled, auto_generated) VALUES
  ('Block all inbound Telnet', 'inbound', 'deny', 'tcp', 'any', 'any', '23', 10, true, false),
  ('Block SMB inbound', 'inbound', 'deny', 'tcp', 'any', 'any', '445', 20, true, false),
  ('Allow HTTP outbound', 'outbound', 'allow', 'tcp', 'any', 'any', '80', 30, true, false),
  ('Allow HTTPS outbound', 'outbound', 'allow', 'tcp', 'any', 'any', '443', 40, true, false),
  ('Allow DNS outbound', 'outbound', 'allow', 'udp', 'any', 'any', '53', 50, true, false),
  ('Block RDP inbound', 'inbound', 'deny', 'tcp', 'any', 'any', '3389', 60, true, false),
  ('Block FTP inbound', 'inbound', 'deny', 'tcp', 'any', 'any', '21', 70, true, false),
  ('Allow ICMP outbound', 'outbound', 'allow', 'icmp', 'any', 'any', 'any', 80, true, false),
  ('Block known malware C2 range', 'both', 'deny', 'tcp', '185.220.0.0/16', 'any', 'any', 5, true, false),
  ('Block Tor exit nodes', 'both', 'deny', 'tcp', '178.162.0.0/16', 'any', 'any', 6, true, false);

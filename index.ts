import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const action = url.searchParams.get("action") ?? "status";

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    if (action === "send-alert") {
      const body = await req.json();
      const { phone_number, message, severity } = body;

      // Log the alert dispatch attempt
      const result = {
        dispatched: true,
        phone: phone_number,
        message,
        severity,
        timestamp: new Date().toISOString(),
        note: "SMS dispatch logged — integrate Twilio ACCOUNT_SID/AUTH_TOKEN to activate real SMS",
      };

      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "evaluate") {
      // Pull current events and rules
      const [eventsRes, rulesRes] = await Promise.all([
        supabase
          .from("security_events")
          .select("*")
          .in("status", ["detected", "monitoring"])
          .order("created_at", { ascending: false })
          .limit(20),
        supabase.from("firewall_rules").select("*").eq("enabled", true),
      ]);

      const events = eventsRes.data ?? [];
      const rules = rulesRes.data ?? [];

      const criticalCount = events.filter((e) => e.severity === "critical").length;
      const highCount = events.filter((e) => e.severity === "high").length;
      const activeThreats = events.filter((e) =>
        ["malware", "intrusion", "threat"].includes(e.event_type)
      ).length;

      // Check for rule gaps
      const coveredPorts = new Set(rules.map((r: { port_range: string }) => r.port_range));
      const gaps: string[] = [];
      const criticalPorts = ["22", "3306", "5432", "1433", "27017", "6379"];
      for (const p of criticalPorts) {
        const blocked = rules.some(
          (r: { port_range: string; action: string }) => r.port_range === p && r.action === "deny"
        );
        if (!blocked) gaps.push(p);
      }

      return new Response(
        JSON.stringify({
          evaluated_at: new Date().toISOString(),
          active_threats: activeThreats,
          critical_count: criticalCount,
          high_count: highCount,
          total_events: events.length,
          rule_count: rules.length,
          unprotected_ports: gaps,
          recommendation:
            criticalCount > 0
              ? "IMMEDIATE ACTION: Critical threats detected — review threat feed and verify blocks"
              : highCount > 0
              ? "HIGH ALERT: High severity events require attention"
              : "System status nominal — continue monitoring",
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ status: "ok", timestamp: new Date().toISOString() }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: String(err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

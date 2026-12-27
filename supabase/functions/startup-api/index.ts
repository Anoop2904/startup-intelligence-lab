import { createClient } from "npm:@supabase/supabase-js@2";

const PROJECT_URL = Deno.env.get("SUPABASE_URL") ?? "";
const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS");
let modernSecretKey = "";
if (secretKeysRaw) {
  try {
    modernSecretKey = JSON.parse(secretKeysRaw)["default"] ?? "";
  } catch {
    console.error("Unable to parse Supabase secret-key environment.");
  }
}
const SERVICE_ROLE_KEY = modernSecretKey || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
if (!PROJECT_URL || !SERVICE_ROLE_KEY) {
  throw new Error("Missing Supabase Edge Function runtime configuration.");
}

const admin = createClient(PROJECT_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Content-Type": "application/json",
};

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

async function requireMember(req: Request) {
  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return { error: response({ detail: "A valid sign-in is required." }, 401) };

  const { data: authData, error: authError } = await admin.auth.getUser(token);
  if (authError || !authData.user?.email) {
    return { error: response({ detail: "Your sign-in session is invalid or expired." }, 401) };
  }

  const { data: member, error: memberError } = await admin
    .from("app_members")
    .select("email, role")
    .eq("email", authData.user.email)
    .eq("is_active", true)
    .maybeSingle();

  if (memberError) {
    console.error("Member access lookup failed:", memberError.message);
    return { error: response({ detail: "Unable to verify workspace access." }, 500) };
  }
  if (!member) {
    return { error: response({ detail: "This account has not been granted access to Startup Intelligence Lab." }, 403) };
  }

  return { user: authData.user, member };
}

function safeInteger(value: string | null, fallback: number, min: number, max: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const url = new URL(req.url);
  const path = url.pathname.split("/startup-api").pop() || "/";
  const auth = await requireMember(req);
  if ("error" in auth) return auth.error;

  if (req.method === "GET" && path === "/api/me") {
    return response({ email: auth.member.email, role: auth.member.role });
  }

  if (req.method === "GET" && path === "/health") {
    const { error } = await admin.from("startups").select("id", { head: true, count: "exact" });
    return error ? response({ status: "error" }, 503) : response({ status: "ok", database: "connected" });
  }

  if (req.method === "GET" && path === "/api/dashboard/summary") {
    const [all, publicSignals, completedReports, totalReports, evidenceToVerify, queue] = await Promise.all([
      admin.from("startups").select("id", { count: "exact", head: true }),
      admin.from("source_items").select("id", { count: "exact", head: true }),
      admin.from("startup_research_reports").select("id", { count: "exact", head: true }).eq("status", "completed"),
      admin.from("startup_research_reports").select("id", { count: "exact", head: true }),
      admin.from("evidence").select("id", { count: "exact", head: true }).eq("confidence", "Unverified"),
      admin.from("discovery_queue").select("id", { count: "exact", head: true }).eq("status", "Queued"),
    ]);
    const firstError = [all, publicSignals, completedReports, totalReports, evidenceToVerify, queue].find((r) => r.error)?.error;
    if (firstError) {
      console.error("Dashboard query failed:", firstError.message);
      return response({ detail: "Unable to load dashboard metrics." }, 503);
    }
    return response({
      startup_count: all.count ?? 0,
      public_signal_count: publicSignals.count ?? 0,
      completed_report_count: completedReports.count ?? 0,
      total_report_count: totalReports.count ?? 0,
      evidence_review_count: evidenceToVerify.count ?? 0,
      queue_count: queue.count ?? 0,
      data_status: "connected",
    });
  }

  if (req.method === "GET" && path === "/api/startups") {
    const limit = safeInteger(url.searchParams.get("limit"), 25, 1, 100);
    const offset = safeInteger(url.searchParams.get("offset"), 0, 0, 1_000_000);
    const q = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
    let query = admin.from("startups").select(
      "id,name,website,description,sector,sub_sector,stage,headquarters,mandate_fit,research_confidence,status,created_at,startup_scores(total,category,scored_at)",
      { count: "exact" },
    );
    if (q) query = query.ilike("name", `%${q}%`);
    const { data, error, count } = await query
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) {
      console.error("Startup list query failed:", error.message);
      return response({ detail: "Unable to load startup records." }, 503);
    }
    const items = (data ?? []).map((row: Record<string, unknown>) => {
      const scores = (row.startup_scores as Array<{ total: number | null; category: string | null; scored_at: string }> ?? [])
        .sort((a, b) => b.scored_at.localeCompare(a.scored_at));
      const { startup_scores: _scores, ...startup } = row;
      return { ...startup, score: scores[0]?.total ?? null, score_category: scores[0]?.category ?? null };
    });
    return response({ items, total: count ?? 0, limit, offset });
  }


  if (req.method === "GET" && path === "/api/research-reports") {
    const staleCutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { error: staleRunsError } = await admin
      .from("startup_research_reports")
      .update({
        status: "failed",
        error_summary: "This report exceeded the server execution window before a result was saved. Retry the source signal.",
        updated_at: new Date().toISOString(),
      })
      .eq("status", "running")
      .lt("created_at", staleCutoff);
    if (staleRunsError) console.error("Stale research report cleanup failed:", staleRunsError.message);

    const limit = safeInteger(url.searchParams.get("limit"), 50, 1, 100);
    const { data, error } = await admin
      .from("startup_research_reports")
      .select("id,source_item_id,startup_id,company_name,status,model,created_at,updated_at")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) {
      console.error("Research report list failed:", error.message);
      return response({ detail: "Unable to load saved research reports." }, 503);
    }
    return response({ items: data ?? [], total: (data ?? []).length });
  }

  const researchReportMatch = path.match(/^\/api\/research-reports\/([0-9a-f-]{36})$/i);
  if (req.method === "GET" && researchReportMatch) {
    const { data, error } = await admin
      .from("startup_research_reports")
      .select("id,source_item_id,startup_id,company_name,status,model,report,citations,source_context,error_summary,created_at,updated_at")
      .eq("id", researchReportMatch[1])
      .maybeSingle();
    if (error) {
      console.error("Research report detail failed:", error.message);
      return response({ detail: "Unable to load saved research report." }, 503);
    }
    if (!data) return response({ detail: "Research report not found." }, 404);
    return response({
      ...data,
      note: "Saved AI-assisted diligence draft. Review all material claims before relying on them or promoting the company."
    });
  }

  const collectionRoutes: Record<string, { table: string; order: string }> = {
    "/api/discovery-queue": { table: "discovery_queue", order: "discovered_at" },
    "/api/evidence": { table: "evidence", order: "retrieved_at" },
    "/api/market-trends": { table: "market_trends", order: "created_at" },
    "/api/investment-research": { table: "investment_research", order: "created_at" },
    "/api/graveyard": { table: "startup_graveyard", order: "recorded_at" },
    "/api/sources": { table: "sources", order: "created_at" },
    "/api/operating-manual": { table: "operating_manual_rules", order: "priority" },
    "/api/source-items": { table: "source_items", order: "discovered_at" },
  };

  if (req.method === "GET" && collectionRoutes[path]) {
    const config = collectionRoutes[path];
    const { data, error } = await admin
      .from(config.table)
      .select("*")
      .order(config.order, { ascending: config.table === "operating_manual_rules" })
      .limit(100);
    if (error) {
      console.error("Collection query failed:", config.table, error.message);
      return response({ detail: `Unable to load ${config.table.replaceAll("_", " ")}.` }, 503);
    }
    return response({ items: data ?? [], total: (data ?? []).length });
  }

  if (req.method === "POST" && path === "/api/discovery-queue") {
    if (auth.member.role !== "admin") return response({ detail: "Administrator access is required." }, 403);
    let payload: Record<string, unknown>;
    try {
      payload = await req.json();
    } catch {
      return response({ detail: "Request body must be valid JSON." }, 400);
    }
    const companyName = typeof payload.company_name === "string" ? payload.company_name.trim() : "";
    if (!companyName || companyName.length > 200) {
      return response({ detail: "A company name between 1 and 200 characters is required." }, 422);
    }
    const { data, error } = await admin.from("discovery_queue").insert({
      company_name: companyName,
      discovery_url: typeof payload.discovery_url === "string" ? payload.discovery_url : null,
      discovery_source: typeof payload.discovery_source === "string" ? payload.discovery_source : null,
      discovery_signal: typeof payload.discovery_signal === "string" ? payload.discovery_signal : null,
      sector_hypothesis: typeof payload.sector_hypothesis === "string" ? payload.sector_hypothesis : null,
      stage_hypothesis: typeof payload.stage_hypothesis === "string" ? payload.stage_hypothesis : null,
      verification_status: typeof payload.verification_status === "string" ? payload.verification_status : "Unverified",
      verification_notes: typeof payload.verification_notes === "string" ? payload.verification_notes : null,
    }).select("*").single();
    if (error) {
      console.error("Discovery queue insert failed:", error.message);
      return response({ detail: "Unable to add this lead to the queue." }, 400);
    }
    return response({ item: data, created_by: auth.member.email }, 201);
  }

  const startupIdMatch = path.match(/^\/api\/startups\/([0-9a-f-]{36})$/i);
  if (req.method === "GET" && startupIdMatch) {
    const { data, error } = await admin.from("startups")
      .select("*,founders(*),evidence(*),startup_scores(*)")
      .eq("id", startupIdMatch[1])
      .maybeSingle();
    if (error) return response({ detail: "Unable to load startup profile." }, 503);
    if (!data) return response({ detail: "Startup not found." }, 404);
    return response({
      startup: (({ founders: _f, evidence: _e, startup_scores: _s, ...startup }) => startup)(data),
      founders: data.founders ?? [],
      evidence: data.evidence ?? [],
      scores: (data.startup_scores ?? []).sort((a: { scored_at: string }, b: { scored_at: string }) => b.scored_at.localeCompare(a.scored_at)),
    });
  }

  if (req.method === "POST" && path === "/api/startups") {
    if (auth.member.role !== "admin") return response({ detail: "Administrator access is required." }, 403);
    let payload: Record<string, unknown>;
    try {
      payload = await req.json();
    } catch {
      return response({ detail: "Request body must be valid JSON." }, 400);
    }
    const name = typeof payload.name === "string" ? payload.name.trim() : "";
    if (!name || name.length > 200) return response({ detail: "A company name between 1 and 200 characters is required." }, 422);
    const mandate = typeof payload.mandate_fit === "string" ? payload.mandate_fit : "Unclear";
    if (!["Core AI", "AI-Adjacent", "Outside Mandate", "Unclear"].includes(mandate)) {
      return response({ detail: "Invalid mandate_fit value." }, 422);
    }
    const { data, error } = await admin.from("startups").insert({
      name,
      website: typeof payload.website === "string" ? payload.website : null,
      description: typeof payload.description === "string" ? payload.description : null,
      sector: typeof payload.sector === "string" ? payload.sector : null,
      sub_sector: typeof payload.sub_sector === "string" ? payload.sub_sector : null,
      stage: typeof payload.stage === "string" ? payload.stage : null,
      headquarters: typeof payload.headquarters === "string" ? payload.headquarters : null,
      mandate_fit: mandate,
    }).select("*").single();
    if (error) {
      console.error("Startup insert failed:", error.message);
      return response({ detail: "Unable to create startup. Check for duplicates or invalid data." }, 400);
    }
    return response({ startup: data, created_by: auth.member.email }, 201);
  }

  return response({ detail: "Route not found." }, 404);
});

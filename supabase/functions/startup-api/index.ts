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
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-workspace-id",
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

async function hashPublicClient(req: Request): Promise<string> {
  const forwarded = req.headers.get("cf-connecting-ip")
    ?? req.headers.get("x-real-ip")
    ?? req.headers.get("x-forwarded-for")?.split(",")[0]
    ?? "unknown";
  const material = forwarded.trim() || "unknown";
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(material + "|" + SERVICE_ROLE_KEY),
  );
  return Array.from(new Uint8Array(digest)).map((value) => value.toString(16).padStart(2, "0")).join("");
}

async function checkPublicActionQuota(req: Request, action: "research" | "lead" | "decision", clientLimit: number, globalLimit: number) {
  const clientHash = await hashPublicClient(req);
  return await admin.rpc("consume_public_action_quota", {
    p_client_hash: clientHash,
    p_action: action,
    p_client_limit: clientLimit,
    p_global_limit: globalLimit,
  });
}

async function hashWorkspaceActor(req: Request): Promise<string | null> {
  const workspaceId = req.headers.get("x-workspace-id") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(workspaceId)) return null;
  const forwarded = req.headers.get("cf-connecting-ip")
    ?? req.headers.get("x-real-ip")
    ?? req.headers.get("x-forwarded-for")?.split(",")[0]
    ?? "unknown";
  const material = (forwarded.trim() || "unknown") + "|" + workspaceId + "|" + SERVICE_ROLE_KEY;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(material));
  return Array.from(new Uint8Array(digest)).map((value) => value.toString(16).padStart(2, "0")).join("");
}

function safeInteger(value: string | null, fallback: number, min: number, max: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

type PublicStartupRow = Record<string, unknown> & { id: string };

async function addPublicScoreReadiness(rows: PublicStartupRow[]) {
  const ids = rows.map((row) => row.id).filter(Boolean);
  if (ids.length === 0) return { items: rows, error: null };

  const { data, error } = await admin
    .from("startup_scores")
    .select("startup_id,total,evidence_complete,scored_at")
    .in("startup_id", ids)
    .order("scored_at", { ascending: false });

  if (error) return { items: [], error };

  const latestByStartup = new Map<string, Record<string, unknown>>();
  for (const score of data ?? []) {
    const id = String(score.startup_id ?? "");
    if (id && !latestByStartup.has(id)) latestByStartup.set(id, score as Record<string, unknown>);
  }

  return {
    items: rows.map((row) => {
      const latest = latestByStartup.get(row.id);
      const evidenceComplete = latest?.evidence_complete === true;
      return {
        ...row,
        score_status: !latest ? "Not scored yet" : evidenceComplete ? "Evidence complete" : "Evidence incomplete",
        public_score: evidenceComplete ? Number(latest?.total ?? 0) : null,
        score_updated_at: latest?.scored_at ?? null,
      };
    }),
    error: null,
  };
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const url = new URL(req.url);
  const path = url.pathname.split("/startup-api").pop() || "/";

  // Public recruiter demo: explicitly whitelisted, read-only projections.
  // These routes run before workspace authentication. Never return raw table
  // rows, internal IDs, member details, error summaries or operational data.
  if (path.startsWith("/api/public/")) {
    if (req.method !== "GET") return response({ detail: "The public demo is read-only." }, 405);

    if (path === "/api/public/overview") {
      const [all, publicSignals, completedReports, consumerAi, incompleteScores, startupRows, signalRows] = await Promise.all([
        admin.from("startups").select("id", { count: "exact", head: true }),
        admin.from("source_items").select("id", { count: "exact", head: true }),
        admin.from("startup_research_reports").select("id", { count: "exact", head: true }).eq("status", "completed"),
        admin.from("startups").select("id", { count: "exact", head: true }).eq("ai_category", "Consumer AI"),
        admin.from("startup_scores").select("id", { count: "exact", head: true }).eq("evidence_complete", false),
        admin.from("startups")
          .select("id,name,website,description,sector,sub_sector,ai_category,ai_nativity,funding_total_reported_usd,funding_investors_reported,funding_source_url,funding_source_date,funding_data_confidence,funding_data_note,funding_round_amount_reported,funding_round_currency,funding_round_type,stage,headquarters,mandate_fit,research_confidence,status,created_at")
          .order("created_at", { ascending: false })
          .limit(5),
        admin.from("source_items")
          .select("id,source_name,article_title,article_url,article_snippet,published_at,discovered_at")
          .order("published_at", { ascending: false, nullsFirst: false })
          .limit(5),
      ]);
      const failed = [all, publicSignals, completedReports, consumerAi, incompleteScores, startupRows, signalRows].find((r) => r.error)?.error;
      if (failed) {
        console.error("Public overview query failed:", failed.message);
        return response({ detail: "Unable to load the public research overview." }, 503);
      }
      const enriched = await addPublicScoreReadiness((startupRows.data ?? []) as PublicStartupRow[]);
      if (enriched.error) {
        console.error("Public score-readiness query failed:", enriched.error.message);
        return response({ detail: "Unable to load company screening status." }, 503);
      }
      return response({
        summary: {
          startup_count: all.count ?? 0,
          public_signal_count: publicSignals.count ?? 0,
          completed_report_count: completedReports.count ?? 0,
          consumer_ai_count: consumerAi.count ?? 0,
          incomplete_score_count: incompleteScores.count ?? 0,
          data_status: "connected",
        },
        startups: enriched.items,
        signals: signalRows.data ?? [],
      });
    }

    const publicStartupMatch = path.match(/^\/api\/public\/startups\/([0-9a-f-]{36})$/i);
    if (publicStartupMatch) {
      const startupId = publicStartupMatch[1];
      const [startupResult, evidenceResult] = await Promise.all([
        admin.from("startups")
          .select("id,name,website,description,sector,sub_sector,ai_category,ai_nativity,funding_total_reported_usd,funding_investors_reported,funding_source_url,funding_source_date,funding_data_confidence,funding_data_note,funding_round_amount_reported,funding_round_currency,funding_round_type,stage,headquarters,mandate_fit,research_confidence,status,created_at,founded_year,founder_background,product_and_problem,target_customer,business_model,distribution_strategy,traction_signals,competitors,why_interesting,investment_thesis,key_risks,key_investment_risks,next_milestone,evidence_count,evidence_quality,last_researched,last_verified")
          .eq("id", startupId)
          .maybeSingle(),
        admin.from("evidence")
          .select("claim,source_url,source_type,company_reported,retrieved_at,confidence")
          .eq("startup_id", startupId)
          .order("retrieved_at", { ascending: false })
          .limit(25),
      ]);
      if (startupResult.error || evidenceResult.error) {
        console.error("Public startup detail query failed:", startupResult.error?.message ?? evidenceResult.error?.message);
        return response({ detail: "Unable to load this company profile." }, 503);
      }
      if (!startupResult.data) return response({ detail: "Company profile not found." }, 404);
      const enriched = await addPublicScoreReadiness([startupResult.data as PublicStartupRow]);
      if (enriched.error) return response({ detail: "Unable to load company screening status." }, 503);
      return response({
        ...enriched.items[0],
        evidence: evidenceResult.data ?? [],
        read_only: true,
      });
    }

    if (path === "/api/public/startups") {
      const limit = safeInteger(url.searchParams.get("limit"), 50, 1, 500);
      const offset = safeInteger(url.searchParams.get("offset"), 0, 0, 1_000_000);
      const q = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
      let query = admin.from("startups").select(
        "id,name,website,description,sector,sub_sector,ai_category,ai_nativity,funding_total_reported_usd,funding_investors_reported,funding_source_url,funding_source_date,funding_data_confidence,funding_data_note,funding_round_amount_reported,funding_round_currency,funding_round_type,stage,headquarters,mandate_fit,research_confidence,status,created_at,founded_year,evidence_count,evidence_quality,last_researched,last_verified",
        { count: "exact" },
      );
      if (q) query = query.ilike("name", `%${q}%`);
      const { data, error, count } = await query
        .order("created_at", { ascending: false })
        .range(offset, offset + limit - 1);
      if (error) {
        console.error("Public startup list failed:", error.message);
        return response({ detail: "Unable to load public startup records." }, 503);
      }
      const enriched = await addPublicScoreReadiness((data ?? []) as PublicStartupRow[]);
      if (enriched.error) {
        console.error("Public score-readiness query failed:", enriched.error.message);
        return response({ detail: "Unable to load company screening status." }, 503);
      }
      return response({ items: enriched.items, total: count ?? 0, limit, offset, read_only: true });
    }

    if (path === "/api/public/source-items") {
      const limit = safeInteger(url.searchParams.get("limit"), 200, 1, 250);
      const { data, error, count } = await admin.from("source_items")
        .select("id,source_name,source_type,article_title,article_url,article_snippet,published_at,discovered_at,status,company_mentions,article_classification,company_extraction_status,company_extracted_at,company_extraction_error,company_extraction_summary", { count: "exact" })
        .order("discovered_at", { ascending: false })
        .limit(limit);
      if (error) {
        console.error("Public signal list failed:", error.message);
        return response({ detail: "Unable to load public signals." }, 503);
      }
      return response({ items: data ?? [], total: count ?? 0, read_only: true });
    }

    if (path === "/api/public/research-reports") {
      const limit = safeInteger(url.searchParams.get("limit"), 50, 1, 500);
      const { data, error, count } = await admin.from("startup_research_reports")
        .select("id,company_name,status,report,citations,created_at", { count: "exact" })
        .eq("status", "completed")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) {
        console.error("Public research report list failed:", error.message);
        return response({ detail: "Unable to load published research reports." }, 503);
      }
      const items = (data ?? []).map((item) => {
        const report = item.report && typeof item.report === "object"
          ? item.report as Record<string, unknown>
          : {};
        return {
          id: item.id,
          company_name: item.company_name || report.company_name || "Company research",
          status: "completed",
          created_at: item.created_at,
          citation_count: Array.isArray(item.citations) ? item.citations.length : 0,
        };
      });
      return response({ items, total: count ?? 0, read_only: true });
    }

    const publicReportMatch = path.match(/^\/api\/public\/research-reports\/([0-9a-f-]{36})$/i);
    if (publicReportMatch) {
      const { data, error } = await admin.from("startup_research_reports")
        .select("id,company_name,status,report,citations,source_context,created_at")
        .eq("id", publicReportMatch[1])
        .eq("status", "completed")
        .maybeSingle();
      if (error) {
        console.error("Public research report detail failed:", error.message);
        return response({ detail: "Unable to load this published research report." }, 503);
      }
      if (!data) return response({ detail: "Completed research report not found." }, 404);
      const context = data.source_context && typeof data.source_context === "object"
        ? data.source_context as Record<string, unknown>
        : {};
      const report = data.report && typeof data.report === "object"
        ? data.report as Record<string, unknown>
        : {};
      return response({
        id: data.id,
        company_name: data.company_name || report.company_name || "Company research",
        status: "completed",
        report,
        citations: data.citations,
        source_context: {
          publisher: context.publisher ?? null,
          article_title: context.article_title ?? null,
          article_url: context.article_url ?? null,
          published_at: context.published_at ?? null,
          discovered_at: context.discovered_at ?? null,
        },
        created_at: data.created_at,
        note: "Public preview of a completed AI-assisted screening report. Verify material claims against the cited sources before relying on them.",
        read_only: true,
      });
    }

    return response({ detail: "Public route not found." }, 404);
  }

  // Unified recruiter workspace: the full research surface is public to browse.
  // Every endpoint below uses an explicit column projection. Authenticated owner
  // writes and destructive operations remain behind requireMember further down.
  if (req.method === "GET" && path === "/health") {
    const { error } = await admin.from("startups").select("id", { head: true, count: "exact" });
    return error ? response({ status: "error" }, 503) : response({ status: "ok", database: "connected" });
  }

  if (req.method === "GET" && path === "/api/dashboard/summary") {
    const [all, publicSignals, completedReports, totalReports, evidenceToVerify, queue, consumerAi, incompleteScores] = await Promise.all([
      admin.from("startups").select("id", { count: "exact", head: true }),
      admin.from("source_items").select("id", { count: "exact", head: true }),
      admin.from("startup_research_reports").select("id", { count: "exact", head: true }).eq("status", "completed"),
      admin.from("startup_research_reports").select("id", { count: "exact", head: true }),
      admin.from("evidence").select("id", { count: "exact", head: true }).eq("confidence", "Unverified"),
      admin.from("discovery_queue").select("id", { count: "exact", head: true }).eq("status", "Queued"),
      admin.from("startups").select("id", { count: "exact", head: true }).eq("ai_category", "Consumer AI"),
      admin.from("startup_scores").select("id", { count: "exact", head: true }).eq("evidence_complete", false),
    ]);
    const failed = [all, publicSignals, completedReports, totalReports, evidenceToVerify, queue, consumerAi, incompleteScores].find((item) => item.error)?.error;
    if (failed) {
      console.error("Public workspace summary failed:", failed.message);
      return response({ detail: "Unable to load the workspace summary." }, 503);
    }
    return response({
      startup_count: all.count ?? 0,
      public_signal_count: publicSignals.count ?? 0,
      completed_report_count: completedReports.count ?? 0,
      total_report_count: totalReports.count ?? 0,
      evidence_review_count: evidenceToVerify.count ?? 0,
      queue_count: queue.count ?? 0,
      consumer_ai_count: consumerAi.count ?? 0,
      incomplete_score_count: incompleteScores.count ?? 0,
      data_status: "connected",
      access_mode: "public_interactive",
    });
  }

  if (req.method === "GET" && path === "/api/startups") {
    const limit = safeInteger(url.searchParams.get("limit"), 50, 1, 100);
    const offset = safeInteger(url.searchParams.get("offset"), 0, 0, 1_000_000);
    const q = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
    let query = admin.from("startups").select(
      "id,name,website,description,sector,sub_sector,ai_category,ai_nativity,funding_total_reported_usd,funding_investors_reported,funding_source_url,funding_source_date,funding_data_confidence,funding_data_note,funding_round_amount_reported,funding_round_currency,funding_round_type,stage,headquarters,mandate_fit,research_confidence,status,created_at,founded_year,founder_background,product_and_problem,target_customer,business_model,distribution_strategy,traction_signals,competitors,why_interesting,investment_thesis,key_risks,key_investment_risks,next_milestone,evidence_count,evidence_quality,last_researched,last_verified,startup_scores(total,category,evidence_complete,scored_at)",
      { count: "exact" },
    );
    if (q) query = query.ilike("name", `%${q}%`);
    const { data, error, count } = await query
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) {
      console.error("Public startup list failed:", error.message);
      return response({ detail: "Unable to load startup records." }, 503);
    }
    const items = (data ?? []).map((row: Record<string, unknown>) => {
      const scores = (row.startup_scores as Array<{ total: number | null; category: string | null; evidence_complete: boolean; scored_at: string }> ?? [])
        .sort((a, b) => b.scored_at.localeCompare(a.scored_at));
      const latest = scores[0];
      const { startup_scores: _scores, ...startup } = row;
      return {
        ...startup,
        score: latest?.evidence_complete ? latest.total : null,
        score_category: latest?.evidence_complete ? latest.category : null,
        score_status: !latest ? "Not scored yet" : latest.evidence_complete ? "Evidence complete" : "Evidence incomplete",
      };
    });
    return response({ items, total: count ?? 0, limit, offset, read_only: false });
  }

  const publicStartupIdMatch = path.match(/^\/api\/startups\/([0-9a-f-]{36})$/i);
  if (req.method === "GET" && publicStartupIdMatch) {
    const startupId = publicStartupIdMatch[1];
    const [startupResult, founderResult, evidenceResult, scoresResult] = await Promise.all([
      admin.from("startups")
        .select("id,name,website,description,sector,sub_sector,ai_category,ai_nativity,funding_total_reported_usd,funding_investors_reported,funding_source_url,funding_source_date,funding_data_confidence,funding_data_note,funding_round_amount_reported,funding_round_currency,funding_round_type,stage,headquarters,mandate_fit,research_confidence,status,created_at,updated_at,founded_year,founder_background,product_and_problem,target_customer,business_model,distribution_strategy,traction_signals,competitors,why_interesting,investment_thesis,key_risks,key_investment_risks,next_milestone,funding_stage_verified,research_stage,score_breakdown_text,evidence_count,evidence_quality,last_researched,last_verified")
        .eq("id", startupId).maybeSingle(),
      admin.from("founders").select("id,name,role,profile_url,public_email,contact_url,contact_source_url,contact_confidence,contact_verified_at").eq("startup_id", startupId),
      admin.from("evidence").select("id,claim,source_url,source_type,company_reported,retrieved_at,confidence,notes").eq("startup_id", startupId).order("retrieved_at", { ascending: false }).limit(50),
      admin.from("startup_scores").select("id,total,category,breakdown,evidence_complete,scored_at").eq("startup_id", startupId).order("scored_at", { ascending: false }).limit(10),
    ]);
    const failed = [startupResult, founderResult, evidenceResult, scoresResult].find((item) => item.error)?.error;
    if (failed) {
      console.error("Public startup profile failed:", failed.message);
      return response({ detail: "Unable to load this company profile." }, 503);
    }
    if (!startupResult.data) return response({ detail: "Startup not found." }, 404);
    const scores = (scoresResult.data ?? []).map((item) => ({
      ...item,
      total: item.evidence_complete ? item.total : null,
      category: item.evidence_complete ? item.category : null,
    }));
    const latest = scores[0];
    return response({
      startup: {
        ...startupResult.data,
        score: latest?.total ?? null,
        score_status: !latest ? "Not scored yet" : latest.evidence_complete ? "Evidence complete" : "Evidence incomplete",
      },
      founders: founderResult.data ?? [],
      evidence: evidenceResult.data ?? [],
      scores,
      read_only: true,
    });
  }

  if (req.method === "GET" && path === "/api/source-items") {
    const limit = safeInteger(url.searchParams.get("limit"), 200, 1, 250);
    const { data, error, count } = await admin.from("source_items")
      .select("id,source_name,source_type,article_title,article_url,article_snippet,published_at,discovered_at,status,company_mentions,article_classification,company_extraction_status,company_extracted_at,company_extraction_error,company_extraction_summary", { count: "exact" })
      .order("discovered_at", { ascending: false })
      .limit(limit);
    if (error) return response({ detail: "Unable to load public signals." }, 503);
    return response({ items: data ?? [], total: count ?? 0 });
  }

  if (req.method === "GET" && path === "/api/research-reports") {
    const limit = safeInteger(url.searchParams.get("limit"), 50, 1, 100);
    const { data, error, count } = await admin.from("startup_research_reports")
      .select("id,source_item_id,startup_id,company_name,status,report,source_context,created_at")
      .in("status", ["completed", "running", "failed"])
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) {
      console.error("Published research report list failed:", error.message);
      return response({ detail: "Unable to load published research reports." }, 503);
    }
    const items = (data ?? []).map((item) => {
      const report = item.report && typeof item.report === "object"
        ? item.report as Record<string, unknown>
        : {};
      const context = item.source_context && typeof item.source_context === "object"
        ? item.source_context as Record<string, unknown>
        : {};
      const humanReviewed = item.status === "completed" && (
        report.human_reviewed === true
        || report.analyst_reviewed === true
        || context.review_status === "human_reviewed"
      );
      return {
        id: item.id,
        source_item_id: item.source_item_id,
        startup_id: item.startup_id,
        company_name: item.company_name || report.company_name || "Company research",
        status: item.status,
        created_at: item.created_at,
        human_reviewed: humanReviewed,
        preview: humanReviewed ? {
          one_liner: report.one_liner ?? null,
          recommendation: report.recommendation ?? null,
          decision_reason: report.decision_reason ?? null,
          why_now: report.why_now ?? null,
          biggest_risk: report.biggest_risk ?? null,
          total_score: report.total_score ?? null,
          confidence: report.confidence ?? null,
        } : null,
      };
    });
    return response({ items, total: count ?? 0 });
  }

  const publicResearchReportMatch = path.match(/^\/api\/research-reports\/([0-9a-f-]{36})$/i);
  if (req.method === "GET" && publicResearchReportMatch) {
    const { data, error } = await admin.from("startup_research_reports")
      .select("id,source_item_id,startup_id,company_name,status,model,report,citations,source_context,created_at,updated_at")
      .eq("id", publicResearchReportMatch[1])
      .maybeSingle();
    if (error) return response({ detail: "Unable to load this research report." }, 503);
    if (!data) return response({ detail: "Research report not found." }, 404);
    if (data.status !== "completed") {
      return response({
        id: data.id,
        company_name: data.company_name,
        status: data.status,
        error_summary: data.status === "failed" ? "This research attempt did not complete. Retry the source signal." : null,
        created_at: data.created_at,
      });
    }
    return response({
      ...data,
      note: "Live-web, AI-assisted first-pass VC screening draft. Verify material claims against the cited sources before relying on them.",
    });
  }

  const publicCollections: Record<string, { table: string; select: string; order: string; ascending?: boolean }> = {
    "/api/discovery-queue": {
      table: "discovery_queue",
      select: "id,company_name,discovery_url,discovery_source,status,discovered_at,discovery_signal,sector_hypothesis,stage_hypothesis,ai_category,ai_nativity,verification_status,verification_notes,canonical_startup_record_id,promoted_to_radar",
      order: "discovered_at",
    },
    "/api/evidence": {
      table: "evidence",
      select: "id,startup_id,claim,source_url,source_type,company_reported,retrieved_at,confidence,notes",
      order: "retrieved_at",
    },
    "/api/market-trends": {
      table: "market_trends",
      select: "id,title,sector,geography,trend_summary,market_implication,signal_strength,source_id,source_url,observed_at,created_at,consumer_behaviour_signal,supporting_evidence,potential_startup_opportunities,existing_startup_implications,counterarguments_unknowns,confidence",
      order: "created_at",
    },
    "/api/investment-research": {
      table: "investment_research",
      select: "id,startup_id,title,research_type,investment_thesis,key_risks,recommendation,status,created_at,updated_at,company_or_opportunity,market_and_market_size,why_now,product_and_customer_insight,business_model_and_distribution,competitive_landscape,relevant_failure_comparisons,bull_case,bear_case_and_risks,key_diligence_questions,evidence_urls",
      order: "created_at",
    },
    "/api/graveyard": {
      table: "startup_graveyard",
      select: "id,startup_id,company_name,website,closure_status,reason,shutdown_date,last_known_stage,total_funding,peak_investors,screening_rule,notes,evidence_urls,recorded_at,founded_year,shutdown_or_pivot_year,outcome,original_product,target_customer,business_model,documented_failure_factors,analytical_hypotheses,market_and_competitive_context,lessons_for_founders_and_investors,evidence_confidence,last_researched,sector",
      order: "recorded_at",
    },
    "/api/sources": {
      table: "sources",
      select: "id,name,source_type,base_url,reliability_notes,active,created_at,coverage_and_use,access_method,reliability_tier,refresh_cadence,limitations_notes,last_checked",
      order: "created_at",
    },
    "/api/operating-manual": {
      table: "operating_manual_rules",
      select: "id,section,rule_title,rule_text,priority,status,effective_from,updated_at,version",
      order: "priority",
      ascending: true,
    },
  };

  if (req.method === "GET" && publicCollections[path]) {
    const config = publicCollections[path];
    const { data, error } = await admin.from(config.table)
      .select(config.select)
      .order(config.order, { ascending: config.ascending ?? false })
      .limit(150);
    if (error) {
      console.error("Public workspace collection failed:", config.table, error.message);
      return response({ detail: "Unable to load this workspace module." }, 503);
    }
    return response({ items: data ?? [], total: (data ?? []).length, read_only: true });
  }

  if (req.method === "POST" && path === "/api/discovery-queue") {
    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return response({ detail: "Send a valid JSON request body." }, 400);
    }
    const companyName = typeof body.company_name === "string" ? body.company_name.trim() : "";
    const discoveryUrl = typeof body.discovery_url === "string" ? body.discovery_url.trim() : "";
    if (!companyName || companyName.length > 200) return response({ detail: "A company name between 1 and 200 characters is required." }, 422);
    if (discoveryUrl && !/^https?:\/\//i.test(discoveryUrl)) return response({ detail: "Discovery URL must be an HTTP or HTTPS link." }, 422);
    let quota;
    try {
      quota = await checkPublicActionQuota(req, "lead", 10, 100);
    } catch {
      return response({ detail: "Unable to verify public lead-creation usage." }, 503);
    }
    if (quota.error) return response({ detail: "Public lead creation is temporarily unavailable." }, 503);
    const quotaRow = Array.isArray(quota.data) ? quota.data[0] : null;
    if (!quotaRow?.allowed) return response({ detail: "The public lead-creation limit has been reached for today. Try again tomorrow." }, 429);

    const validAICategories = ["Consumer AI","Climate AI","Enterprise AI","Healthcare AI","Fintech AI","Voice AI","Developer Tools","AI Infrastructure","AI Research & Models","Media & Creativity AI","Marketing AI","Sales AI","Productivity AI","Other AI","AI Data & Evaluation","Industry AI","Conversational AI","HR AI","IT Operations AI","Logistics AI","Research AI","Quantum AI","Edge AI","Commerce AI","Customer Intelligence AI","Workforce AI","Unclear","Not AI"];
    const validAINativities = ["AI-native","AI-enabled","AI-adjacent","Unclear","Not AI"];
    const requestedCategory = typeof body.ai_category === "string" ? body.ai_category : "";
    const requestedNativity = typeof body.ai_nativity === "string" ? body.ai_nativity : "";
    if (requestedCategory && !validAICategories.includes(requestedCategory)) return response({ detail: "Invalid AI category." }, 422);
    if (requestedNativity && !validAINativities.includes(requestedNativity)) return response({ detail: "Invalid AI nativity." }, 422);
    const { data, error } = await admin.from("discovery_queue").insert({
      company_name: companyName,
      discovery_url: discoveryUrl || null,
      discovery_source: typeof body.discovery_source === "string" ? body.discovery_source.slice(0, 200) : null,
      discovery_signal: typeof body.discovery_signal === "string" ? body.discovery_signal.slice(0, 4000) : null,
      ai_category: requestedCategory || null,
      ai_nativity: requestedNativity || null,
      verification_status: "Unverified",
      status: "Queued",
    }).select("id,company_name,discovery_url,discovery_source,status,discovered_at,discovery_signal,sector_hypothesis,stage_hypothesis,ai_category,ai_nativity,verification_status,verification_notes,canonical_startup_record_id,promoted_to_radar").single();
    if (error || !data) {
      console.error("Public discovery lead insert failed:", error?.message);
      return response({ detail: "Unable to add this lead to the discovery queue." }, 400);
    }
    return response({ item: data }, 201);
  }

  // Partner shortlist is personal to this browser workspace. Recruiters and
  // the owner use the same product, but anonymous visitors do not overwrite
  // another person's recommendations.
  if (req.method === "GET" && path === "/api/startup-decisions") {
    const actorHash = await hashWorkspaceActor(req);
    if (!actorHash) return response({ detail: "A workspace ID is required. Refresh the page and try again." }, 400);
    const { data, error } = await admin.from("startup_decisions")
      .select("id,startup_id,decision,rationale,created_at,updated_at,startups(id,name,website,sector,stage,headquarters,mandate_fit,research_confidence)")
      .eq("actor_hash", actorHash)
      .order("updated_at", { ascending: false })
      .limit(100);
    if (error) {
      console.error("Partner shortlist lookup failed:", error.message);
      return response({ detail: "Unable to load this workspace's partner shortlist." }, 503);
    }
    return response({ items: data ?? [], total: data?.length ?? 0 });
  }

  if (req.method === "POST" && path === "/api/startup-decisions") {
    let body: Record<string, unknown>;
    try { body = await req.json(); }
    catch { return response({ detail: "Send a valid JSON request body." }, 400); }

    const startupId = String(body.startup_id ?? "");
    const decision = String(body.decision ?? "");
    const rationale = typeof body.rationale === "string" ? body.rationale.trim().slice(0, 1200) : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(startupId)) {
      return response({ detail: "A valid company profile is required." }, 422);
    }
    if (!["watchlist", "recommended_for_diligence", "passed", "removed"].includes(decision)) {
      return response({ detail: "Choose Watchlist, Recommend for partner review, Pass or Remove." }, 422);
    }
    const actorHash = await hashWorkspaceActor(req);
    if (!actorHash) return response({ detail: "A workspace ID is required. Refresh the page and try again." }, 400);

    let quota;
    try { quota = await checkPublicActionQuota(req, "decision", 25, 500); }
    catch { return response({ detail: "Unable to verify shortlist update usage." }, 503); }
    if (quota.error) return response({ detail: "Shortlist updates are temporarily unavailable." }, 503);
    const quotaRow = Array.isArray(quota.data) ? quota.data[0] : null;
    if (!quotaRow?.allowed) return response({ detail: "This browser or the public workspace has reached today's shortlist update limit." }, 429);

    if (decision === "removed") {
      const { error } = await admin.from("startup_decisions")
        .delete().eq("startup_id", startupId).eq("actor_hash", actorHash);
      if (error) return response({ detail: "Unable to remove this company from the shortlist." }, 400);
      return response({ removed: true, startup_id: startupId });
    }

    const { data, error } = await admin.from("startup_decisions").upsert({
      startup_id: startupId,
      actor_hash: actorHash,
      decision,
      rationale: rationale || null,
      updated_at: new Date().toISOString(),
    }, { onConflict: "startup_id,actor_hash" })
      .select("id,startup_id,decision,rationale,created_at,updated_at")
      .single();
    if (error || !data) {
      console.error("Partner shortlist update failed:", error?.message);
      return response({ detail: "Unable to save this shortlist decision." }, 400);
    }
    return response({ item: data }, 200);
  }

  const auth = await requireMember(req);
  if ("error" in auth) return auth.error ?? response({ detail: "Unable to verify workspace access." }, 500);

  if (req.method === "POST" && path === "/api/manual-analyst-reports") {
    if (!["admin", "researcher"].includes(auth.member.role)) {
      return response({ detail: "Researcher or administrator access is required to publish an analyst-reviewed report." }, 403);
    }
    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return response({ detail: "Send a valid JSON request body." }, 400);
    }

    const startupId = typeof body.startup_id === "string" ? body.startup_id : "";
    const reportInput = body.report && typeof body.report === "object" && !Array.isArray(body.report)
      ? body.report as Record<string, unknown>
      : {};
    const citationsInput = Array.isArray(body.citations) ? body.citations : [];
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(startupId)) {
      return response({ detail: "A valid company profile is required." }, 422);
    }
    if (reportInput.report_type !== "manual_analyst_report" || reportInput.sources_reviewed !== true) {
      return response({ detail: "Complete the analyst review and confirm that the sources have been checked before publishing." }, 422);
    }
    const { data: company, error: companyError } = await admin.from("startups")
      .select("id,name")
      .eq("id", startupId)
      .maybeSingle();
    if (companyError || !company) {
      return response({ detail: "The selected company could not be found." }, 404);
    }

    const weights = [
      { key: "team", label: "Team", weight: 25 },
      { key: "problem_market", label: "Problem and market", weight: 20 },
      { key: "product", label: "Product", weight: 20 },
      { key: "traction", label: "Traction", weight: 15 },
      { key: "defensibility", label: "Defensibility", weight: 10 },
      { key: "timing", label: "Timing", weight: 10 },
    ];
    const submittedScores = Array.isArray(reportInput.score_breakdown) ? reportInput.score_breakdown : [];
    const scoreByKey = new Map<string, Record<string, unknown>>();
    for (const entry of submittedScores) {
      if (entry && typeof entry === "object") {
        const item = entry as Record<string, unknown>;
        scoreByKey.set(String(item.key ?? ""), item);
      }
    }

    let missingEvidencePoints = 0;
    let hasMissingScore = false;
    let totalScore = 0;
    const scoreBreakdown = weights.map((criterion) => {
      const submitted = scoreByKey.get(criterion.key) ?? {};
      const evidenceNote = typeof submitted.evidence_note === "string" ? submitted.evidence_note.trim().slice(0, 2000) : "";
      const sourceUrl = typeof submitted.source_url === "string" && /^https?:\/\//i.test(submitted.source_url.trim())
        ? submitted.source_url.trim().slice(0, 2000)
        : "";
      const rawScore = submitted.score;
      const score = typeof rawScore === "number" && Number.isFinite(rawScore)
        ? rawScore
        : typeof rawScore === "string" && rawScore.trim() !== "" && Number.isFinite(Number(rawScore))
          ? Number(rawScore)
          : null;
      if (!evidenceNote || !sourceUrl) missingEvidencePoints += criterion.weight;
      if (score === null) hasMissingScore = true;
      if (score !== null && (score < 0 || score > criterion.weight)) {
        return { ...criterion, score: null, evidence_note: evidenceNote || null, source_url: sourceUrl || null, source_date: null, source_status: "Unverified", evidence_present: Boolean(evidenceNote && sourceUrl) };
      }
      if (score !== null) totalScore += score;
      return {
        ...criterion,
        score,
        evidence_note: evidenceNote || null,
        source_url: sourceUrl || null,
        source_date: null,
        source_status: evidenceNote && sourceUrl ? "Analyst checked" : "Unverified",
        evidence_present: Boolean(evidenceNote && sourceUrl),
      };
    });
    const reviewedAt = new Date().toISOString();
    const missingPoints = Math.min(100, missingEvidencePoints);
    const safeScoreBreakdown = scoreBreakdown.map((line) => ({
      ...line,
      source_date: line.source_url ? reviewedAt : null,
    }));
    const total = missingPoints > 40 || hasMissingScore || scoreBreakdown.some((line) => line.score === null)
      ? null
      : Math.round(totalScore * 100) / 100;

    const safeCitations = citationsInput
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
      .map((item) => ({
        title: typeof item.title === "string" ? item.title.slice(0, 200) : "Analyst-cited source",
        url: typeof item.url === "string" && /^https?:\/\//i.test(item.url.trim()) ? item.url.trim().slice(0, 2000) : "",
        source_date: reviewedAt,
        status: "Analyst checked",
      }))
      .filter((item) => item.url)
      .slice(0, 30);

    const reviewedReport = {
      report_type: "manual_analyst_report",
      analyst_reviewed: true,
      human_reviewed: true,
      sources_reviewed: true,
      reviewed_at: reviewedAt,
      company_name: company.name,
      one_liner: typeof reportInput.one_liner === "string" ? reportInput.one_liner.slice(0, 500) : null,
      recommendation: ["Meet", "Watch", "Pass"].includes(String(reportInput.recommendation)) ? reportInput.recommendation : "Watch",
      decision_reason: typeof reportInput.decision_reason === "string" ? reportInput.decision_reason.slice(0, 3000) : "",
      why_now: typeof reportInput.why_now === "string" ? reportInput.why_now.slice(0, 3000) : "",
      biggest_risk: typeof reportInput.biggest_risk === "string" ? reportInput.biggest_risk.slice(0, 3000) : "",
      product: typeof reportInput.product === "string" ? reportInput.product.slice(0, 3000) : "",
      traction: typeof reportInput.traction === "string" ? reportInput.traction.slice(0, 3000) : "",
      founders: typeof reportInput.founders === "string" ? reportInput.founders.slice(0, 3000) : "",
      founder_questions: Array.isArray(reportInput.founder_questions)
        ? reportInput.founder_questions.filter((value): value is string => typeof value === "string").map(value => value.slice(0, 500)).slice(0, 20)
        : [],
      my_view: typeof reportInput.my_view === "string" ? reportInput.my_view.slice(0, 3000) : "",
      what_different_this_time: typeof reportInput.what_different_this_time === "string" ? reportInput.what_different_this_time.slice(0, 3000) : "",
      confidence: ["High", "Medium", "Low", "Insufficient"].includes(String(reportInput.confidence)) ? reportInput.confidence : "Insufficient",
      score_breakdown: safeScoreBreakdown,
      evidence: safeScoreBreakdown
        .filter((line) => line.evidence_present)
        .map((line) => ({
          claim: line.evidence_note,
          source_url: line.source_url,
          source_type: "Analyst-cited",
          company_reported: false,
          retrieved_at: reviewedAt,
          confidence: "Analyst checked",
        })),
      evidence_missing_points: missingPoints,
      evidence_covered_points: 100 - missingPoints,
      total_score: total,
    };

    const { data, error } = await admin.from("startup_research_reports").insert({
      startup_id: startupId,
      created_by: auth.user.id,
      company_name: company.name,
      status: "completed",
      model: "Manual analyst report",
      report: reviewedReport,
      citations: safeCitations,
      source_context: {
        origin: "manual_analyst_report",
        review_status: "human_reviewed",
        reviewed_at: reviewedAt,
      },
    }).select("id,startup_id,company_name,status,created_at").single();
    if (error || !data) {
      console.error("Manual analyst report insert failed:", error?.message);
      return response({ detail: "Unable to publish the analyst report." }, 400);
    }
    return response({ item: data, human_reviewed: true }, 201);
  }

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
      "id,name,website,description,sector,sub_sector,ai_category,ai_nativity,funding_total_reported_usd,funding_investors_reported,funding_source_url,funding_source_date,funding_data_confidence,funding_data_note,funding_round_amount_reported,funding_round_currency,funding_round_type,stage,headquarters,mandate_fit,research_confidence,status,created_at,startup_scores(total,category,scored_at)",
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
      ai_category: typeof payload.ai_category === "string" ? payload.ai_category : null,
      ai_nativity: typeof payload.ai_nativity === "string" ? payload.ai_nativity : null,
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
    const validAICategories = ["Consumer AI","Climate AI","Enterprise AI","Healthcare AI","Fintech AI","Voice AI","Developer Tools","AI Infrastructure","AI Research & Models","Media & Creativity AI","Marketing AI","Sales AI","Productivity AI","Other AI","AI Data & Evaluation","Conversational AI","HR AI","IT Operations AI","Logistics AI","Research AI","Quantum AI","Edge AI","Commerce AI","Customer Intelligence AI","Workforce AI","Unclear","Not AI"];
    const validAINativities = ["AI-native","AI-enabled","AI-adjacent","Unclear","Not AI"];
    const aiCategory = typeof payload.ai_category === "string" ? payload.ai_category : "";
    const aiNativity = typeof payload.ai_nativity === "string" ? payload.ai_nativity : "";
    if (aiCategory && !validAICategories.includes(aiCategory)) return response({ detail: "Invalid AI category." }, 422);
    if (aiNativity && !validAINativities.includes(aiNativity)) return response({ detail: "Invalid AI nativity." }, 422);
    const { data, error } = await admin.from("startups").insert({
      name,
      website: typeof payload.website === "string" ? payload.website : null,
      description: typeof payload.description === "string" ? payload.description : null,
      sector: typeof payload.sector === "string" ? payload.sector : null,
      sub_sector: typeof payload.sub_sector === "string" ? payload.sub_sector : null,
      ai_category: aiCategory || null,
      ai_nativity: aiNativity || null,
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

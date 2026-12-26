import { createClient } from "npm:@supabase/supabase-js@2";

const PROJECT_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SECRET_KEYS_RAW = Deno.env.get("SUPABASE_SECRET_KEYS") ?? "";
let SECRET_KEY = "";
try {
  SECRET_KEY = JSON.parse(SECRET_KEYS_RAW)["default"] ?? "";
} catch {
  SECRET_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}
if (!SECRET_KEY) SECRET_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
if (!PROJECT_URL || !SECRET_KEY) {
  throw new Error("Missing Supabase Edge Function runtime configuration.");
}

const admin = createClient(PROJECT_URL, SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-internal-runner-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function authorize(req: Request): Promise<{ ok: boolean; trigger: string; email?: string }> {
  const runnerToken = req.headers.get("x-internal-runner-token") ?? "";
  if (runnerToken) {
    const suppliedHash = await sha256Hex(runnerToken);
    const { data, error } = await admin
      .from("internal_settings")
      .select("secret_hash")
      .eq("setting_name", "daily_discovery_token")
      .maybeSingle();
    console.log("internal runner auth check", {
      headerPresent: true,
      headerLength: runnerToken.length,
      hashMatches: Boolean(data?.secret_hash && suppliedHash === data.secret_hash),
      hasSettingsRow: Boolean(data?.secret_hash),
      lookupError: error?.message ?? null,
    });
    if (!error && data?.secret_hash && suppliedHash === data.secret_hash) {
      return { ok: true, trigger: "daily_cron" };
    }
  } else {
    console.log("internal runner auth check", { headerPresent: false });
  }

  const bearer = req.headers.get("Authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!bearer) return { ok: false, trigger: "unauthorized" };

  const { data: authData, error: authError } = await admin.auth.getUser(bearer);
  if (authError || !authData.user?.email) return { ok: false, trigger: "unauthorized" };

  const { data: member } = await admin
    .from("app_members")
    .select("email, role, is_active")
    .eq("email", authData.user.email)
    .eq("is_active", true)
    .maybeSingle();

  if (!member || member.role !== "admin") return { ok: false, trigger: "unauthorized" };
  return { ok: true, trigger: "manual", email: member.email };
}

function decodeXml(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_m, n) => String.fromCodePoint(parseInt(n, 16)));
}

function elementText(xml: string, tag: string): string {
  const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = xml.match(new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)</${escaped}>`, "i"));
  if (!match) return "";
  return decodeXml(match[1]).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function publisherName(xml: string, fallback: string): string {
  const match = xml.match(/<source(?:\s+[^>]*)?>([\s\S]*?)<\/source>/i);
  return match ? decodeXml(match[1]).replace(/<[^>]+>/g, "").trim() : fallback;
}

const queries = [
  { q: "site:inc42.com/startups India AI startup funding OR raises OR launches", hint: "Inc42" },
  { q: "site:entrackr.com India startup AI funding raises seed", hint: "Entrackr" },
  { q: "site:vccircle.com India startup AI funding venture", hint: "VCCircle" },
  { q: "site:yourstory.com AI startup India funding launch", hint: "YourStory" },
  { q: "India vertical AI startup seed funding enterprise", hint: "Google News" },
  { q: "Indian AI startup launches product customer deployment", hint: "Google News" },
  { q: "India startup AI Series A seed investment founder", hint: "Google News" },
];

async function fetchFeed(query: { q: string; hint: string }) {
  const url = new URL("https://news.google.com/rss/search");
  url.searchParams.set("q", query.q);
  url.searchParams.set("hl", "en-IN");
  url.searchParams.set("gl", "IN");
  url.searchParams.set("ceid", "IN:en");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(url.toString(), {
      headers: { "User-Agent": "StartupIntelligenceLab/0.3 (public RSS discovery)" },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`RSS request failed with HTTP ${res.status}`);
    const xml = await res.text();
    const blocks = xml.match(/<item>[\s\S]*?<\/item>/gi) ?? [];
    const items = blocks.map((block) => {
      const title = elementText(block, "title");
      const link = elementText(block, "link");
      const pubDateRaw = elementText(block, "pubDate");
      const parsedDate = pubDateRaw ? new Date(pubDateRaw) : null;
      const publishedAt = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : null;
      const description = elementText(block, "description").slice(0, 1200);
      const publisher = publisherName(block, query.hint);
      return { title, link, publishedAt, description, publisher, searchQuery: query.q };
    }).filter((item) => item.title && item.link && /^https?:\/\//i.test(item.link));

    return { items, error: null as string | null };
  } finally {
    clearTimeout(timeout);
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return response({ detail: "POST is required." }, 405);

  const access = await authorize(req);
  if (!access.ok) return response({ detail: "A valid internal scheduler token or administrator session is required." }, 401);

  let runId: string | null = null;
  try {
    const { data: run, error: runError } = await admin
      .from("research_runs")
      .insert({
        status: "running",
        trigger_type: access.trigger,
        queries_run: 0,
        articles_found: 0,
        source_count: 0,
        startups_found: 0,
      })
      .select("id")
      .single();

    if (runError || !run?.id) throw new Error(runError?.message ?? "Unable to create research run.");
    runId = run.id;

    const results = await Promise.allSettled(queries.map(fetchFeed));
    const allItems: Array<{
      title: string;
      link: string;
      publishedAt: string | null;
      description: string;
      publisher: string;
      searchQuery: string;
    }> = [];
    const errors: string[] = [];
    let queriesSucceeded = 0;

    for (let i = 0; i < results.length; i++) {
      const result = results[i];
      if (result.status === "fulfilled") {
        queriesSucceeded++;
        allItems.push(...result.value.items);
      } else {
        errors.push(`${queries[i].hint}: ${result.reason instanceof Error ? result.reason.message : String(result.reason)}`);
      }
    }

    const now = Date.now();
    const cutoff = now - 14 * 24 * 60 * 60 * 1000;
    const unique = new Map<string, typeof allItems[number]>();
    for (const item of allItems) {
      if (item.publishedAt && new Date(item.publishedAt).getTime() < cutoff) continue;
      if (!unique.has(item.link)) unique.set(item.link, item);
    }

    const { data: sourceRegistry } = await admin.from("sources").select("id,name,base_url");
    const sourceRows = sourceRegistry ?? [];
    const payload = Array.from(unique.values()).map((item) => {
      const publisher = item.publisher || "Google News";
      const normalizedPublisher = publisher.toLowerCase();
      const domainMatch = item.link.match(/^https?:\/\/([^/]+)/i)?.[1]?.replace(/^www\./, "") ?? "";
      const linkedSource = sourceRows.find((source: { id: string; name: string; base_url: string | null }) => {
        const nameMatch = source.name.toLowerCase() === normalizedPublisher ||
          normalizedPublisher.includes(source.name.toLowerCase());
        const baseDomain = (source.base_url ?? "").match(/^https?:\/\/([^/]+)/i)?.[1]?.replace(/^www\./, "") ?? "";
        return nameMatch || (baseDomain && domainMatch.includes(baseDomain));
      });

      return {
        research_run_id: runId,
        source_id: linkedSource?.id ?? null,
        source_name: publisher,
        source_type: "Google News RSS",
        article_title: item.title,
        article_url: item.link,
        article_snippet: item.description,
        published_at: item.publishedAt,
        search_query: item.searchQuery,
        status: "New",
      };
    });

    let inserted = 0;
    if (payload.length) {
      const { data: insertedRows, error: insertError } = await admin
        .from("source_items")
        .upsert(payload, { onConflict: "article_url", ignoreDuplicates: true })
        .select("id");
      if (insertError) throw new Error(`Unable to save public signals: ${insertError.message}`);
      inserted = insertedRows?.length ?? 0;
    }

    const publishers = new Set(payload.map((item) => item.source_name)).size;
    const status = errors.length === 0 ? "completed" : (queriesSucceeded > 0 ? "partial" : "failed");
    await admin.from("research_runs").update({
      status,
      completed_at: new Date().toISOString(),
      queries_run: queriesSucceeded,
      articles_found: inserted,
      source_count: publishers,
      startups_found: 0,
      error_summary: errors.length ? errors.join(" | ").slice(0, 2000) : null,
    }).eq("id", runId);

    return response({
      run_id: runId,
      status,
      queries_total: queries.length,
      queries_succeeded: queriesSucceeded,
      articles_seen: allItems.length,
      new_signals_added: inserted,
      publishers_seen: publishers,
      errors,
      note: "Public articles were added to the signal inbox for review. No company was automatically promoted or scored.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (runId) {
      await admin.from("research_runs").update({
        status: "failed",
        completed_at: new Date().toISOString(),
        error_summary: message.slice(0, 2000),
      }).eq("id", runId);
    }
    console.error("Daily discovery failed:", message);
    return response({ detail: "Public signal discovery failed.", run_id: runId, error: message }, 500);
  }
});

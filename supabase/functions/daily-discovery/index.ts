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
  const runnerHeader = req.headers.get("x-internal-runner-token") ?? "";
  const bearer = req.headers.get("Authorization")?.match(/^Bearer\s+(.+)$/i)?.[1] ?? "";
  const runnerCandidate = runnerHeader || bearer;

  if (runnerCandidate) {
    const suppliedHash = await sha256Hex(runnerCandidate);
    const { data, error } = await admin
      .from("internal_settings")
      .select("secret_hash")
      .eq("setting_name", "daily_discovery_token")
      .maybeSingle();

    if (!error && data?.secret_hash && suppliedHash === data.secret_hash) {
      return { ok: true, trigger: "daily_cron" };
    }
  }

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
  const pattern = "<" + escaped + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + escaped + ">"; 
  const match = xml.match(new RegExp(pattern, "i"));
  if (!match) return "";
  return decodeXml(match[1]).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function publisherName(xml: string, fallback: string): string {
  const match = xml.match(/<source(?:\s+[^>]*)?>([\s\S]*?)<\/source>/i);
  return match ? decodeXml(match[1]).replace(/<[^>]+>/g, "").trim() : fallback;
}

const feeds = [
  { url: "https://inc42.com/buzz/feed/", name: "Inc42" },
  { url: "https://yourstory.com/feed/", name: "YourStory" },
  { url: "https://entrackr.com/rss", name: "Entrackr" },
  { url: "https://entrepreneur.economictimes.indiatimes.com/rss/ai", name: "ET Entrepreneur AI" },
  { url: "https://entrepreneur.economictimes.indiatimes.com/rss/startups", name: "ET Entrepreneur Startups" },
  { url: "https://entrepreneur.economictimes.indiatimes.com/rss/funding", name: "ET Entrepreneur Funding" },
];

const EXCLUDED_SIGNAL_PATTERN =
  /\b(mutual funds?|stock markets?|share prices?|sensex|nifty|equity funds?|portfolio returns?|personal finance|tax planning|tax bill|tds rates?|f\s*&\s*o|futures? and options|commodity prices?|market outlook|technical analysis|sip returns?|fixed deposits?)\b/i;

const RELEVANT_SIGNAL_PATTERN =
  /\b(start[- ]?ups?|founders?|entrepreneurs?|funding|raises?|raised|seed round|series [a-h]|venture capital|artificial intelligence|\bai\b|saas|deep[- ]tech|fintech|healthtech|climatetech|space[- ]tech|robotics|semiconductors?|enterprise tech|b2b|product launch|accelerator|incubator|dpiit|revenue growth|acquisition|acquires|venture debt)\b/i;

function isLikelyStartupSignal(item: { title: string; description: string; searchQuery: string }) {
  const text = (item.title + " " + item.description).replace(/\s+/g, " ").trim();
  if (EXCLUDED_SIGNAL_PATTERN.test(text)) return false;
  if (item.searchQuery === "ET Entrepreneur Funding") return RELEVANT_SIGNAL_PATTERN.test(text);
  return RELEVANT_SIGNAL_PATTERN.test(text);
}

async function fetchFeed(feed: { url: string; name: string }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    let res: Response | null = null;
    let lastError = "";
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        res = await fetch(feed.url, {
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; StartupIntelligenceLab/0.3; +https://github.com/Anoop2904/startup-intelligence-lab)",
            "Accept": "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
          },
          signal: controller.signal,
        });
        if (res.ok) break;
        lastError = "HTTP " + res.status;
        if (res.status !== 429 && res.status < 500) break;
      } catch (error) {
        lastError = error instanceof Error ? error.message : String(error);
      }
      if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 700 * (attempt + 1)));
    }

    if (!res?.ok) throw new Error("RSS unavailable: " + lastError);
    const xml = await res.text();
    const blocks = xml.match(/<(?:item|entry)(?:\s[^>]*)?>[\s\S]*?<\/(?:item|entry)>/gi) ?? [];
    const items = blocks.map((block) => {
      const title = elementText(block, "title");
      const linkText = elementText(block, "link");
      const linkAttribute = block.match(/<link\b[^>]*\bhref=["']([^"']+)["'][^>]*\/?>/i)?.[1] ?? "";
      const link = (linkText || linkAttribute).replace(/&amp;/g, "&").trim();
      const pubDateRaw = elementText(block, "pubDate") || elementText(block, "published") || elementText(block, "updated");
      const parsedDate = pubDateRaw ? new Date(pubDateRaw) : null;
      const publishedAt = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : null;
      const description = elementText(block, "description") || elementText(block, "summary") || elementText(block, "content:encoded") || elementText(block, "content");
      const publisher = publisherName(block, feed.name);
      return {
        title,
        link,
        publishedAt,
        description: description.slice(0, 1200),
        publisher,
        searchQuery: feed.name,
      };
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

    const results = await Promise.allSettled(feeds.map(fetchFeed));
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
        errors.push(`${feeds[i].name}: ${result.reason instanceof Error ? result.reason.message : String(result.reason)}`);
      }
    }

    const now = Date.now();
    const cutoff = now - 14 * 24 * 60 * 60 * 1000;
    const unique = new Map<string, typeof allItems[number]>();
    for (const item of allItems) {
      if (item.publishedAt && new Date(item.publishedAt).getTime() < cutoff) continue;
      if (!unique.has(item.link)) unique.set(item.link, item);
    }

    const preFilterCount = unique.size;
    const relevantItems = Array.from(unique.values()).filter((item) =>
      isLikelyStartupSignal({ title: item.title, description: item.description, searchQuery: item.searchQuery })
    );
    const { data: sourceRegistry } = await admin.from("sources").select("id,name,base_url");
    const sourceRows = sourceRegistry ?? [];
    const payload = relevantItems.map((item) => {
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
      feeds_total: feeds.length,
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

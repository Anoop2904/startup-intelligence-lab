import { useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { LucideIcon } from 'lucide-react';
import {
  Activity, Archive, ArrowRight, ArrowUpRight, Bookmark, BookOpen, BrainCircuit, BriefcaseBusiness,
  Building2, CheckCircle2, ChevronDown, CircleAlert, Copy, Database, ExternalLink, FileSearch,
  Filter, Globe2, LayoutGrid, Layers3, Linkedin, List, ListTodo, LogOut, Mail, MessageSquare, Plus, RefreshCw,
  Search, Send, ShieldCheck, SlidersHorizontal, TrendingUp, Rss, Sparkles, X
} from 'lucide-react';
import { supabase, supabasePublishableKey } from './lib/supabase';

type View =
  | 'overview'
  | 'startup-radar'
  | 'investment-shortlist'
  | 'discovery-queue'
  | 'evidence'
  | 'public-signals'
  | 'market-trends'
  | 'investment-research'
  | 'graveyard'
  | 'sources'
  | 'operating-manual'
  | 'research-reports';

type Summary = {
  startup_count: number;
  public_signal_count: number;
  completed_report_count: number;
  total_report_count: number;
  evidence_review_count: number;
  queue_count: number;
  consumer_ai_count: number;
  incomplete_score_count: number;
  data_status: string;
};

type RowRecord = Record<string, unknown>;
type ColumnSpec = { label: string; key: string; wide?: boolean };

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://cxpmavjuqetrycdiskaj.supabase.co';
const API_BASE = SUPABASE_URL.endsWith('/') ? SUPABASE_URL.slice(0, -1) : SUPABASE_URL;
const API = import.meta.env.VITE_API_BASE_URL || `${API_BASE}/functions/v1/startup-api`;

const emptySummary: Summary = {
  startup_count: 0,
  public_signal_count: 0,
  completed_report_count: 0,
  total_report_count: 0,
  evidence_review_count: 0,
  queue_count: 0,
  consumer_ai_count: 0,
  incomplete_score_count: 0,
  data_status: 'loading',
};

const primaryNavItems: { id: View; label: string; icon: LucideIcon }[] = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'public-signals', label: 'Discover', icon: Rss },
  { id: 'startup-radar', label: 'Startup Radar', icon: Building2 },
  { id: 'investment-shortlist', label: 'Partner Shortlist', icon: Bookmark },
  { id: 'research-reports', label: 'Research Reports', icon: FileSearch },
];

const researchToolItems: { id: View; label: string; icon: LucideIcon }[] = [
  { id: 'discovery-queue', label: 'Review Queue', icon: ListTodo },
  { id: 'evidence', label: 'Evidence Ledger', icon: ShieldCheck },
  { id: 'market-trends', label: 'Market Trends', icon: TrendingUp },
  { id: 'investment-research', label: 'Investment Research', icon: BriefcaseBusiness },
  { id: 'graveyard', label: 'Startup Graveyard', icon: Archive },
  { id: 'sources', label: 'Source Registry', icon: Globe2 },
  { id: 'operating-manual', label: 'Operating Manual', icon: BookOpen },
];

const collectionPaths: Partial<Record<View, string>> = {
  'startup-radar': '/api/startups?limit=100',
  'investment-shortlist': '/api/startup-decisions',
  'discovery-queue': '/api/discovery-queue',
  evidence: '/api/evidence',
  'public-signals': '/api/source-items',
  'research-reports': '/api/research-reports',
  'market-trends': '/api/market-trends',
  'investment-research': '/api/investment-research',
  graveyard: '/api/graveyard',
  sources: '/api/sources',
  'operating-manual': '/api/operating-manual',
};

const pageMeta: Record<View, { eyebrow: string; title: string; description: string }> = {
  overview: {
    eyebrow: 'INVESTMENT INTELLIGENCE',
    title: 'Startup Intelligence',
    description: 'A focused view of emerging companies, early traction and the evidence behind each opportunity.',
  },
  'startup-radar': {
    eyebrow: 'COMPANY SOURCING',
    title: 'Startup Radar',
    description: 'Find companies by sector, stage, mandate fit and research confidence. Open a profile to inspect evidence and founders.',
  },
  'investment-shortlist': {
    eyebrow: 'PARTNER PIPELINE',
    title: 'Partner Shortlist',
    description: 'Companies you have personally marked for deeper diligence, kept separate from unreviewed market news.',
  },
  'discovery-queue': {
    eyebrow: 'LATEST COMPANY & MARKET COVERAGE',
    title: 'Discovery Queue',
    description: 'Capture promising leads before they are verified and promoted into the startup radar.',
  },
  'public-signals': {
    eyebrow: 'DISCOVERY INBOX',
    title: 'Discover',
    description: 'A curated stream of startup news, funding announcements and market coverage. Open the source, identify the company and decide what deserves deeper research.',
  },
  'research-reports': {
    eyebrow: 'PERSISTED AI-ASSISTED DILIGENCE',
    title: 'Research Reports',
    description: 'Saved company research drafts, source citations, confidence levels and open diligence questions.',
  },
  evidence: {
    eyebrow: 'CLAIM-LEVEL PROVENANCE',
    title: 'Evidence Ledger',
    description: 'Trace research claims back to source URLs, retrieval dates and confidence levels.',
  },
  'market-trends': {
    eyebrow: 'MARKET UPDATES & SECTOR SHIFTS',
    title: 'Market Trends',
    description: 'Track emerging customer behaviour, market shifts and whitespace opportunities.',
  },
  'investment-research': {
    eyebrow: 'DILIGENCE WORKSPACE',
    title: 'Investment Research',
    description: 'Investment theses, bull and bear cases, competitive context and diligence questions.',
  },
  graveyard: {
    eyebrow: 'FAILURE AND PIVOT DATABASE',
    title: 'Startup Graveyard',
    description: 'Learn from shutdowns, pivots and documented execution or market failures.',
  },
  sources: {
    eyebrow: 'RESEARCH SOURCE CATALOGUE',
    title: 'Source Registry',
    description: 'Public source coverage, access constraints, reliability tiers and review cadence.',
  },
  'operating-manual': {
    eyebrow: 'SYSTEM GOVERNANCE',
    title: 'Operating Manual',
    description: 'Research scope, evidence standards, deduplication rules and scoring methodology.',
  },
};

const columns: Partial<Record<View, ColumnSpec[]>> = {
  'startup-radar': [
    { label: 'Company', key: 'name', wide: true },
    { label: 'Sector', key: 'sector' },
    { label: 'Stage', key: 'stage' },
    { label: 'Mandate fit', key: 'mandate_fit' },
    { label: 'Confidence', key: 'research_confidence' },
    { label: 'Score readiness', key: 'score_status' },
  ],
  'investment-shortlist': [
    { label: 'Company', key: 'company_name', wide: true },
    { label: 'Decision', key: 'decision' },
    { label: 'Sector', key: 'sector' },
    { label: 'Stage', key: 'stage' },
    { label: 'Updated', key: 'updated_at' },
  ],
  'discovery-queue': [
    { label: 'Lead', key: 'company_name', wide: true },
    { label: 'Article source', key: 'discovery_source' },
    { label: 'Sector hypothesis', key: 'sector_hypothesis' },
    { label: 'Verification', key: 'verification_status' },
    { label: 'Discovered', key: 'discovered_at' },
  ],
  'public-signals': [
    { label: 'Article', key: 'article_title', wide: true },
    { label: 'Publisher', key: 'source_name' },
    { label: 'Published', key: 'published_at' },
    { label: 'Status', key: 'status' },
    { label: 'Article link', key: 'article_url' },
    { label: 'AI research', key: 'research_action' },
  ],
  'research-reports': [
    { label: 'Company / opportunity', key: 'company_name', wide: true },
    { label: 'Report status', key: 'status' },
    { label: 'Model', key: 'model' },
    { label: 'Created', key: 'created_at' },
    { label: 'Open report', key: 'open_report' },
  ],
  evidence: [
    { label: 'Research claim', key: 'claim', wide: true },
    { label: 'Source URL', key: 'source_url' },
    { label: 'Source type', key: 'source_type' },
    { label: 'Confidence', key: 'confidence' },
    { label: 'Company reported', key: 'company_reported' },
  ],
  'market-trends': [
    { label: 'Trend', key: 'title', wide: true },
    { label: 'Sector', key: 'sector' },
    { label: 'Geography', key: 'geography' },
    { label: 'Evidence strength', key: 'signal_strength' },
    { label: 'Source', key: 'source_url' },
  ],
  'investment-research': [
    { label: 'Research brief', key: 'title', wide: true },
    { label: 'Company / opportunity', key: 'company_or_opportunity' },
    { label: 'Research type', key: 'research_type' },
    { label: 'Status', key: 'status' },
    { label: 'Updated', key: 'updated_at' },
  ],
  graveyard: [
    { label: 'Company', key: 'company_name', wide: true },
    { label: 'Sector', key: 'sector' },
    { label: 'Outcome', key: 'outcome' },
    { label: 'Shutdown / pivot', key: 'shutdown_or_pivot_year' },
    { label: 'Website', key: 'website' },
  ],
  sources: [
    { label: 'Source', key: 'name', wide: true },
    { label: 'Type', key: 'source_type' },
    { label: 'Reliability', key: 'reliability_tier' },
    { label: 'Refresh', key: 'refresh_cadence' },
    { label: 'Active', key: 'active' },
  ],
  'operating-manual': [
    { label: 'Protocol', key: 'rule_title', wide: true },
    { label: 'Section', key: 'section' },
    { label: 'Status', key: 'status' },
    { label: 'Priority', key: 'priority' },
    { label: 'Version', key: 'version' },
  ],
};

function readWorkspaceId(): string {
  const key = 'sil-workspace-id-v1';
  try {
    const existing = window.localStorage.getItem(key);
    if (existing && /^[0-9a-f-]{36}$/i.test(existing)) return existing;
    const created = typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, char => {
          const random = Math.random() * 16 | 0;
          return (char === 'x' ? random : (random & 0x3 | 0x8)).toString(16);
        });
    window.localStorage.setItem(key, created);
    return created;
  } catch {
    return '00000000-0000-4000-8000-000000000001';
  }
}

function readSavedSearches(): Array<{ name: string; query: string; sector: string; stage: string; fit: string; confidence: string }> {
  try {
    const value = JSON.parse(window.localStorage.getItem('sil-radar-saved-searches-v1') || '[]') as unknown;
    return Array.isArray(value) ? value.filter(item => item && typeof item === 'object') as Array<{ name: string; query: string; sector: string; stage: string; fit: string; confidence: string }> : [];
  } catch {
    return [];
  }
}

function asText(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function formatDate(value: unknown): string {
  if (!value) return 'Date unavailable';
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

export default function PrivateWorkspace() {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<Summary>(emptySummary);
  const [startupPreview, setStartupPreview] = useState<RowRecord[]>([]);
  const [recentSignals, setRecentSignals] = useState<RowRecord[]>([]);
  const [rows, setRows] = useState<RowRecord[]>([]);
  const [search, setSearch] = useState('');
  const [loadingData, setLoadingData] = useState(false);
  const [activeView, setActiveView] = useState<View>('overview');
  const [sectorFilter, setSectorFilter] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [fitFilter, setFitFilter] = useState('');
  const [confidenceFilter, setConfidenceFilter] = useState('');
  const [sortMode, setSortMode] = useState('recent');
  const [radarLayout, setRadarLayout] = useState<'cards' | 'table'>('cards');
  const [savedSearches, setSavedSearches] = useState(() => readSavedSearches());
  const [savedSearchName, setSavedSearchName] = useState('');
  const [selectedSavedSearch, setSelectedSavedSearch] = useState('');
  const [workspaceId] = useState(() => readWorkspaceId());
  const [decisions, setDecisions] = useState<RowRecord[]>([]);
  const [selectedStartup, setSelectedStartup] = useState<RowRecord | null>(null);
  const [startupDetail, setStartupDetail] = useState<RowRecord | null>(null);
  const [loadingStartupDetail, setLoadingStartupDetail] = useState(false);
  const [savingDecision, setSavingDecision] = useState(false);
  const [founderResearching, setFounderResearching] = useState(false);
  const [activeFounder, setActiveFounder] = useState<RowRecord | null>(null);
  const [outreachSubject, setOutreachSubject] = useState('');
  const [outreachBody, setOutreachBody] = useState('');
  const [outreachCopied, setOutreachCopied] = useState(false);
  const [decisionRationale, setDecisionRationale] = useState('');
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadUrl, setLeadUrl] = useState('');
  const [leadSource, setLeadSource] = useState('');
  const [leadSignal, setLeadSignal] = useState('');
  const [researchingSignalId, setResearchingSignalId] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<RowRecord | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function signOut() {
    await supabase?.auth.signOut();
    setSummary(emptySummary);
    setStartupPreview([]);
    setRecentSignals([]);
    setRows([]);
  }

  async function apiFetch(path: string, accessToken?: string, init?: RequestInit) {
    const response = await fetch(`${API}${path}`, {
      ...init,
      headers: {
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        apikey: supabasePublishableKey,
        'X-Workspace-ID': workspaceId,
        ...(init?.headers || {}),
      },
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.detail || 'The request could not be completed.');
    return payload;
  }

  async function loadOverview(accessToken?: string) {
    setLoadingData(true);
    setError('');
    try {
      const [stats, startupList, signalList, shortlist] = await Promise.all([
        apiFetch('/api/dashboard/summary', accessToken),
        apiFetch('/api/startups?limit=100', accessToken),
        apiFetch('/api/source-items', accessToken),
        apiFetch('/api/startup-decisions', accessToken),
      ]);
      setSummary(stats);
      setStartupPreview(startupList.items || []);
      setRecentSignals(signalList.items || []);
      setDecisions(shortlist.items || []);
      setRows([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to connect to the Startup Intelligence Lab API.');
      setSummary({ ...emptySummary, data_status: 'unavailable' });
      setStartupPreview([]);
      setRecentSignals([]);
    } finally {
      setLoadingData(false);
    }
  }

  async function loadCollection(view: View, accessToken?: string) {
    const path = collectionPaths[view];
    if (!path) return;
    setLoadingData(true);
    setError('');
    try {
      const payload = await apiFetch(path, accessToken);
      setRows(payload.items || []);
      if (view === 'investment-shortlist') setDecisions(payload.items || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load this research module.');
      setRows([]);
    } finally {
      setLoadingData(false);
    }
  }

  useEffect(() => {
    const accessToken = session?.access_token;
    if (activeView === 'overview') void loadOverview(accessToken);
    else void loadCollection(activeView, accessToken);
    // The same routes work for anonymous recruiter visitors and signed-in owners.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.access_token, activeView]);

  useEffect(() => {
    try { window.localStorage.setItem('sil-radar-saved-searches-v1', JSON.stringify(savedSearches)); }
    catch { /* Saved searches are an enhancement; the radar still works without browser storage. */ }
  }, [savedSearches]);

  async function createLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!leadName.trim()) return;
    setBusy(true);
    setError('');
    try {
      await apiFetch('/api/discovery-queue', session?.access_token, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: leadName.trim(),
          discovery_url: leadUrl.trim() || null,
          discovery_source: leadSource.trim() || null,
          discovery_signal: leadSignal.trim() || null,
          verification_status: 'Unverified',
        }),
      });
      setLeadName('');
      setLeadUrl('');
      setLeadSource('');
      setLeadSignal('');
      setShowLeadForm(false);
      await loadCollection('discovery-queue', session?.access_token);
      const stats = await apiFetch('/api/dashboard/summary', session?.access_token);
      setSummary(stats);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to add the discovery lead.');
    } finally {
      setBusy(false);
    }
  }


  async function openStartup(row: RowRecord) {
    const startupId = String(row.id ?? '');
    if (!startupId) return;
    setSelectedStartup(row);
    setDecisionRationale(String(decisionsByStartup.get(startupId)?.rationale || ''));
    setActiveFounder(null);
    setOutreachBody('');
    setStartupDetail(null);
    setLoadingStartupDetail(true);
    setError('');
    try {
      const payload = await apiFetch('/api/startups/' + encodeURIComponent(startupId), session?.access_token);
      setStartupDetail(payload as RowRecord);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load this company profile.');
    } finally {
      setLoadingStartupDetail(false);
    }
  }

  async function refreshStartupDetail(startupId: string) {
    const payload = await apiFetch('/api/startups/' + encodeURIComponent(startupId), session?.access_token);
    setStartupDetail(payload as RowRecord);
  }

  async function saveStartupDecision(startupId: string, decision: string, rationale = '') {
    setSavingDecision(true);
    setError('');
    try {
      await apiFetch('/api/startup-decisions', session?.access_token, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ startup_id: startupId, decision, rationale }),
      });
      const payload = await apiFetch('/api/startup-decisions', session?.access_token);
      setDecisions(payload.items || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to update the partner shortlist.');
    } finally {
      setSavingDecision(false);
    }
  }

  async function removeStartupDecision(startupId: string) {
    setSavingDecision(true);
    setError('');
    try {
      await apiFetch('/api/startup-decisions', session?.access_token, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ startup_id: startupId, decision: 'removed' }),
      });
      const payload = await apiFetch('/api/startup-decisions', session?.access_token);
      setDecisions(payload.items || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to remove this company from the shortlist.');
    } finally {
      setSavingDecision(false);
    }
  }

  async function researchFounderContacts() {
    const startupId = String(startupDetail?.startup && typeof startupDetail.startup === 'object'
      ? (startupDetail.startup as RowRecord).id
      : selectedStartup?.id ?? '');
    if (!startupId || !supabase) return;
    setFounderResearching(true);
    setError('');
    try {
      const { data, error: invokeError } = await supabase.functions.invoke('startup-research', { body: { startup_id: startupId } });
      if (invokeError) {
        let detail = invokeError.message;
        const httpError = invokeError as unknown as { context?: Response };
        if (httpError.context) {
          const body = await httpError.context.json().catch(() => null) as RowRecord | null;
          if (body?.detail) detail = String(body.detail);
        }
        throw new Error(detail);
      }
      if (!data?.report) throw new Error(data?.detail || 'Founder research returned an empty report.');
      await refreshStartupDetail(startupId);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to research public founder contacts.');
    } finally {
      setFounderResearching(false);
    }
  }

  function startOutreach(founder: RowRecord) {
    const company = (startupDetail?.startup && typeof startupDetail.startup === 'object'
      ? startupDetail.startup as RowRecord
      : selectedStartup) || {};
    const founderName = String(founder.name || 'there');
    const companyName = String(company.name || 'your company');
    setActiveFounder(founder);
    setOutreachSubject(`Exploring ${companyName} | Introduction`);
    setOutreachBody(`Hi ${founderName.split(' ')[0]},\n\nI came across ${companyName} while researching companies in the Indian startup ecosystem. I found your work on ${String(company.description || company.product_and_problem || 'the problem your team is solving').replace(/\s+/g, ' ').slice(0, 180)} particularly interesting.\n\nI'd love to learn more about the company's direction, customer traction and what you are building next. Would you be open to a brief introductory conversation?\n\nBest,\n[Your name]`);
    setOutreachCopied(false);
  }

  async function copyOutreachDraft() {
    const draft = `Subject: ${outreachSubject}\n\n${outreachBody}`;
    try {
      await navigator.clipboard.writeText(draft);
      setOutreachCopied(true);
    } catch {
      setError('Clipboard access was blocked. Select and copy the draft manually.');
    }
  }

  function saveRadarSearch() {
    const label = savedSearchName.trim() || `Saved search ${savedSearches.length + 1}`;
    const next = [{
      name: label.slice(0, 60),
      query: search,
      sector: sectorFilter,
      stage: stageFilter,
      fit: fitFilter,
      confidence: confidenceFilter,
    }, ...savedSearches.filter(item => item.name !== label)].slice(0, 12);
    setSavedSearches(next);
    setSelectedSavedSearch(label);
    setSavedSearchName('');
  }

  function applyRadarSearch(name: string) {
    setSelectedSavedSearch(name);
    const saved = savedSearches.find(item => item.name === name);
    if (!saved) return;
    setSearch(saved.query);
    setSectorFilter(saved.sector);
    setStageFilter(saved.stage);
    setFitFilter(saved.fit);
    setConfidenceFilter(saved.confidence);
  }

  function clearRadarFilters() {
    setSearch('');
    setSectorFilter('');
    setStageFilter('');
    setFitFilter('');
    setConfidenceFilter('');
    setSortMode('recent');
    setSelectedSavedSearch('');
  }

  async function researchSignal(row: RowRecord) {
    if (!supabase) return;
    const sourceItemId = String(row.id ?? '');
    if (!sourceItemId) return;
    setResearchingSignalId(sourceItemId);
    setActiveReport(null);
    setError('');
    try {
      const { data, error: invocationError } = await supabase.functions.invoke('startup-research', { body: { source_item_id: sourceItemId } });
      if (invocationError) {
        let detail = invocationError.message;
        const httpError = invocationError as unknown as { context?: Response };
        if (httpError.context) {
          const body = await httpError.context.json().catch(() => null) as RowRecord | null;
          if (body?.detail) detail = String(body.detail);
        }
        throw new Error(detail);
      }
      if (!data?.report) throw new Error(data?.detail || 'The research engine returned an empty report.');
      setActiveReport(data as RowRecord);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to research this public signal.');
    } finally {
      setResearchingSignalId(null);
    }
  }

  async function openSavedResearchReport(row: RowRecord) {
    const reportId = String(row.id ?? '');
    if (!reportId) return;
    setResearchingSignalId(reportId);
    setError('');
    try {
      const data = await apiFetch('/api/research-reports/' + encodeURIComponent(reportId), session?.access_token);
      setActiveReport({
        id: data.id,
        status: data.status,
        provider: data.source_context?.provider || "OpenAI",
        model: data.model,
        report: data.report,
        citations: data.citations,
        source_context: data.source_context,
        error_summary: data.error_summary,
        note: data.note,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to open saved research report.');
    } finally {
      setResearchingSignalId(null);
    }
  }

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    let items = rows.filter(row => !query || JSON.stringify(row).toLowerCase().includes(query));
    if (activeView === 'startup-radar') {
      if (sectorFilter) items = items.filter(row => String(row.sector || '') === sectorFilter);
      if (stageFilter) items = items.filter(row => String(row.stage || '') === stageFilter);
      if (fitFilter) items = items.filter(row => String(row.mandate_fit || '') === fitFilter);
      if (confidenceFilter) items = items.filter(row => String(row.research_confidence || '') === confidenceFilter);
      items = [...items].sort((a,b) => {
        if (sortMode === 'name') return String(a.name || '').localeCompare(String(b.name || ''));
        if (sortMode === 'confidence') return String(a.research_confidence || '').localeCompare(String(b.research_confidence || ''));
        if (sortMode === 'stage') return String(a.stage || '').localeCompare(String(b.stage || ''));
        return String(b.created_at || '').localeCompare(String(a.created_at || ''));
      });
    }
    return items;
  }, [rows, search, activeView, sectorFilter, stageFilter, fitFilter, confidenceFilter, sortMode]);

  const radarSectors = useMemo(() => Array.from(new Set(rows.map(row => String(row.sector || '')).filter(Boolean))).sort(), [rows]);
  const radarStages = useMemo(() => Array.from(new Set(rows.map(row => String(row.stage || '')).filter(Boolean))).sort(), [rows]);
  const radarFits = useMemo(() => Array.from(new Set(rows.map(row => String(row.mandate_fit || '')).filter(Boolean))).sort(), [rows]);
  const radarConfidence = useMemo(() => Array.from(new Set(rows.map(row => String(row.research_confidence || '')).filter(Boolean))).sort(), [rows]);
  const decisionsByStartup = useMemo(() => new Map(decisions.map(item => [String(item.startup_id), item])), [decisions]);
  const startupDetailRecord = startupDetail?.startup && typeof startupDetail.startup === 'object'
    ? startupDetail.startup as RowRecord
    : startupDetail as RowRecord | null;
  const startupFounders = Array.isArray(startupDetail?.founders) ? startupDetail.founders as RowRecord[] : [];
  const selectedDecision = selectedStartup ? decisionsByStartup.get(String(selectedStartup.id)) : undefined;
  const metrics = [
    { label: 'Companies mapped', value: summary.startup_count, icon: Building2, note: 'Tracked company profiles' },
    { label: 'Market articles', value: summary.public_signal_count, icon: Rss, note: 'Public articles captured' },
    { label: 'Completed research', value: summary.completed_report_count, icon: Sparkles, note: 'AI research reports published' },
    { label: 'Open verification', value: summary.evidence_review_count, icon: FileSearch, note: 'Claims awaiting verification' },
  ];

  const activeReportUsage = activeReport
    ? ((activeReport.usage as RowRecord | undefined)
      ?? (((activeReport.source_context as RowRecord | undefined)?.usage as RowRecord | undefined) ?? undefined))
    : undefined;

  function renderValue(row: RowRecord, key: string): ReactNode {
    const value = row[key];
    if (value === null || value === undefined || value === '') return <span className="cell-muted">—</span>;
    if (typeof value === 'string' && /^https?:\/\//i.test(value)) {
      return <a className="source-link" href={value} target="_blank" rel="noreferrer">Open source <ArrowUpRight size={12}/></a>;
    }
    if (typeof value === 'boolean') return <span className={value ? 'table-tag good' : 'table-tag'}>{value ? 'Yes' : 'No'}</span>;
    if (typeof value === 'object') return <span>{JSON.stringify(value)}</span>;
    if (key === 'research_confidence' || key === 'confidence' || key === 'verification_status' || key === 'status' || key === 'mandate_fit') {
      return <span className="table-tag">{String(value)}</span>;
    }
    return <span>{String(value)}</span>;
  }

  if (!supabase) {
    return <main className="auth-shell"><section className="auth-card">
      <div className="brand-mark"><BrainCircuit size={24}/></div>
      <p className="eyebrow">STARTUP INTELLIGENCE LAB</p><h1>Connect your workspace</h1>
      <p className="auth-copy">The Supabase project configuration is missing from this frontend build.</p>
      <div className="auth-error">Missing browser-safe Supabase configuration.</div>
    </section></main>;
  }

  const page = pageMeta[activeView];
  const currentColumns = columns[activeView] || [];
  const pageCount = activeView === 'overview' ? startupPreview.length : filteredRows.length;

  return <main className="shell public-view unified-workspace">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><BrainCircuit size={22}/></div><div><b>STARTUP</b><span>INTELLIGENCE LAB</span></div></div>
      <div className="nav-section-label">WORKSPACE</div>
      <nav className="primary-nav">
        {primaryNavItems.map(({ id, label, icon: Icon }) => (
          <button type="button" key={id} className={activeView === id ? 'active' : ''} onClick={() => { setActiveView(id); setSearch(''); setShowLeadForm(false); setActiveReport(null); }}>
            <Icon size={17}/><span>{label}</span>{id === 'public-signals' ? <small>{summary.public_signal_count}</small> : null}
          </button>
        ))}
      </nav>
      <details className="tool-nav" open={researchToolItems.some(item => item.id === activeView)}>
        <summary><span>Research tools</span><ChevronDown size={15}/></summary>
        <nav>
          {researchToolItems.map(({ id, label, icon: Icon }) => (
            <button type="button" key={id} className={activeView === id ? 'active' : ''} onClick={() => { setActiveView(id); setSearch(''); setShowLeadForm(false); setActiveReport(null); }}>
              <Icon size={16}/><span>{label}</span>
            </button>
          ))}
        </nav>
      </details>
      <div className="side-foot">
        <span className="side-principle"><ShieldCheck size={14}/> Evidence before conviction</span>
        {session ? <>
          <small>{session.user.email}</small>
          <button className="side-signout" type="button" onClick={signOut}><LogOut size={14}/> Sign out</button>
        </> : <small>Open workspace · No login required</small>}
      </div>
    </aside>

    <section className="content">
      <header>
        <div><p className="eyebrow">{page.eyebrow}</p><h1>{page.title}</h1><p className="sub">{page.description}</p></div>
        <div className="header-actions">
          <div className={summary.data_status === 'connected' ? 'status live' : 'status'}><i/>{summary.data_status === 'connected' ? 'Database connected' : 'Workspace'}</div>
          <button className="icon-btn" onClick={() => activeView === 'overview' ? loadOverview(session?.access_token) : loadCollection(activeView, session?.access_token)} title="Refresh data"><RefreshCw size={16}/></button>

        </div>
      </header>

      {error && <div className="inline-alert"><CircleAlert size={17}/><span>{error}</span></div>}

      {activeView === 'overview' && <>
        <section className="partner-hero">
          <div className="partner-hero-main">
            <p className="eyebrow">INDIA · EARLY-STAGE COMPANY INTELLIGENCE</p>
            <h2>Find the startups worth a first conversation.</h2>
            <p>Discover emerging companies, validate the evidence, shortlist the strongest opportunities and reach the founders behind them.</p>
            <div className="partner-hero-actions">
              <button className="primary-btn" type="button" onClick={() => setActiveView('startup-radar')}>Explore Startup Radar <ArrowRight size={16}/></button>
              <button className="hero-text-btn" type="button" onClick={() => setActiveView('public-signals')}>Explore market news <ArrowUpRight size={15}/></button>
            </div>
          </div>
          <div className="partner-hero-side">
            <div className="hero-orbit"><span className="orbit-dot dot-a"/><span className="orbit-dot dot-b"/><span className="orbit-dot dot-c"/><div className="orbit-core"><BrainCircuit size={29}/></div></div>
            <div className="hero-side-caption"><span>THE INVESTMENT WORKFLOW</span><b>Discover <i>→</i> Screen <i>→</i> Shortlist <i>→</i> Founder</b></div>
          </div>
        </section>

        <section className="partner-kpi-strip" aria-label="Research coverage">
          <div className="partner-kpi"><span>Companies mapped</span><b>{Number(summary.startup_count || 0).toLocaleString('en-IN')}</b><small>Profiles across the radar</small></div>
          <div className="partner-kpi"><span>Company & market news</span><b>{Number(summary.public_signal_count || 0).toLocaleString('en-IN')}</b><small>Market activity captured</small></div>
          <div className="partner-kpi"><span>AI research reports</span><b>{Number(summary.completed_report_count || 0).toLocaleString('en-IN')}</b><small>Completed reports</small></div>
          <div className="partner-kpi partner-kpi-last"><span>Partner shortlist</span><b>{Number(decisions.length || 0).toLocaleString('en-IN')}</b><small>Your saved investment decisions</small></div>
        </section>

        <section className="partner-home-grid">
          <article className="partner-focus-card">
            <div className="partner-section-head">
              <div><p className="eyebrow">CURRENT SOURCING FOCUS</p><h3>AI-native & Consumer + AI</h3><p>Explore AI-native and consumer-AI companies in the tracked universe. Inspect product, traction, evidence, leadership and contact readiness before taking a view.</p></div>
              <button className="text-action" type="button" onClick={() => { setActiveView('startup-radar'); setSearch(''); }}>Open radar <ArrowUpRight size={14}/></button>
            </div>
            <div className="partner-company-list">
              {loadingData && <div className="partner-empty">Loading company coverage…</div>}
              {!loadingData && startupPreview.filter(company => ['AI Native','Consumer + AI'].includes(String(company.sector))).length === 0 && <div className="partner-empty">No AI-native or consumer-AI profiles are currently tagged in the tracked company universe.</div>}
              {startupPreview.filter(company => ['AI Native','Consumer + AI'].includes(String(company.sector))).slice(0,3).map((company,index) => (
                <button type="button" className="partner-company-row" key={String(company.id || index)} onClick={() => { setActiveView('startup-radar'); setSearch(String(company.name || '')); }}>
                  <span className="partner-company-monogram">{String(company.name || '?').trim().slice(0,1).toUpperCase()}</span>
                  <span className="partner-company-main"><b>{asText(company.name)}</b><small>{asText(company.description)}</small><em>{asText(company.headquarters)} <i>·</i> {asText(company.stage)}</em></span>
                  <span className="partner-company-state">{asText(company.research_confidence)} confidence <ArrowUpRight size={14}/></span>
                </button>
              ))}
              {!loadingData && startupPreview.filter(company => ['AI Native','Consumer + AI'].includes(String(company.sector))).length > 0 && <div className="partner-coverage-note">24 profiles across these two focus areas. Coverage records are not ranked recommendations.</div>}
            </div>
          </article>

          <aside className="partner-readiness-card">
            <div className="readiness-icon"><ShieldCheck size={19}/></div>
            <p className="eyebrow">DECISION READINESS</p>
            <h3>{summary.completed_report_count > 0 ? 'Research is available for review' : 'Research begins with a company update'}</h3>
            <p>{summary.completed_report_count > 0 ? 'Open a completed report to review the investment thesis, source citations, traction, market context and key risks.' : 'Choose an article and run AI research. The report is saved in this workspace so the team can review the same evidence and analysis.'}</p>
            <div className="readiness-progress">
              <div><span>Completed AI research</span><b>{Number(summary.completed_report_count || 0)}</b></div>
              <div className="readiness-track"><i style={{width: summary.completed_report_count > 0 ? '100%' : '0%'}}/></div>
            </div>
            <div className="readiness-footer"><span>{summary.incomplete_score_count} incomplete scores withheld</span><span>Evidence-first</span></div>
            <div className="readiness-dual-actions">
              <button type="button" className="readiness-link" onClick={() => setActiveView('research-reports')}>Open research reports <ArrowRight size={14}/></button>
              <button type="button" className="readiness-link" onClick={() => setActiveView('investment-shortlist')}>Partner shortlist <ArrowRight size={14}/></button>
            </div>
          </aside>
        </section>

        <section className="partner-bottom-grid">
          <article className="partner-signal-card">
            <div className="partner-section-head compact">
              <div><p className="eyebrow">WHAT CHANGED IN THE MARKET</p><h3>Latest company and market updates</h3></div>
              <button className="text-action" type="button" onClick={() => setActiveView('public-signals')}>Explore all updates <ArrowUpRight size={14}/></button>
            </div>
            <div className="partner-signal-list">
              {loadingData && <div className="partner-empty">Loading recent articles…</div>}
              {!loadingData && recentSignals.length === 0 && <div className="partner-empty">No recent articles are available.</div>}
              {recentSignals.slice(0,3).map((signal,index) => (
                <div className="partner-signal-row" key={String(signal.id || index)}>
                  <span className="partner-signal-date">{formatDate(signal.published_at)}</span>
                  <span className="partner-signal-main"><b>{asText(signal.article_title)}</b><small>{asText(signal.source_name)} · Public source · Not yet screened</small></span>
                  <button type="button" className="signal-inline-action" onClick={() => { setActiveView('public-signals'); setSearch(String(signal.article_title || '')); }}>Review article <ArrowRight size={13}/></button>
                </div>
              ))}
            </div>
          </article>
          <article className="partner-value-card">
            <p className="eyebrow">WHY THIS PRODUCT EXISTS</p>
            <h3>Less time assembling fragments. More time exercising investment judgement.</h3>
            <div className="value-flow"><span>Discover</span><i>→</i><span>Verify</span><i>→</i><span>Prioritise</span></div>
            <p>One workspace connects market updates, company profiles, source evidence, market trends and investment research—so the next diligence action is easier to see.</p>
            <button className="text-action" type="button" onClick={() => setActiveView('investment-research')}>Explore investment research <ArrowRight size={14}/></button>
          </article>
        </section>
      </>}

      {activeView !== 'overview' && <>
        <div className="collection-toolbar">
          <div><p className="eyebrow">{activeView === 'public-signals' ? 'INCOMING RESEARCH' : 'WORKSPACE MODULE'}</p><h3>{pageCount.toLocaleString('en-IN')} {activeView === 'public-signals' ? 'signals' : 'records'}</h3><p className="toolbar-description">{activeView === 'public-signals' ? 'Scan the headlines. Open the source. Research only the companies that merit attention.' : 'Search and review the records in this workspace module.'}</p></div>
          <div className="collection-actions">
            <div className="search-form"><Search size={15}/><input aria-label="Filter current records" placeholder={activeView === 'public-signals' ? 'Search companies, articles or publishers…' : 'Filter current records…'} value={search} onChange={e => setSearch(e.target.value)}/>{search && <button type="button" onClick={() => setSearch('')}>Clear</button>}</div>
            {activeView === 'discovery-queue' && <button className="primary-compact" onClick={() => setShowLeadForm(v => !v)}><Plus size={15}/> Add lead</button>}
          </div>
        </div>

        {activeView === 'discovery-queue' && showLeadForm && <form className="lead-form" onSubmit={createLead}>
          <div className="lead-form-title"><div><p className="eyebrow">NEW PUBLIC LEAD</p><h3>Add to discovery queue</h3></div><button className="icon-btn" type="button" onClick={() => setShowLeadForm(false)}><X size={16}/></button></div>
          <div className="lead-fields">
            <label>Company name<input required value={leadName} onChange={e => setLeadName(e.target.value)} placeholder="e.g. Acme AI"/></label>
            <label>Discovery URL<input type="url" value={leadUrl} onChange={e => setLeadUrl(e.target.value)} placeholder="https://…"/></label>
            <label>Source<input value={leadSource} onChange={e => setLeadSource(e.target.value)} placeholder="Company blog, funding article…"/></label>
            <label className="wide-field">Article context<textarea value={leadSignal} onChange={e => setLeadSignal(e.target.value)} placeholder="What about this article makes the company worth verifying?"/></label>
          </div>
          <button className="primary-btn" type="submit" disabled={busy}>{busy ? 'Saving lead…' : 'Save to discovery queue'}</button>
        </form>}

        {(activeView === 'public-signals' || activeView === 'research-reports') && activeReport && <section className="research-report">
          <div className="research-report-head">
            <div>
              <p className="eyebrow">AI-ASSISTED DRAFT DILIGENCE</p>
              <h3>{asText((activeReport.report as RowRecord).company_name)}</h3>
              <p>{asText((activeReport.report as RowRecord).description)}</p>
            </div>
            <button className="icon-btn" type="button" onClick={() => setActiveReport(null)} title="Close report"><X size={16}/></button>
          </div>
          {activeReport.status === 'failed' && <div className="inline-alert"><CircleAlert size={17}/><span>{asText(activeReport.error_summary || 'This research attempt failed. Retry from Public Signals.')}</span></div>}
          <div className="research-tags">
            <span>{asText((activeReport.report as RowRecord).sector)}</span>
            <span>{asText((activeReport.report as RowRecord).mandate_fit)}</span>
            <span>Confidence: {asText((activeReport.report as RowRecord).research_confidence)}</span>
            <span>Identity: {asText((activeReport.report as RowRecord).company_identity_status)}</span>
          </div>
          <div className="research-grid">
            <article><h4>Investment thesis</h4><p>{asText((activeReport.report as RowRecord).investment_thesis)}</p></article>
            <article><h4>Product and problem</h4><p>{asText((activeReport.report as RowRecord).product_and_problem)}</p></article>
            <article><h4>Market opportunity</h4><p>{asText((activeReport.report as RowRecord).market_opportunity)}</p></article>
            <article><h4>Business model</h4><p>{asText((activeReport.report as RowRecord).business_model)}</p></article>
            <article><h4>Traction evidence</h4><p>{asText((activeReport.report as RowRecord).traction_summary)}</p></article>
            <article><h4>Funding context</h4><p>{asText((activeReport.report as RowRecord).funding_summary)}</p></article>
            <article><h4>Competitive landscape</h4><p>{asText((activeReport.report as RowRecord).competitive_landscape)}</p></article>
            <article><h4>Key risks</h4><p>{Array.isArray((activeReport.report as RowRecord).key_risks) ? ((activeReport.report as RowRecord).key_risks as string[]).join(' • ') : 'Not established'}</p></article>
            <article><h4>Diligence questions</h4><p>{Array.isArray((activeReport.report as RowRecord).diligence_questions) ? ((activeReport.report as RowRecord).diligence_questions as string[]).join(' • ') : 'Not established'}</p></article>
          </div>
          <div className="research-evidence">
            <h4>Sources returned by live web research</h4>
            {(() => {
              const sourceContext = activeReport.source_context as RowRecord | undefined;
              return typeof sourceContext?.article_url === 'string' && sourceContext.article_url.startsWith('http')
                ? <p><a href={sourceContext.article_url} target="_blank" rel="noreferrer">Original source article: {asText(sourceContext.article_title)} <ArrowUpRight size={12}/></a></p>
                : null;
            })()}
            <div className="citation-list">
              {Array.isArray(activeReport.citations) && (activeReport.citations as RowRecord[]).map((item,index) => <a key={index} href={String(item.url)} target="_blank" rel="noreferrer">{asText(item.title)} <ArrowUpRight size={12}/></a>)}
            </div>
            <h4>Claim-level evidence</h4>
            {Array.isArray((activeReport.report as RowRecord).evidence) && ((activeReport.report as RowRecord).evidence as RowRecord[]).map((item,index) => <div className="evidence-item" key={index}>
              <p>{asText(item.claim)}</p><small>{item.company_reported ? 'Company-reported' : 'Third-party sourced'} · {asText(item.confidence)}</small>
              {typeof item.source_url === 'string' && item.source_url.startsWith('http') ? <a href={item.source_url} target="_blank" rel="noreferrer">{asText(item.source_title)} <ArrowUpRight size={12}/></a> : <span className="table-tag">Unverified source</span>}
            </div>)}
          </div>
          <p className="research-disclaimer">
            {asText(activeReport.note)} · Provider: {asText(activeReport.provider || 'OpenAI')} · Model: {asText(activeReport.model)}
            {activeReportUsage && <> · Web searches: {asText(activeReportUsage.web_search_calls)} · Tokens: {Number(activeReportUsage.total_tokens || 0).toLocaleString('en-IN')} · Estimated API usage: ${Number(activeReportUsage.estimated_cost_usd || 0).toFixed(5)}</>}
          </p>
        </section>}

        {activeView === 'public-signals' ? (
          <section className="signal-feed" aria-label="Public startup signals">
            {loadingData && <div className="feed-empty">Loading the discovery inbox…</div>}
            {!loadingData && filteredRows.length === 0 && <div className="feed-empty"><Rss size={24}/><b>No matching articles</b><span>Try a different search or clear the filter.</span></div>}
            {!loadingData && filteredRows.map((row,index) => (
              <article className="signal-card" key={String(row.id || index)}>
                <div className="signal-card-main">
                  <div className="signal-card-meta"><span className="publisher-label">{asText(row.source_name)}</span><span>·</span><span>{formatDate(row.published_at)}</span><span className="signal-status">{asText(row.status || 'New')}</span></div>
                  <h3>{asText(row.article_title)}</h3>
                  {row.article_snippet ? <p>{asText(row.article_snippet)}</p> : <p className="signal-muted">Open the original article to review the full article.</p>}
                  <div className="signal-card-actions">
                    {typeof row.article_url === 'string' && row.article_url.startsWith('http') ? <a className="source-link" href={row.article_url} target="_blank" rel="noreferrer">Read original source <ArrowUpRight size={13}/></a> : null}
                    <span className="signal-review-note">Unverified · Review before promotion</span>
                  </div>
                </div>
                <div className="signal-card-cta">
                  <span>COMPANY SCREENING</span>
                  <button className="primary-compact research-action" type="button" onClick={() => researchSignal(row)} disabled={researchingSignalId === String(row.id)}>
                    <Sparkles size={14}/>{researchingSignalId === String(row.id) ? 'Researching…' : 'Research with AI'}
                  </button>
                </div>
              </article>
            ))}
          </section>
        ) : activeView === 'startup-radar' ? (
          <section className="radar-workspace">
            <div className="radar-filter-bar">
              <div className="radar-filter-top">
                <div><p className="eyebrow">DISCOVERY FILTERS</p><b>Find your next investment opportunity</b></div>
                <div className="radar-layout-toggle">
                  <button type="button" className={radarLayout === 'cards' ? 'active' : ''} onClick={() => setRadarLayout('cards')}><LayoutGrid size={15}/> Cards</button>
                  <button type="button" className={radarLayout === 'table' ? 'active' : ''} onClick={() => setRadarLayout('table')}><List size={15}/> List</button>
                </div>
              </div>
              <div className="radar-filter-grid">
                <label>Sector
                  <select value={sectorFilter} onChange={e=>setSectorFilter(e.target.value)}>
                    <option value="">All sectors</option>{radarSectors.map(value=><option key={value} value={value}>{value}</option>)}
                  </select>
                </label>
                <label>Funding stage
                  <select value={stageFilter} onChange={e=>setStageFilter(e.target.value)}>
                    <option value="">All stages</option>{radarStages.map(value=><option key={value} value={value}>{value}</option>)}
                  </select>
                </label>
                <label>Mandate fit
                  <select value={fitFilter} onChange={e=>setFitFilter(e.target.value)}>
                    <option value="">Any fit</option>{radarFits.map(value=><option key={value} value={value}>{value}</option>)}
                  </select>
                </label>
                <label>Research confidence
                  <select value={confidenceFilter} onChange={e=>setConfidenceFilter(e.target.value)}>
                    <option value="">Any confidence</option>{radarConfidence.map(value=><option key={value} value={value}>{value}</option>)}
                  </select>
                </label>
                <label>Sort by
                  <select value={sortMode} onChange={e=>setSortMode(e.target.value)}>
                    <option value="recent">Recently added</option><option value="name">Company name</option><option value="confidence">Confidence</option><option value="stage">Funding stage</option>
                  </select>
                </label>
              </div>
              <div className="radar-saved-row">
                <div className="radar-saved-select"><Bookmark size={14}/>
                  <select aria-label="Saved searches" value={selectedSavedSearch} onChange={e=>applyRadarSearch(e.target.value)}>
                    <option value="">Saved searches</option>{savedSearches.map((item,index)=><option value={item.name} key={item.name + index}>{item.name}</option>)}
                  </select>
                </div>
                <input aria-label="Saved search name" value={savedSearchName} onChange={e=>setSavedSearchName(e.target.value)} placeholder="Name this search…"/>
                <button type="button" className="radar-save-button" onClick={saveRadarSearch} disabled={!search && !sectorFilter && !stageFilter && !fitFilter && !confidenceFilter}><Bookmark size={14}/> Save search</button>
                <button type="button" className="radar-clear-button" onClick={clearRadarFilters}>Clear filters</button>
              </div>
            </div>
            <div className="radar-results-head">
              <div><b>{filteredRows.length.toLocaleString('en-IN')}</b> companies <span>· {rows.length.toLocaleString('en-IN')} in the tracked universe</span></div>
              <span><Filter size={13}/> {filteredRows.length === rows.length ? 'All matching companies' : 'Filtered results'}</span>
            </div>
            {loadingData && <div className="empty-state">Loading startup profiles…</div>}
            {!loadingData && filteredRows.length === 0 && <div className="empty-state"><Building2 size={23}/><b>No companies match these filters</b><span>Clear one or more filters to widen your sourcing universe.</span></div>}
            {!loadingData && radarLayout === 'cards' && <div className="startup-card-grid">
              {filteredRows.map((row,index)=>{
                const id=String(row.id || '');
                const decision=decisionsByStartup.get(id);
                return <article className="startup-sourcing-card" key={id || index}>
                  <div className="startup-card-top">
                    <span className="startup-monogram">{String(row.name || '?').trim().slice(0,1).toUpperCase()}</span>
                    <div className="startup-card-badges">
                      <span className="startup-sector">{asText(row.sector)}</span>
                      {decision?.decision === 'recommended_for_diligence' ? <span className="decision-pill recommend">Partner review</span> : decision?.decision === 'watchlist' ? <span className="decision-pill watch">Watchlist</span> : null}
                    </div>
                  </div>
                  <button type="button" className="startup-card-title" onClick={()=>openStartup(row)}>{asText(row.name)} <ArrowUpRight size={14}/></button>
                  <p className="startup-card-description">{asText(row.description)}</p>
                  <div className="startup-card-meta"><span>{asText(row.stage)}</span><span>{asText(row.headquarters)}</span><span>{asText(row.mandate_fit)} fit</span></div>
                  <div className="startup-card-evidence">
                    <span className={String(row.research_confidence).toLowerCase()==='high'?'confidence-high':String(row.research_confidence).toLowerCase()==='medium'?'confidence-medium':'confidence-low'}><i/>{asText(row.research_confidence)} confidence</span>
                    <span>{asText(row.score_status || 'Not scored yet')}</span>
                  </div>
                  <div className="startup-card-actions">
                    <button type="button" className="startup-card-open" onClick={()=>openStartup(row)}>View company profile <ArrowRight size={14}/></button>
                    <button type="button" className="startup-card-track" onClick={()=>saveStartupDecision(id,'watchlist')} disabled={!id || savingDecision}>{decision?.decision==='watchlist'?'On watchlist':<><Bookmark size={13}/> Watchlist</>}</button>
                  </div>
                </article>;
              })}
            </div>}
            {!loadingData && radarLayout === 'table' && <div className="table-panel module-table radar-list-table">
              <div className="table-head" style={{gridTemplateColumns: "repeat(" + currentColumns.length + ", minmax(110px, 1fr))"}}>
                {currentColumns.map(col=><span key={col.key}>{col.label}</span>)}
              </div>
              {filteredRows.map((row,index)=><div className="table-row clickable-row" role="button" tabIndex={0} key={String(row.id||index)} onClick={()=>openStartup(row)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openStartup(row);}}} style={{gridTemplateColumns: "repeat(" + currentColumns.length + ", minmax(110px, 1fr))"}}>
                {currentColumns.map(col=><div className={col.wide?'wide-cell':''} key={col.key}>{col.key==='name'?<span className="company-table-name"><b>{asText(row.name)}</b><small>{asText(row.description)}</small></span>:renderValue(row,col.key)}</div>)}
              </div>)}
            </div>}
          </section>
        ) : activeView === 'investment-shortlist' ? (
          <section className="partner-shortlist">
            <div className="shortlist-overview">
              <div><b>{decisions.length}</b><span>Companies in your shortlist</span></div>
              <div><b>{decisions.filter(item=>item.decision==='recommended_for_diligence').length}</b><span>Recommended for partner review</span></div>
              <div><b>{decisions.filter(item=>item.decision==='watchlist').length}</b><span>On watchlist</span></div>
            </div>
            {loadingData && <div className="empty-state">Loading your shortlist…</div>}
            {!loadingData && decisions.length === 0 && <div className="shortlist-empty"><Bookmark size={25}/><h3>Your partner shortlist starts here.</h3><p>Use Startup Radar to add promising companies to your watchlist. After reviewing their evidence, move the strongest candidates to “Recommend for partner review”.</p><button type="button" className="primary-btn" onClick={()=>setActiveView('startup-radar')}>Explore Startup Radar <ArrowRight size={14}/></button></div>}
            {!loadingData && decisions.length>0 && <div className="shortlist-card-grid">
              {decisions.map((item,index)=>{
                const company=item.startups && typeof item.startups==='object'?item.startups as RowRecord:{};
                return <article className="shortlist-company-card" key={String(item.id||index)}>
                  <div className="shortlist-company-head"><span className="startup-monogram">{String(company.name||'?').slice(0,1).toUpperCase()}</span><div><p className="eyebrow">{asText(company.sector)}</p><h3>{asText(company.name)}</h3><small>{asText(company.stage)} · {asText(company.headquarters)}</small></div></div>
                  <span className={item.decision==='recommended_for_diligence'?'decision-pill recommend':item.decision==='watchlist'?'decision-pill watch':'decision-pill pass'}>{item.decision==='recommended_for_diligence'?'Recommended for partner review':item.decision==='watchlist'?'Watchlist':'Passed'}</span>
                  {item.rationale ? <p className="shortlist-rationale">{asText(item.rationale)}</p> : <p className="shortlist-rationale muted">No rationale added yet. Open the company profile to review the evidence and add your reasoning.</p>}
                  <div className="shortlist-company-actions">
                    <button type="button" className="startup-card-open" onClick={()=>openStartup({id:company.id,name:company.name,sector:company.sector,stage:company.stage,website:company.website})}>Open profile <ArrowRight size={14}/></button>
                    {item.decision==='recommended_for_diligence'&&<button type="button" className="contact-founder-shortcut" onClick={()=>openStartup({id:company.id,name:company.name,sector:company.sector,stage:company.stage,website:company.website})}><Mail size={13}/> Founder outreach</button>}
                    <button type="button" className="shortlist-remove" onClick={()=>removeStartupDecision(String(item.startup_id))} disabled={savingDecision}>Remove</button>
                  </div>
                </article>;
              })}
            </div>}
          </section>
        ) : (
          <div className="table-panel module-table">
            <div className="table-head" style={{gridTemplateColumns: "repeat(" + currentColumns.length + ", minmax(110px, 1fr))"}}>
              {currentColumns.map(col => <span key={col.key}>{col.label}</span>)}
            </div>
            {loadingData && <div className="empty-state">Loading records…</div>}
            {!loadingData && filteredRows.length === 0 && <div className="empty-state"><Layers3 size={22}/><b>No records in this view</b><span>{activeView === 'discovery-queue' ? 'Add a source article to start a verification workflow.' : 'Records will appear here as research is added.'}</span></div>}
            {!loadingData && filteredRows.map((row,index) => <div className="table-row" key={String(row.id || index)} style={{gridTemplateColumns: "repeat(" + currentColumns.length + ", minmax(110px, 1fr))"}}>
              {currentColumns.map(col => <div className={col.wide ? 'wide-cell' : ''} key={col.key}>{col.key === 'research_action' || col.key === 'open_report' ? <button className="primary-compact research-action" type="button" onClick={() => col.key === 'research_action' ? researchSignal(row) : openSavedResearchReport(row)} disabled={researchingSignalId === String(row.id)}><Sparkles size={14}/>{researchingSignalId === String(row.id) ? 'Opening…' : col.key === 'research_action' ? 'Research with AI' : 'View report'}</button> : <>{renderValue(row,col.key)}{col.key === 'name' || col.key === 'title' || col.key === 'company_name' ? <small>{String(row.id || '').slice(0,8)}</small> : null}</>}</div>)}
            </div>)}
          </div>
        )}
        <p className="module-footnote">{activeView === 'evidence' ? 'Imported source links are marked Unverified until independently checked.' : activeView === 'startup-radar' ? 'Historical scores are preserved, but imported score records remain evidence-incomplete until reassessed.' : activeView === 'public-signals' ? 'Generate a sourced company brief from an article. Reports remain drafts until human review.' : activeView === 'research-reports' ? 'Saved reports remain drafts until human review. Open a report to inspect its analysis and citations.' : 'Records are loaded from the Supabase database.'}</p>
      </>}

      {selectedStartup && <div className="drawer-backdrop startup-drawer-backdrop" onClick={() => {setSelectedStartup(null);setStartupDetail(null);setActiveFounder(null);setOutreachBody('');}}>
        <aside className="company-drawer startup-profile-drawer" role="dialog" aria-modal="true" aria-label="Startup company profile" onClick={e=>e.stopPropagation()}>
          <div className="drawer-head">
            <div>
              <p className="eyebrow">STARTUP PROFILE · INVESTMENT SCREENING</p>
              <h2>{asText(startupDetailRecord?.name || selectedStartup.name)}</h2>
              <p>{asText(startupDetailRecord?.description || selectedStartup.description)}</p>
            </div>
            <button className="icon-btn" type="button" aria-label="Close company profile" onClick={()=>{setSelectedStartup(null);setStartupDetail(null);setActiveFounder(null);setOutreachBody('');}}><X size={16}/></button>
          </div>
          {loadingStartupDetail && <div className="drawer-loading">Loading company, founder and evidence records…</div>}
          {!loadingStartupDetail && startupDetailRecord && <>
            <div className="drawer-meta">
              <span>{asText(startupDetailRecord.sector)}</span>
              <span>{asText(startupDetailRecord.stage)}</span>
              <span>{asText(startupDetailRecord.headquarters)}</span>
              <span>{asText(startupDetailRecord.mandate_fit)} mandate fit</span>
            </div>
            <div className="startup-profile-topline">
              <span><i/> {asText(startupDetailRecord.research_confidence)} research confidence</span>
              <span>{asText(startupDetailRecord.score_status || 'Not scored yet')}</span>
              {typeof startupDetailRecord.website === 'string' && startupDetailRecord.website.startsWith('http') ? <a href={startupDetailRecord.website} target="_blank" rel="noreferrer">Company website <ExternalLink size={12}/></a> : null}
            </div>

            <section className="profile-decision-panel">
              <div><p className="eyebrow">YOUR INVESTMENT DECISION</p><h3>{selectedDecision?.decision === 'recommended_for_diligence' ? 'Recommended for partner review' : selectedDecision?.decision === 'watchlist' ? 'On your watchlist' : selectedDecision?.decision === 'passed' ? 'Passed for now' : 'Not yet evaluated'}</h3><p>This is your review decision, not an automated investment recommendation. It is saved to your own browser workspace.</p></div>
              <label className="decision-rationale-field">Investment rationale<textarea rows={3} value={decisionRationale || String(selectedDecision?.rationale || '')} onChange={e=>setDecisionRationale(e.target.value)} placeholder="What makes this company worth a closer look? What needs to be true?"/></label>
              <div className="profile-decision-actions">
                <button type="button" className={selectedDecision?.decision === 'watchlist'?'selected':''} onClick={()=>saveStartupDecision(String(startupDetailRecord.id), 'watchlist', decisionRationale || String(selectedDecision?.rationale || ''))} disabled={savingDecision}><Bookmark size={14}/> Watchlist</button>
                <button type="button" className="recommend-decision" onClick={()=>saveStartupDecision(String(startupDetailRecord.id), 'recommended_for_diligence', decisionRationale || String(selectedDecision?.rationale || ''))} disabled={savingDecision}><CheckCircle2 size={14}/> Recommend for partner review</button>
                <button type="button" className={selectedDecision?.decision === 'passed'?'selected':''} onClick={()=>saveStartupDecision(String(startupDetailRecord.id), 'passed', decisionRationale || String(selectedDecision?.rationale || ''))} disabled={savingDecision}>Pass</button>
              </div>
              {savingDecision && <span className="decision-saving-note">Saving your decision…</span>}
            </section>

            <div className="drawer-section-grid">
              <section><h3>Product & problem</h3><p>{asText(startupDetailRecord.product_and_problem || startupDetailRecord.description)}</p></section>
              <section><h3>Founder background</h3><p>{asText(startupDetailRecord.founder_background)}</p></section>
              <section><h3>Target customer</h3><p>{asText(startupDetailRecord.target_customer)}</p></section>
              <section><h3>Business model & distribution</h3><p>{asText(startupDetailRecord.business_model)} · {asText(startupDetailRecord.distribution_strategy)}</p></section>
              <section><h3>Traction evidence</h3><p>{asText(startupDetailRecord.traction_signals)}</p></section>
              <section><h3>Competitive landscape</h3><p>{asText(startupDetailRecord.competitors)}</p></section>
              <section><h3>Investment thesis</h3><p>{asText(startupDetailRecord.why_interesting || startupDetailRecord.investment_thesis)}</p></section>
              <section><h3>Key risks</h3><p>{asText(startupDetailRecord.key_risks || startupDetailRecord.key_investment_risks)}</p></section>
            </div>

            <section className="founder-contact-section">
              <div className="founder-section-heading">
                <div><p className="eyebrow">FOUNDER & LEADERSHIP</p><h3>Who should you speak to?</h3><p>Publicly verifiable professional contact routes only. No guessed emails or private contact details.</p></div>
                <span className="founder-count">{startupFounders.length} people</span>
              </div>
              {startupFounders.length === 0 && <div className="founder-empty">No founder records are linked to this company yet. Run founder research after adding the company to your partner-review shortlist.</div>}
              {startupFounders.map((founder,index)=>{
                const profile=typeof founder.profile_url==='string' && founder.profile_url.startsWith('http') ? founder.profile_url : '';
                const email=typeof founder.public_email==='string' && founder.public_email.includes('@') ? founder.public_email : '';
                const contact=typeof founder.contact_url==='string' && founder.contact_url.startsWith('http') ? founder.contact_url : '';
                const source=typeof founder.contact_source_url==='string' && founder.contact_source_url.startsWith('http') ? founder.contact_source_url : '';
                const confidence=String(founder.contact_confidence || 'Not researched');
                return <article className="founder-contact-card" key={String(founder.id || index)}>
                  <span className="founder-avatar">{String(founder.name || '?').trim().slice(0,1).toUpperCase()}</span>
                  <div className="founder-contact-main">
                    <b>{asText(founder.name)}</b><small>{asText(founder.role)}</small>
                    <span className={confidence==='Verified'?'founder-verified':confidence==='Partially verified'?'founder-partial':'founder-not-found'}>{confidence==='Verified'?<CheckCircle2 size={12}/>:<ShieldCheck size={12}/>} {confidence}</span>
                    <div className="founder-contact-links">
                      {profile ? <a href={profile} target="_blank" rel="noreferrer"><Linkedin size={13}/> LinkedIn / profile</a> : null}
                      {email ? <a href={'mailto:'+email}><Mail size={13}/> {email}</a> : null}
                      {contact ? <a href={contact} target="_blank" rel="noreferrer"><ExternalLink size={13}/> Official contact</a> : null}
                      {source ? <a href={source} target="_blank" rel="noreferrer" className="contact-source-link">Contact source ↗</a> : null}
                    </div>
                  </div>
                  <button type="button" className="founder-draft-button" onClick={()=>startOutreach(founder)}><MessageSquare size={13}/> Draft outreach</button>
                </article>;
              })}
              {selectedDecision?.decision === 'recommended_for_diligence' ? <div className="founder-research-action">
                <div><b>Find verified public contacts</b><small>Search current public sources for founders, leadership and published business contact routes. Results are saved to this company profile.</small></div>
                <button type="button" className="primary-btn" onClick={researchFounderContacts} disabled={founderResearching}>{founderResearching?<><RefreshCw size={14}/> Researching contacts…</>:<><Search size={14}/> Research founder contacts</>}</button>
              </div> : <div className="founder-unlock-note"><ShieldCheck size={15}/> Mark this company “Recommend for partner review” to unlock the dedicated founder-contact research action.</div>}
            </section>

            <section className="drawer-evidence">
              <div className="drawer-section-title"><h3>Evidence & sources</h3><span>{Array.isArray(startupDetail?.evidence)?startupDetail.evidence.length:0} claims on file</span></div>
              {Array.isArray(startupDetail?.evidence) && startupDetail.evidence.length>0 ? (startupDetail.evidence as RowRecord[]).map((item,index)=><article className="drawer-evidence-item" key={String(item.id||index)}>
                <p>{asText(item.claim)}</p><div><span>{asText(item.source_type)}</span><span className="evidence-state">{asText(item.confidence)}</span><span>{item.company_reported?'Company reported':'Third-party / public'}</span></div>
                {typeof item.source_url==='string'&&item.source_url.startsWith('http')?<a href={item.source_url} target="_blank" rel="noreferrer">View source <ExternalLink size={12}/></a>:<span className="drawer-empty">No validated source URL attached.</span>}
              </article>) : <p className="drawer-empty">No claim-level evidence has been attached to this company yet.</p>}
            </section>

            {activeFounder && <section className="outreach-composer">
              <div className="outreach-composer-head"><div><p className="eyebrow">FOUNDER OUTREACH</p><h3>Prepare an introduction</h3><p>Review and personalise this message before sending. Nothing is sent automatically.</p></div><button className="icon-btn" type="button" onClick={()=>setActiveFounder(null)}><X size={15}/></button></div>
              <label>Subject<input value={outreachSubject} onChange={e=>setOutreachSubject(e.target.value)}/></label>
              <label>Message<textarea rows={8} value={outreachBody} onChange={e=>setOutreachBody(e.target.value)}/></label>
              <div className="outreach-composer-actions">
                <button type="button" className="primary-btn" onClick={copyOutreachDraft}><Copy size={14}/> {outreachCopied?'Copied':'Copy outreach draft'}</button>
                {typeof activeFounder.public_email==='string'&&activeFounder.public_email.includes('@')?<a className="outreach-mail-link" href={'mailto:'+encodeURIComponent(String(activeFounder.public_email))+'?subject='+encodeURIComponent(outreachSubject)+'&body='+encodeURIComponent(outreachBody)}><Mail size={14}/> Open email draft</a>:typeof activeFounder.contact_url==='string'&&activeFounder.contact_url.startsWith('http')?<a className="outreach-mail-link" href={String(activeFounder.contact_url)} target="_blank" rel="noreferrer"><ExternalLink size={14}/> Open official contact</a>:null}
              </div>
            </section>}
          </>}
        </aside>
      </div>}

      <footer>STARTUP INTELLIGENCE LAB <span>ONE WORKSPACE · INTERACTIVE RESEARCH · EVIDENCE BEFORE CONVICTION</span></footer>
    </section>
  </main>;
}

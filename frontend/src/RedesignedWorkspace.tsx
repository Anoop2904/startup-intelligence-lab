import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bookmark, Check, CheckCircle2,
  ChevronDown, CircleAlert, Clock3, Download, ExternalLink, FileText, Filter, Lightbulb,
  Linkedin, LogIn, LogOut, Mail, Plus, RefreshCw, Search, ShieldCheck, Sparkles,
  Target, TrendingUp, Users, X
} from 'lucide-react';
import { supabase, supabasePublishableKey } from './lib/supabase';
import './redesign.css';

type Row = Record<string, unknown>;
type View = 'week' | 'discover' | 'radar' | 'shortlist' | 'graveyard';
type DiscoverTab = 'signals' | 'reading' | 'trends';
type SavedView = {
  name: string;
  query: string;
  sector: string;
  stage: string;
  city: string;
  nextStep: string;
};
type ScoreLine = {
  key: string;
  label: string;
  weight: number;
  score: string;
  evidence: string;
  sourceUrl: string;
};
type ManualEditor = {
  oneLiner: string;
  recommendation: 'Meet' | 'Watch' | 'Pass';
  decisionReason: string;
  whyNow: string;
  biggestRisk: string;
  product: string;
  traction: string;
  founders: string;
  founderQuestions: string;
  myView: string;
  whatDifferent: string;
  confidence: 'High' | 'Medium' | 'Low' | 'Insufficient';
  scores: ScoreLine[];
  sourcesReviewed: boolean;
};

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://cxpmavjuqetrycdiskaj.supabase.co';
const API_BASE = SUPABASE_URL.endsWith('/') ? SUPABASE_URL.slice(0, -1) : SUPABASE_URL;
const API = import.meta.env.VITE_API_BASE_URL || API_BASE + '/functions/v1/startup-api';
const SAVED_VIEWS_KEY = 'sil-radar-saved-views-v2';
const TRACKED_KEY = 'sil-radar-tracked-startups-v1';
const DISMISSED_KEY = 'sil-dismissed-signals-v1';

const scoreWeights = [
  { key: 'team', label: 'Team', weight: 25 },
  { key: 'problem_market', label: 'Problem and market', weight: 20 },
  { key: 'product', label: 'Product', weight: 20 },
  { key: 'traction', label: 'Traction', weight: 15 },
  { key: 'defensibility', label: 'Defensibility', weight: 10 },
  { key: 'timing', label: 'Timing', weight: 10 },
];

function asRow(value: unknown): Row {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Row : {};
}

function valueOf(value: unknown, fallback = 'Not known yet'): string {
  if (value === null || value === undefined || value === '') return fallback;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return fallback;
  return String(value);
}

function listOf(value: unknown): Row[] {
  return Array.isArray(value) ? value.map(asRow) : [];
}

function formatDate(value: unknown): string {
  if (!value) return 'Date not known';
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return 'Date not known';
  return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

function getLocalArray<T>(key: string): T[] {
  try {
    const value = JSON.parse(window.localStorage.getItem(key) || '[]') as unknown;
    return Array.isArray(value) ? value as T[] : [];
  } catch {
    return [];
  }
}

function getWorkspaceId(): string {
  const key = 'sil-workspace-id-v1';
  try {
    const current = window.localStorage.getItem(key);
    if (current && /^[0-9a-f-]{36}$/i.test(current)) return current;
    const next = typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, char => {
          const random = Math.random() * 16 | 0;
          return (char === 'x' ? random : (random & 0x3 | 0x8)).toString(16);
        });
    window.localStorage.setItem(key, next);
    return next;
  } catch {
    return '00000000-0000-4000-8000-000000000001';
  }
}

function makeEmptyEditor(company: Row): ManualEditor {
  return {
    oneLiner: String(company.description || ''),
    recommendation: 'Watch',
    decisionReason: '',
    whyNow: '',
    biggestRisk: String(company.key_risks || company.key_investment_risks || ''),
    product: String(company.product_and_problem || company.description || ''),
    traction: String(company.traction_signals || ''),
    founders: String(company.founder_background || ''),
    founderQuestions: '',
    myView: '',
    whatDifferent: '',
    confidence: 'Insufficient',
    scores: scoreWeights.map(item => ({
      key: item.key,
      label: item.label,
      weight: item.weight,
      score: '',
      evidence: '',
      sourceUrl: '',
    })),
    sourcesReviewed: false,
  };
}

function extractedMentions(signal: Row): Row[] {
  return Array.isArray(signal.company_mentions) ? (signal.company_mentions as unknown[]).map(asRow).filter(item => String(item.name || '').trim()) : [];
}

function investableMentions(signal: Row): Row[] {
  return extractedMentions(signal).filter(item => item.is_investable_candidate === true);
}

function normaliseCompanyName(value: unknown): string {
  return String(value || '').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, ' ').trim();
}

function signalCompanyLabel(signal: Row, matched: Row | null = null): string {
  if (matched?.name) return String(matched.name);
  const mentions = extractedMentions(signal);
  if (mentions.length === 1) return String(mentions[0].name);
  if (mentions.length > 1) return mentions.slice(0, 2).map(item => String(item.name)).join(', ') + (mentions.length > 2 ? ' +' + (mentions.length - 2) : '');
  if (signal.article_classification === 'market_analysis') return 'Market insight';
  if (signal.article_classification === 'ecosystem_news') return 'Startup ecosystem update';
  if (signal.article_classification === 'not_startup_related') return 'General business coverage';
  if (signal.company_extraction_status === 'processing' || signal.company_extraction_status === 'pending') return 'Extracting company names…';
  if (signal.company_extraction_status === 'failed') return 'Company name review required';
  if (signal.company_extraction_status === 'completed') {
    if (signal.article_classification === 'market_analysis') return 'Market / industry coverage';
    if (signal.article_classification === 'ecosystem_news') return 'Startup ecosystem update';
    if (signal.article_classification === 'not_startup_related') return 'General business coverage';
    return 'Company name needs review';
  }
  return 'Company name extraction pending';
}

function matchCompany(signal: Row, companies: Row[]): Row | null {
  const haystack = (String(signal.article_title || '') + ' ' + String(signal.article_snippet || '')).toLowerCase();
  const matches = companies
    .filter(company => String(company.name || '').trim().length > 1)
    .sort((a, b) => String(b.name || '').length - String(a.name || '').length);
  const directMatch = matches.find(company => {
    const name = String(company.name || '').trim().toLowerCase();
    return name.length > 1 && haystack.includes(name);
  });
  if (directMatch) return directMatch;

  const extractedNames = extractedMentions(signal).flatMap(mention => [
    String(mention.name || ''),
    ...(Array.isArray(mention.aliases) ? mention.aliases.filter((alias): alias is string => typeof alias === 'string') : []),
  ]).map(normaliseCompanyName).filter(Boolean);
  return matches.find(company => extractedNames.includes(normaliseCompanyName(company.name))) || null;
}

function isMarketReading(signal: Row): boolean {
  const text = (String(signal.source_type || '') + ' ' + String(signal.article_title || '')).toLowerCase();
  return /(opinion|roundup|editorial|market reading|weekly recap|perspective)/.test(text);
}

function dateValue(row: Row): number {
  const raw = row.published_at || row.discovered_at || row.created_at;
  const time = raw ? new Date(String(raw)).getTime() : 0;
  return Number.isNaN(time) ? 0 : time;
}

function humanDecision(value: unknown): string {
  if (value === 'recommended_for_diligence' || value === 'Meet') return 'Meet';
  if (value === 'watchlist' || value === 'Watch') return 'Watch';
  if (value === 'passed' || value === 'Pass') return 'Pass';
  return 'New';
}

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value);
  return '"' + text.replace(/"/g, '""') + '"';
}

export default function RedesignedWorkspace() {
  const [session, setSession] = useState<Session | null>(null);
  const [workspaceId] = useState(() => getWorkspaceId());
  const [view, setView] = useState<View>('week');
  const [discoverTab, setDiscoverTab] = useState<DiscoverTab>('signals');
  const [summary, setSummary] = useState<Row>({});
  const [companies, setCompanies] = useState<Row[]>([]);
  const [signals, setSignals] = useState<Row[]>([]);
  const [decisions, setDecisions] = useState<Row[]>([]);
  const [reports, setReports] = useState<Row[]>([]);
  const [trends, setTrends] = useState<Row[]>([]);
  const [graveyard, setGraveyard] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [query, setQuery] = useState('');
  const [globalQuery, setGlobalQuery] = useState('');
  const [sectorFilter, setSectorFilter] = useState('Consumer + AI');
  const [stageFilter, setStageFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [nextStepFilter, setNextStepFilter] = useState('');
  const [sortMode, setSortMode] = useState('score');
  const [savedViews, setSavedViews] = useState<SavedView[]>(() => getLocalArray<SavedView>(SAVED_VIEWS_KEY));
  const [savedViewName, setSavedViewName] = useState('');
  const [selectedSavedView, setSelectedSavedView] = useState('');
  const [trackedStartupIds, setTrackedStartupIds] = useState<string[]>(() => getLocalArray<string>(TRACKED_KEY));
  const [trackedOnly, setTrackedOnly] = useState(false);
  const [dismissedSignalIds, setDismissedSignalIds] = useState<string[]>(() => getLocalArray<string>(DISMISSED_KEY));
  const [researchingSignalId, setResearchingSignalId] = useState('');
  const [savingDecision, setSavingDecision] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<Row | null>(null);
  const [companyDetail, setCompanyDetail] = useState<Row | null>(null);
  const [companyReport, setCompanyReport] = useState<Row | null>(null);
  const [loadingCompany, setLoadingCompany] = useState(false);
  const [decisionRationale, setDecisionRationale] = useState('');
  const [editor, setEditor] = useState<ManualEditor | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [publishingReport, setPublishingReport] = useState(false);
  const [signinOpen, setSigninOpen] = useState(false);
  const [signinEmail, setSigninEmail] = useState('');
  const [signinSending, setSigninSending] = useState(false);
  const [signinMessage, setSigninMessage] = useState('');
  const [extractingCompanies, setExtractingCompanies] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    try { window.localStorage.setItem(SAVED_VIEWS_KEY, JSON.stringify(savedViews)); } catch { /* optional browser preference */ }
  }, [savedViews]);

  useEffect(() => {
    try { window.localStorage.setItem(TRACKED_KEY, JSON.stringify(trackedStartupIds)); } catch { /* optional browser preference */ }
  }, [trackedStartupIds]);

  useEffect(() => {
    try { window.localStorage.setItem(DISMISSED_KEY, JSON.stringify(dismissedSignalIds)); } catch { /* optional browser preference */ }
  }, [dismissedSignalIds]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function apiFetch(path: string, init: RequestInit = {}) {
    const method = String(init.method || 'GET').toUpperCase();
    const retryable = method === 'GET';
    const maxAttempts = retryable ? 3 : 1;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 20000);
      try {
        const response = await fetch(API + path, {
          ...init,
          signal: init.signal || controller.signal,
          headers: {
            apikey: supabasePublishableKey,
            'X-Workspace-ID': workspaceId,
            ...(session?.access_token ? { Authorization: 'Bearer ' + session.access_token } : {}),
            ...(init.headers || {}),
          },
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          const message = String(payload.detail || 'The request could not be completed.');
          if (retryable && attempt < maxAttempts && (response.status === 429 || response.status >= 500)) {
            lastError = new Error(message);
            await new Promise(resolve => window.setTimeout(resolve, 450 * attempt));
            continue;
          }
          throw new Error(message);
        }
        return payload;
      } catch (reason) {
        lastError = reason instanceof Error
          ? reason
          : new Error('A network error interrupted the request.');
        if (!retryable || attempt >= maxAttempts) throw lastError;
        await new Promise(resolve => window.setTimeout(resolve, 450 * attempt));
      } finally {
        window.clearTimeout(timeout);
      }
    }
    throw lastError || new Error('The request could not be completed.');
  }

  async function loadWorkspace(showSpinner = true) {
    if (showSpinner) setLoading(true);
    setRefreshing(true);
    setError('');
    const endpoints = [
      '/api/dashboard/summary',
      '/api/startups?limit=100',
      '/api/source-items',
      '/api/startup-decisions',
      '/api/research-reports?limit=100',
      '/api/market-trends',
      '/api/graveyard',
    ];
    const results = await Promise.all(endpoints.map(path => apiFetch(path).then(data => ({ ok: true as const, data })).catch(reason => ({ ok: false as const, reason }))));
    const [summaryResult, companiesResult, signalsResult, decisionsResult, reportsResult, trendsResult, graveyardResult] = results;
    if (summaryResult.ok) setSummary(summaryResult.data);
    if (companiesResult.ok) setCompanies(Array.isArray(companiesResult.data.items) ? companiesResult.data.items : []);
    if (signalsResult.ok) setSignals(Array.isArray(signalsResult.data.items) ? signalsResult.data.items : []);
    if (decisionsResult.ok) setDecisions(Array.isArray(decisionsResult.data.items) ? decisionsResult.data.items : []);
    if (reportsResult.ok) setReports(Array.isArray(reportsResult.data.items) ? reportsResult.data.items : []);
    if (trendsResult.ok) setTrends(Array.isArray(trendsResult.data.items) ? trendsResult.data.items : []);
    if (graveyardResult.ok) setGraveyard(Array.isArray(graveyardResult.data.items) ? graveyardResult.data.items : []);
    const failed = results.find(result => !result.ok) as { ok: false; reason: unknown } | undefined;
    if (failed && results.every(result => !result.ok)) {
      setError(failed.reason instanceof Error ? failed.reason.message : 'Unable to connect to the research workspace.');
    } else if (failed) {
      setToast('Some workspace sections could not be refreshed.');
    }
    setLoading(false);
    setRefreshing(false);
  }

  useEffect(() => {
    void loadWorkspace(true);
    // The workspace is refreshed when an authenticated session changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.access_token, workspaceId]);

  const decisionsByStartup = useMemo(
    () => new Map(decisions.map(item => [String(item.startup_id || ''), item])),
    [decisions],
  );

  const reviewedReports = useMemo(
    () => reports.filter(item => item.status === 'completed' && item.human_reviewed === true),
    [reports],
  );

  const weekCards = useMemo(() => reviewedReports
    .map(report => {
      const startup = companies.find(company => String(company.id) === String(report.startup_id)) || {};
      return { report, startup, content: asRow(report.preview) };
    })
    .filter(item => item.startup.id)
    .sort((a, b) => dateValue(b.report) - dateValue(a.report))
    .slice(0, 3), [reviewedReports, companies]);

  const radarCities = useMemo(() => Array.from(new Set(companies
    .map(company => String(company.headquarters || '').trim())
    .filter(Boolean))).sort(), [companies]);

  const latestSignalFor = (company: Row): Row | null => {
    const name = String(company.name || '').trim().toLowerCase();
    if (!name) return null;
    return signals
      .filter(signal => {
        const text = (String(signal.article_title || '') + ' ' + String(signal.article_snippet || '')).toLowerCase();
        return text.includes(name);
      })
      .sort((a, b) => dateValue(b) - dateValue(a))[0] || null;
  };

  const filteredCompanies = useMemo(() => {
    let items = [...companies];
    if (query.trim()) {
      const needle = query.trim().toLowerCase();
      items = items.filter(company => (String(company.name || '') + ' ' + String(company.description || '')).toLowerCase().includes(needle));
    }
    if (trackedOnly) items = items.filter(company => trackedStartupIds.includes(String(company.id)));
    if (sectorFilter) items = items.filter(company => String(company.sector || '') === sectorFilter);
    if (stageFilter) items = items.filter(company => String(company.stage || '').toLowerCase().includes(stageFilter.toLowerCase()));
    if (cityFilter) items = items.filter(company => String(company.headquarters || '') === cityFilter);
    if (nextStepFilter) items = items.filter(company => humanDecision(decisionsByStartup.get(String(company.id))?.decision) === nextStepFilter);
    items.sort((a, b) => {
      if (sortMode === 'name') return String(a.name || '').localeCompare(String(b.name || ''));
      if (sortMode === 'recent') return dateValue(latestSignalFor(b) || b) - dateValue(latestSignalFor(a) || a);
      if (sortMode === 'confidence') return String(a.research_confidence || '').localeCompare(String(b.research_confidence || ''));
      return Number(b.score ?? -1) - Number(a.score ?? -1);
    });
    return items;
  }, [companies, query, sectorFilter, stageFilter, cityFilter, nextStepFilter, sortMode, decisionsByStartup, signals, trackedOnly, trackedStartupIds]);

  const companySignalGroups = useMemo(() => {
    const map = new Map<string, { company: Row | null; candidateName: string; items: Row[] }>();
    const companySignals = signals.filter(signal => {
      const classification = String(signal.article_classification || 'unclassified');
      const isCompanyArticle = classification === 'company_specific' || classification === 'multi_company_roundup';
      const isBroadReading = ['market_analysis', 'ecosystem_news', 'not_startup_related'].includes(classification)
        || (classification === 'unclassified' && isMarketReading(signal));
      return !isBroadReading && (isCompanyArticle || classification === 'unclassified' || classification === 'ecosystem_news')
        && !dismissedSignalIds.includes(String(signal.id));
    });
    for (const signal of companySignals) {
      const matched = matchCompany(signal, companies);
      const candidates = investableMentions(signal);
      const candidateName = !matched && candidates.length === 1 ? String(candidates[0].name) : '';
      const key = matched
        ? 'company:' + String(matched.id)
        : candidateName
          ? 'candidate:' + normaliseCompanyName(candidateName)
          : 'signal:' + String(signal.id);
      const existing = map.get(key) || { company: matched, candidateName, items: [] };
      existing.items.push(signal);
      map.set(key, existing);
    }
    return Array.from(map.values())
      .map(group => ({ ...group, items: group.items.sort((a, b) => dateValue(b) - dateValue(a)) }))
      .sort((a, b) => dateValue(b.items[0] || {}) - dateValue(a.items[0] || {}));
  }, [signals, companies, dismissedSignalIds]);

  const marketReading = useMemo(
    () => signals.filter(signal =>
      (isMarketReading(signal) || ['market_analysis', 'ecosystem_news', 'not_startup_related'].includes(String(signal.article_classification || '')))
      && !dismissedSignalIds.includes(String(signal.id))
    ).sort((a, b) => dateValue(b) - dateValue(a)),
    [signals, dismissedSignalIds],
  );

  const pendingCompanyExtractions = signals.filter(signal =>
    ['pending', 'failed'].includes(String(signal.company_extraction_status || ''))
  ).length;

  const decisionCount = (decision: string) => decisions.filter(item => item.decision === decision).length;
  const pipeline = {
    fresh: signals.filter(signal => !reports.some(report => report.source_item_id === signal.id)).length,
    researching: reports.filter(report => report.status === 'running').length,
    meet: decisionCount('recommended_for_diligence'),
    watch: decisionCount('watchlist'),
    pass: decisionCount('passed'),
  };

  async function openCompany(company: Row) {
    setSelectedCompany(company);
    setCompanyDetail(null);
    setCompanyReport(null);
    setDecisionRationale(String(decisionsByStartup.get(String(company.id))?.rationale || ''));
    setLoadingCompany(true);
    setError('');
    try {
      const detail = await apiFetch('/api/startups/' + encodeURIComponent(String(company.id)));
      setCompanyDetail(detail);
      const associated = reports.find(report => String(report.startup_id || '') === String(company.id) && report.status === 'completed' && report.human_reviewed === true)
        || reports.find(report => String(report.startup_id || '') === String(company.id) && report.status === 'completed');
      if (associated?.id) {
        const report = await apiFetch('/api/research-reports/' + encodeURIComponent(String(associated.id)));
        setCompanyReport(report);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load this company profile.');
    } finally {
      setLoadingCompany(false);
    }
  }

  function closeCompany() {
    setSelectedCompany(null);
    setCompanyDetail(null);
    setCompanyReport(null);
    setEditorOpen(false);
    setEditor(null);
  }

  async function saveDecision(startupId: string, decision: 'recommended_for_diligence' | 'watchlist' | 'passed', rationale = '') {
    setSavingDecision(true);
    setError('');
    try {
      await apiFetch('/api/startup-decisions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ startup_id: startupId, decision, rationale: rationale.slice(0, 1200) }),
      });
      const payload = await apiFetch('/api/startup-decisions');
      setDecisions(Array.isArray(payload.items) ? payload.items : []);
      setToast('Decision saved to your shortlist.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to save this decision.');
    } finally {
      setSavingDecision(false);
    }
  }

  async function removeDecision(startupId: string) {
    setSavingDecision(true);
    try {
      await apiFetch('/api/startup-decisions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ startup_id: startupId, decision: 'removed' }),
      });
      const payload = await apiFetch('/api/startup-decisions');
      setDecisions(Array.isArray(payload.items) ? payload.items : []);
      setToast('Company removed from your shortlist.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to remove this company.');
    } finally {
      setSavingDecision(false);
    }
  }

  async function researchSignal(signal: Row) {
    if (!supabase) {
      setError('Research is unavailable because Supabase is not configured.');
      return;
    }
    const id = String(signal.id || '');
    if (!id) return;
    setResearchingSignalId(id);
    setError('');
    try {
      const { data, error: invokeError } = await supabase.functions.invoke('startup-research', { body: { source_item_id: id } });
      if (invokeError) throw new Error(invokeError.message || 'Research could not be started.');
      if (!data?.report) throw new Error(data?.detail || 'The research engine returned no report.');
      setToast('Research report created. It will remain a draft until an analyst reviews it.');
      await loadWorkspace(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to research this article.');
    } finally {
      setResearchingSignalId('');
    }
  }

  function addToRadar(signal: Row) {
    const company = matchCompany(signal, companies);
    if (!company?.id) {
      setToast('No exact company match found. Research the article before tracking a company.');
      return;
    }
    const id = String(company.id);
    setTrackedStartupIds(current => current.includes(id) ? current : [id, ...current]);
    setToast(String(company.name || 'Company') + ' added to your Radar view on this browser.');
  }

  function dismissSignal(signal: Row) {
    const id = String(signal.id || '');
    if (!id) return;
    setDismissedSignalIds(current => current.includes(id) ? current : [id, ...current]);
    setToast('Article hidden in this browser.');
  }

  function saveRadarView() {
    const name = savedViewName.trim() || 'Saved view ' + (savedViews.length + 1);
    const next: SavedView = { name, query, sector: sectorFilter, stage: stageFilter, city: cityFilter, nextStep: nextStepFilter };
    setSavedViews(current => [next, ...current.filter(item => item.name !== name)].slice(0, 15));
    setSelectedSavedView(name);
    setSavedViewName('');
    setToast('Radar view saved on this browser.');
  }

  function applyRadarView(name: string) {
    setSelectedSavedView(name);
    const found = savedViews.find(item => item.name === name);
    if (!found) return;
    setTrackedOnly(false);
    setQuery(found.query);
    setSectorFilter(found.sector);
    setStageFilter(found.stage);
    setCityFilter(found.city);
    setNextStepFilter(found.nextStep);
  }

  function removeSavedView(name: string) {
    setSavedViews(current => current.filter(item => item.name !== name));
    if (selectedSavedView === name) setSelectedSavedView('');
    setToast('Saved view removed.');
  }

  function submitGlobalSearch() {
    const value = globalQuery.trim();
    if (!value) return;
    setQuery(value);
    setTrackedOnly(false);
    setSectorFilter('');
    setStageFilter('');
    setCityFilter('');
    setNextStepFilter('');
    setSelectedSavedView('');
    setView('radar');
  }

  function clearRadarFilters() {
    setQuery('');
    setTrackedOnly(false);
    setSectorFilter('');
    setStageFilter('');
    setCityFilter('');
    setNextStepFilter('');
    setSortMode('score');
    setSelectedSavedView('');
  }

  function exportRadarCsv() {
    const headers = ['Company', 'Description', 'Sector', 'Stage', 'Fit', 'Confidence', 'Next step', 'Latest update', 'Score'];
    const lines = filteredCompanies.map(company => {
      const decision = decisionsByStartup.get(String(company.id));
      const signal = latestSignalFor(company);
      return [
        company.name, company.description, company.sector, company.stage, company.mandate_fit,
        company.research_confidence, humanDecision(decision?.decision),
        signal?.article_title || '', company.score,
      ].map(csvCell).join(',');
    });
    const blob = new Blob([[headers.map(csvCell).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'startup-radar-shortlist.csv';
    anchor.click();
    URL.revokeObjectURL(url);
    setToast('Radar export downloaded.');
  }

  function openEditor() {
    const company = asRow(companyDetail?.startup || selectedCompany);
    setEditor(makeEmptyEditor(company));
    setEditorOpen(true);
  }

  function updateEditor<K extends keyof ManualEditor>(key: K, value: ManualEditor[K]) {
    setEditor(current => current ? { ...current, [key]: value } : current);
  }

  function updateScoreLine(index: number, key: keyof ScoreLine, value: string) {
    setEditor(current => current ? {
      ...current,
      scores: current.scores.map((line, lineIndex) => lineIndex === index ? { ...line, [key]: value } : line),
    } : current);
  }

  async function publishManualReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || !selectedCompany?.id) return;
    if (!session) {
      setEditorOpen(false);
      setSigninOpen(true);
      setSigninMessage('Sign in with an authorised workspace account to publish an analyst report.');
      return;
    }
    if (!editor.sourcesReviewed) {
      setError('Confirm that you have reviewed the sources before publishing.');
      return;
    }
    setPublishingReport(true);
    setError('');
    const reviewedAt = new Date().toISOString();
    const missingEvidencePoints = editor.scores
      .filter(line => !line.evidence.trim() || !line.sourceUrl.trim())
      .reduce((sum, line) => sum + line.weight, 0);
    const enteredScores = editor.scores.map(line => ({
      key: line.key,
      label: line.label,
      weight: line.weight,
      score: line.score === '' ? null : Number(line.score),
      evidence_note: line.evidence.trim() || null,
      source_url: line.sourceUrl.trim() || null,
      source_date: reviewedAt,
      source_status: editor.sourcesReviewed && line.sourceUrl.trim() ? 'Analyst checked' : 'Unverified',
      evidence_present: Boolean(line.evidence.trim() && line.sourceUrl.trim()),
    }));
    const citations = editor.scores
      .filter(line => line.sourceUrl.trim())
      .map(line => ({ title: line.label + ' evidence', url: line.sourceUrl.trim(), source_date: reviewedAt, status: 'Analyst checked' }));
    const scoreTotal = missingEvidencePoints > 40 || enteredScores.some(line => line.score === null)
      ? null
      : enteredScores.reduce((sum, line) => sum + Number(line.score || 0), 0);
    const payload = {
      startup_id: String(selectedCompany.id),
      company_name: String(asRow(companyDetail?.startup || selectedCompany).name || selectedCompany.name || ''),
      report: {
        report_type: 'manual_analyst_report',
        analyst_reviewed: true,
        sources_reviewed: editor.sourcesReviewed,
        one_liner: editor.oneLiner.trim() || null,
        recommendation: editor.recommendation,
        decision_reason: editor.decisionReason.trim(),
        why_now: editor.whyNow.trim(),
        biggest_risk: editor.biggestRisk.trim(),
        product: editor.product.trim(),
        traction: editor.traction.trim(),
        founders: editor.founders.trim(),
        founder_questions: editor.founderQuestions.split('\n').map(item => item.trim()).filter(Boolean),
        my_view: editor.myView.trim(),
        what_different_this_time: editor.whatDifferent.trim(),
        evidence: enteredScores.filter(line => line.evidence_present).map(line => ({ claim: line.evidence_note, source_url: line.source_url, source_type: 'Analyst-cited', company_reported: false, retrieved_at: reviewedAt, confidence: 'Analyst checked' })),
        confidence: editor.confidence,
        score_breakdown: enteredScores,
        evidence_missing_points: missingEvidencePoints,
        evidence_covered_points: 100 - missingEvidencePoints,
        total_score: scoreTotal,
      },
      citations,
    };
    try {
      await apiFetch('/api/manual-analyst-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      setEditorOpen(false);
      setEditor(null);
      setToast('Analyst report published and marked as human-reviewed.');
      await loadWorkspace(false);
      const reportPayload = await apiFetch('/api/startups/' + encodeURIComponent(String(selectedCompany.id)));
      setCompanyDetail(reportPayload);
      const refreshedReports = await apiFetch('/api/research-reports?limit=100');
      setReports(Array.isArray(refreshedReports.items) ? refreshedReports.items : []);
      const newest = (refreshedReports.items || []).find((item: Row) => String(item.startup_id) === String(selectedCompany.id) && item.human_reviewed === true);
      if (newest?.id) setCompanyReport(await apiFetch('/api/research-reports/' + encodeURIComponent(String(newest.id))));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to publish the analyst report.');
    } finally {
      setPublishingReport(false);
    }
  }

  async function sendSignInLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !signinEmail.trim()) return;
    setSigninSending(true);
    setSigninMessage('');
    const { error: signInError } = await supabase.auth.signInWithOtp({
      email: signinEmail.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    setSigninSending(false);
    setSigninMessage(signInError
      ? signInError.message
      : 'Check your email for a secure sign-in link. Only authorised workspace members can publish analyst reports.');
  }

  async function extractCompanyNames() {
    if (!supabase) {
      setError('Company extraction is unavailable because Supabase is not configured.');
      return;
    }
    if (!session) {
      setSigninOpen(true);
      setSigninMessage('Sign in as an administrator to run the company-name extraction backlog.');
      return;
    }
    setExtractingCompanies(true);
    setError('');
    try {
      const { data, error: invokeError } = await supabase.functions.invoke('daily-discovery', {
        body: { mode: 'extract_pending', limit: 25 },
      });
      if (invokeError) throw new Error(invokeError.message || 'Company extraction could not be started.');
      if (data?.detail || data?.error) throw new Error(String(data.detail || data.error));
      setToast(
        'Processed ' + Number(data?.processed || 0) + ' articles; extracted ' +
        Number(data?.candidates_added || 0) + ' new startup candidates. ' +
        Number(data?.remaining || 0) + ' articles remain.'
      );
      await loadWorkspace(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to extract company names.');
    } finally {
      setExtractingCompanies(false);
    }
  }

  async function signOut() {
    await supabase?.auth.signOut();
    setSession(null);
    setToast('Signed out.');
  }

  const isGraveyardAvailable = graveyard.length >= 5;
  const navItems: { id: View; label: string; icon: typeof Activity }[] = [
    { id: 'week', label: 'This week', icon: Activity },
    { id: 'discover', label: 'Discover', icon: Sparkles },
    { id: 'radar', label: 'Radar', icon: Target },
    { id: 'shortlist', label: 'Shortlist', icon: Bookmark },
    ...(isGraveyardAvailable ? [{ id: 'graveyard' as View, label: 'Graveyard', icon: ArrowDownRight }] : []),
  ];

  const selectedCompanyId = String(selectedCompany?.id || '');
  const activeDecision = decisionsByStartup.get(selectedCompanyId);
  const companyRecord = asRow(companyDetail?.startup || selectedCompany);
  const companyFounders = listOf(companyDetail?.founders);
  const companyEvidence = listOf(companyDetail?.evidence);
  const reportContent = asRow(companyReport?.report);
  const scoreRows = listOf(reportContent.score_breakdown);
  const reportEvidence = listOf(reportContent.evidence);
  const companyFailures = graveyard.filter(item => item.sector && item.sector === companyRecord.sector).slice(0, 3);
  const manualTotal = typeof reportContent.total_score === 'number' ? reportContent.total_score : null;
  const missingPoints = typeof reportContent.evidence_missing_points === 'number' ? reportContent.evidence_missing_points : null;

  function renderSignalActions(signal: Row, matched: Row | null, showResearch: boolean) {
    const id = String(signal.id || '');
    const tracked = Boolean(matched?.id && trackedStartupIds.includes(String(matched.id)));
    return <div className="sil-signal-actions">
      {showResearch && <button type="button" className="sil-button sil-button-primary sil-button-small" onClick={() => researchSignal(signal)} disabled={researchingSignalId === id}>
        <Sparkles size={14}/>{researchingSignalId === id ? 'Researching' : 'Research'}
      </button>}
      {showResearch && <button type="button" className="sil-button sil-button-secondary sil-button-small" onClick={() => addToRadar(signal)} disabled={!matched?.id || tracked}>
        <Plus size={14}/>{tracked ? 'In Radar' : 'Add to Radar'}
      </button>}
      <button type="button" className="sil-button sil-button-quiet sil-button-small" onClick={() => dismissSignal(signal)}>Dismiss</button>
    </div>;
  }

  return <div className="sil-app">
    <header className="sil-sidebar sil-app-header">
      <div className="sil-brand">
        <div className="sil-brand-mark"><Activity size={19}/></div>
        <div><b>Startup Intelligence</b><span>Lab · Investor workspace</span></div>
      </div>
      <nav className="sil-navigation" aria-label="Main navigation">
        {navItems.map(item => {
          const Icon = item.icon;
          return <button type="button" key={item.id} className={view === item.id ? 'active' : ''} aria-current={view === item.id ? 'page' : undefined} onClick={() => { setView(item.id); setError(''); }}>
            <Icon size={17}/><span>{item.label}</span>
            {item.id === 'discover' && signals.length > 0 ? <small>{signals.length}</small> : null}
          </button>;
        })}
      </nav>
      <div className="sil-sidebar-bottom">
        <div className="sil-sidebar-note"><ShieldCheck size={15}/><span>Evidence-led</span></div>
        {session ? <button type="button" className="sil-account-button" onClick={signOut}><LogOut size={15}/> Sign out</button>
          : <button type="button" className="sil-account-button" onClick={() => { setSigninOpen(true); setSigninMessage(''); }}><LogIn size={15}/> Analyst sign in</button>}
      </div>
    </header>

    <div className="sil-main">
      <header className="sil-topbar">
        <div className="sil-breadcrumb">India <span>/</span> Consumer AI <span>/</span> {navItems.find(item => item.id === view)?.label || 'Workspace'}</div>
        <form className="sil-global-search" onSubmit={event => { event.preventDefault(); submitGlobalSearch(); }}>
          <Search size={15}/>
          <input aria-label="Search all companies" value={globalQuery} onChange={event => setGlobalQuery(event.target.value)} placeholder="Search companies…" />
          <kbd>↵</kbd>
        </form>
        <div className="sil-topbar-actions">
          <span className="sil-data-counts">
            {Number(summary.startup_count || companies.length).toLocaleString('en-IN')} companies
            {' · '}{Number(summary.public_signal_count || signals.length).toLocaleString('en-IN')} articles
          </span>
          <button type="button" className="sil-icon-button" title="Refresh workspace" onClick={() => loadWorkspace(false)} disabled={refreshing}><RefreshCw size={16} className={refreshing ? 'sil-spin' : ''}/></button>
        </div>
      </header>

      {error && <div className="sil-alert"><CircleAlert size={17}/><span>{error}</span><button type="button" onClick={() => setError('')} aria-label="Dismiss error"><X size={15}/></button></div>}

      <main className="sil-page">
        {view === 'week' && <>
          <div className="sil-page-heading">
            <div><h1>Founders worth meeting this week</h1><p>Reviewed companies, the news behind the timing, and the risk to test first.</p></div>
            <button type="button" className="sil-button sil-button-secondary" onClick={() => setView('radar')}>Open Radar <ArrowRight size={15}/></button>
          </div>
          <section className="sil-pipeline" aria-label="Decision pipeline">
            {[
              { label: 'New articles', value: pipeline.fresh, tone: 'neutral' },
              { label: 'Researching', value: pipeline.researching, tone: 'neutral' },
              { label: 'Meet', value: pipeline.meet, tone: 'meet' },
              { label: 'Watch', value: pipeline.watch, tone: 'watch' },
              { label: 'Pass', value: pipeline.pass, tone: 'pass' },
            ].map(item => <div className="sil-pipeline-item" key={item.label}><span>{item.label}</span><b className={'tone-' + item.tone}>{item.value.toLocaleString('en-IN')}</b></div>)}
          </section>
          <section className="sil-section">
            <div className="sil-section-heading"><div><h2>Companies to discuss</h2><p>Only reports marked as human-reviewed appear here.</p></div><span className="sil-section-count">{weekCards.length} of 3</span></div>
            {loading && <div className="sil-empty"><RefreshCw size={18} className="sil-spin"/> Loading reviewed companies…</div>}
            {!loading && weekCards.length === 0 && <div className="sil-empty-card">
              <div className="sil-empty-icon"><FileText size={20}/></div>
              <div><b>No analyst-reviewed companies published yet</b><p>Research drafts stay out of the weekly shortlist until an analyst reviews and publishes a report from a company profile.</p></div>
              <button type="button" className="sil-button sil-button-primary" onClick={() => setView('radar')}>Open Radar <ArrowRight size={15}/></button>
            </div>}
            {!loading && weekCards.length > 0 && <div className="sil-week-grid">
              {weekCards.map(({ report, startup, content }, index) => {
                const currentDecision = decisionsByStartup.get(String(startup.id));
                const score = typeof content.total_score === 'number' ? content.total_score : null;
                const confidence = valueOf(content.confidence);
                return <article className={'sil-week-card ' + (index === 0 ? 'sil-week-card-featured' : '')} key={String(report.id)}>
                  <div className="sil-card-topline"><span>{valueOf(startup.sector)}</span><span>Reviewed {formatDate(report.created_at)}</span></div>
                  <button type="button" className="sil-company-name" onClick={() => openCompany(startup)}>{valueOf(startup.name)} <ArrowUpRight size={15}/></button>
                  <p className="sil-company-one-liner">{valueOf(content.one_liner, valueOf(startup.description))}</p>
                  <div className="sil-why-now"><span>Why now</span><p>{valueOf(content.why_now)}</p></div>
                  <div className="sil-risk-line"><span>Biggest risk</span><p>{valueOf(content.biggest_risk)}</p></div>
                  <div className="sil-card-score-row">
                    <div className="sil-score-mark">{score === null ? 'Not scored' : Math.round(score)}<small>{score === null ? 'No score' : '/ 100'}</small></div>
                    <div><b>{score === null ? 'Not enough evidence' : 'Evidence-backed score'}</b><small>Confidence: {confidence}</small></div>
                  </div>
                  <div className="sil-card-decision">{currentDecision ? <span className={'sil-decision-pill ' + humanDecision(currentDecision.decision).toLowerCase()}>{humanDecision(currentDecision.decision)}</span> : ['Meet', 'Watch', 'Pass'].includes(String(content.recommendation)) ? <span className={'sil-decision-pill ' + String(content.recommendation).toLowerCase()}>{String(content.recommendation)}</span> : <span className="sil-muted">No decision yet</span>}</div>
                  <div className="sil-card-actions">
                    <button type="button" className="sil-button sil-button-primary sil-button-small" onClick={() => saveDecision(String(startup.id), 'recommended_for_diligence', String(content.decision_reason || ''))} disabled={savingDecision}><CheckCircle2 size={14}/> Meet</button>
                    <button type="button" className="sil-button sil-button-secondary sil-button-small" onClick={() => saveDecision(String(startup.id), 'watchlist', String(content.decision_reason || ''))} disabled={savingDecision}>Watch</button>
                    <button type="button" className="sil-button sil-button-quiet sil-button-small" onClick={() => saveDecision(String(startup.id), 'passed', String(content.decision_reason || ''))} disabled={savingDecision}>Pass</button>
                  </div>
                </article>;
              })}
            </div>}
          </section>
          <section className="sil-section sil-what-changed">
            <div className="sil-section-heading"><div><h2>What changed</h2><p>The five most recent company and market articles.</p></div><button type="button" className="sil-text-link" onClick={() => { setView('discover'); setDiscoverTab('signals'); }}>All updates <ArrowRight size={14}/></button></div>
            {signals.length === 0 && !loading && <div className="sil-empty">No new articles have been collected yet.</div>}
            {signals.slice().sort((a, b) => dateValue(b) - dateValue(a)).slice(0, 5).map(signal => {
              const matched = matchCompany(signal, companies);
              return <article className="sil-change-row" key={String(signal.id)}>
                <span className="sil-change-date">{formatDate(signal.published_at || signal.discovered_at)}</span>
                <div className="sil-change-main"><b>{valueOf(signal.article_title)}</b><small>{signalCompanyLabel(signal, matched)} · {valueOf(signal.source_name)}</small></div>
                {typeof signal.article_url === 'string' && signal.article_url.startsWith('http') ? <a href={signal.article_url} target="_blank" rel="noreferrer" className="sil-source-link">Source <ArrowUpRight size={13}/></a> : <span className="sil-muted">Source not known</span>}
              </article>;
            })}
          </section>
        </>}

        {view === 'discover' && <>
          <div className="sil-page-heading">
            <div><h1>Discover</h1><p>Company names are extracted from article text, backed by source quotes, then queued for verification before Radar promotion.</p></div>
            <button type="button" className="sil-button sil-button-primary" onClick={extractCompanyNames} disabled={extractingCompanies || pendingCompanyExtractions === 0}>
              <Sparkles size={15}/>{extractingCompanies ? 'Extracting names…' : 'Extract names' + (pendingCompanyExtractions ? ' (' + pendingCompanyExtractions + ')' : '')}
            </button>
          </div>
          <div className="sil-tabs" role="tablist" aria-label="Discover sections">
            <button type="button" role="tab" aria-selected={discoverTab === 'signals'} className={discoverTab === 'signals' ? 'active' : ''} onClick={() => setDiscoverTab('signals')}>Company updates <span>{companySignalGroups.length}</span></button>
            <button type="button" role="tab" aria-selected={discoverTab === 'reading'} className={discoverTab === 'reading' ? 'active' : ''} onClick={() => setDiscoverTab('reading')}>Market reading <span>{marketReading.length}</span></button>
            <button type="button" role="tab" aria-selected={discoverTab === 'trends'} className={discoverTab === 'trends' ? 'active' : ''} onClick={() => setDiscoverTab('trends')}>Trends <span>{trends.length}</span></button>
          </div>
          {discoverTab === 'signals' && <>
            <div className="sil-inline-note"><ShieldCheck size={15}/> AI reads the article text and extracts named companies with supporting quotes. Private startup candidates are queued for analyst verification; public companies, investors and market commentary stay distinct. {pendingCompanyExtractions > 0 ? pendingCompanyExtractions + ' articles await extraction.' : 'All queued articles have been processed.'}</div>
            {companySignalGroups.length === 0 && <div className="sil-empty-card"><div><b>No company updates to show</b><p>New articles will appear here when they are collected. Dismissed items are hidden only in this browser.</p></div></div>}
            <div className="sil-discover-list">
              {companySignalGroups.map(group => {
                const latest = group.items[0] || {};
                const matched = group.company;
                return <article className="sil-discover-row" key={matched ? String(matched.id) : String(latest.id)}>
                  <div className="sil-discover-date">{formatDate(latest.published_at || latest.discovered_at)}</div>
                  <div className="sil-discover-content">
                    <div className="sil-discover-meta"><span>{valueOf(latest.source_name)}</span><span>{group.items.length > 1 ? group.items.length + ' articles' : 'Latest article'}</span></div>
                    <h3>{matched ? valueOf(matched.name) : group.candidateName || signalCompanyLabel(latest)}</h3>
                    <p>{valueOf(latest.article_title)}</p>
                    {matched && <small>{valueOf(matched.description)}</small>}
                    {extractedMentions(latest).length > 0 && <div className="sil-company-mentions">
                      <span className="sil-company-mentions-label">Companies in article</span>
                      {extractedMentions(latest).slice(0, 6).map((mention, index) => <span className={mention.is_investable_candidate ? 'sil-company-mention candidate' : 'sil-company-mention'} key={String(mention.name) + index}>
                        {String(mention.name)}{mention.is_investable_candidate ? ' · candidate' : ''}
                      </span>)}
                    </div>}
                    {latest.company_extraction_status === 'completed' && extractedMentions(latest).length > 0 && <small className="sil-extraction-proof">
                      {String(extractedMentions(latest)[0].confidence || 'low').toUpperCase()} confidence · source quote attached
                    </small>}
                    {latest.company_extraction_status === 'failed' && <small className="sil-extraction-error">Company extraction failed. Use “Extract names” to retry.</small>}
                    {typeof latest.article_url === 'string' && latest.article_url.startsWith('http') ? <a href={latest.article_url} target="_blank" rel="noreferrer" className="sil-source-link">Open source <ArrowUpRight size={13}/></a> : null}
                    {group.items.length > 1 && <details className="sil-older-signals"><summary>View {group.items.length - 1} earlier articles</summary>
                      {group.items.slice(1).map(item => <div className="sil-older-signal" key={String(item.id)}><span>{formatDate(item.published_at || item.discovered_at)}</span><b>{valueOf(item.article_title)}</b>{typeof item.article_url === 'string' && item.article_url.startsWith('http') ? <a href={item.article_url} target="_blank" rel="noreferrer">Source <ArrowUpRight size={12}/></a> : null}</div>)}
                    </details>}
                  </div>
                  {renderSignalActions(latest, matched, true)}
                </article>;
              })}
            </div>
          </>}
          {discoverTab === 'reading' && <>
            <div className="sil-inline-note"><BookOpenIcon/> Roundups, opinion and editorial reading are kept separate from company-specific research.</div>
            {marketReading.length === 0 && <div className="sil-empty">No items are tagged as opinion or roundup content yet.</div>}
            <div className="sil-reading-grid">
              {marketReading.map(item => <article className="sil-reading-card" key={String(item.id)}>
                <div className="sil-discover-meta"><span>{valueOf(item.source_name)}</span><span>{formatDate(item.published_at || item.discovered_at)}</span></div>
                <h3>{valueOf(item.article_title)}</h3><p>{valueOf(item.article_snippet, 'No summary available from the source record.')}</p>
                {extractedMentions(item).length > 0 && <div className="sil-company-mentions">
                  <span className="sil-company-mentions-label">Companies mentioned</span>
                  {extractedMentions(item).slice(0, 8).map((mention, index) => <span className="sil-company-mention" key={String(mention.name) + index}>{String(mention.name)}</span>)}
                </div>}
                {typeof item.article_url === 'string' && item.article_url.startsWith('http') ? <a href={item.article_url} target="_blank" rel="noreferrer" className="sil-source-link">Read market piece <ArrowUpRight size={13}/></a> : null}
                <button type="button" className="sil-button sil-button-quiet sil-button-small" onClick={() => dismissSignal(item)}>Dismiss</button>
              </article>)}
            </div>
          </>}
          {discoverTab === 'trends' && <>
            {trends.length === 0 && <div className="sil-empty">No market trends have been published yet.</div>}
            <div className="sil-trend-list">
              {trends.map(trend => <article className="sil-trend-row" key={String(trend.id)}>
                <div className="sil-trend-icon"><TrendingUp size={17}/></div>
                <div><div className="sil-discover-meta"><span>{valueOf(trend.sector)}</span><span>{formatDate(trend.observed_at || trend.created_at)}</span></div><h3>{valueOf(trend.title)}</h3><p>{valueOf(trend.trend_summary)}</p><b>Why it matters</b><p>{valueOf(trend.market_implication)}</p>
                  {typeof trend.source_url === 'string' && trend.source_url.startsWith('http') ? <a href={trend.source_url} target="_blank" rel="noreferrer" className="sil-source-link">Open source <ArrowUpRight size={13}/></a> : <span className="sil-muted">Source not known yet</span>}
                </div>
              </article>)}
            </div>
          </>}
        </>}

        {view === 'radar' && <>
          <div className="sil-page-heading"><div><h1>Startup Radar</h1><p>Filter the tracked universe, inspect the evidence, and set the next diligence step.</p></div><button type="button" className="sil-button sil-button-secondary" onClick={exportRadarCsv}><Download size={15}/> Export CSV</button></div>
          <section className="sil-radar-toolbar">
            <div className="sil-radar-search"><Search size={16}/><input aria-label="Search companies" placeholder="Search companies or descriptions…" value={query} onChange={event => setQuery(event.target.value)}/>{query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search"><X size={14}/></button>}</div>
            <div className="sil-filter-chips">
              <button type="button" className={sectorFilter === 'Consumer + AI' ? 'active' : ''} onClick={() => setSectorFilter(sectorFilter === 'Consumer + AI' ? '' : 'Consumer + AI')}>Consumer AI</button>
              <button type="button" className={stageFilter === 'Seed' ? 'active' : ''} onClick={() => setStageFilter(stageFilter === 'Seed' ? '' : 'Seed')}>Seed</button>
              <button type="button" className={stageFilter === 'Series A' ? 'active' : ''} onClick={() => setStageFilter(stageFilter === 'Series A' ? '' : 'Series A')}>Series A</button>
              <button type="button" className={trackedOnly ? 'active' : ''} onClick={() => setTrackedOnly(current => !current)}>Tracked only</button>
            </div>
            <div className="sil-filter-grid">
              <label>City<select value={cityFilter} onChange={event => setCityFilter(event.target.value)}><option value="">All cities</option>{radarCities.map(city => <option key={city} value={city}>{city}</option>)}</select></label>
              <label>Next step<select value={nextStepFilter} onChange={event => setNextStepFilter(event.target.value)}><option value="">All decisions</option><option value="Meet">Meet</option><option value="Watch">Watch</option><option value="Pass">Pass</option><option value="New">New</option></select></label>
              <label>Sort by<select value={sortMode} onChange={event => setSortMode(event.target.value)}><option value="score">Fit score</option><option value="recent">Latest update</option><option value="name">Company name</option><option value="confidence">Confidence</option></select></label>
            </div>
            <div className="sil-saved-views">
              <div><Bookmark size={14}/><select aria-label="Saved views" value={selectedSavedView} onChange={event => applyRadarView(event.target.value)}><option value="">Saved views ({savedViews.length})</option>{savedViews.map((item, index) => <option value={item.name} key={item.name + index}>{item.name}</option>)}</select></div>
              {selectedSavedView && <button type="button" className="sil-saved-view-remove" onClick={() => removeSavedView(selectedSavedView)} aria-label={'Delete saved view ' + selectedSavedView} title="Delete saved view"><X size={13}/></button>}
              <input value={savedViewName} onChange={event => setSavedViewName(event.target.value)} placeholder="Name this view"/>
              <button type="button" className="sil-button sil-button-secondary sil-button-small" onClick={saveRadarView}><Bookmark size={13}/> Save view</button>
              <button type="button" className="sil-button sil-button-quiet sil-button-small" onClick={clearRadarFilters}>Clear filters</button>
            </div>
          </section>
          {trackedStartupIds.length > 0 && <div className="sil-tracked-strip"><b>Tracked from Discover</b><span>{trackedStartupIds.filter(id => companies.some(company => String(company.id) === id)).length} companies saved on this browser</span><button type="button" onClick={() => setTrackedStartupIds([])}>Clear</button></div>}
          <div className="sil-table-summary"><span><b>{filteredCompanies.length.toLocaleString('en-IN')}</b> companies</span><span>{companies.length.toLocaleString('en-IN')} in the tracked universe</span><span><Filter size={13}/> Filters update the list instantly</span></div>
          {loading && <div className="sil-empty">Loading company profiles…</div>}
          {!loading && filteredCompanies.length === 0 && <div className="sil-empty-card"><div><b>No companies match these filters</b><p>Clear a filter or change the default Consumer AI view to explore the wider company universe.</p></div><button type="button" className="sil-button sil-button-secondary" onClick={clearRadarFilters}>Clear filters</button></div>}
          {!loading && filteredCompanies.length > 0 && <div className="sil-radar-table-wrap">
            <div className="sil-radar-mobile-list">
              {filteredCompanies.map(company => {
                const decision = decisionsByStartup.get(String(company.id));
                const signal = latestSignalFor(company);
                const tracked = trackedStartupIds.includes(String(company.id));
                return <button type="button" className="sil-radar-mobile-card" key={'mobile-' + String(company.id)} onClick={() => openCompany(company)}>
                  <div className="sil-radar-mobile-title"><span className="sil-company-avatar">{String(company.name || '?').trim().slice(0, 1).toUpperCase()}</span><span><b>{valueOf(company.name)}</b><small>{valueOf(company.description)}</small></span><ArrowUpRight size={15}/></div>
                  <div className="sil-radar-mobile-meta"><span>{valueOf(company.sector)}</span><span>{valueOf(company.stage)}</span>{tracked && <span className="sil-tracked-label">Tracked</span>}</div>
                  <div className="sil-radar-mobile-stats"><span><small>Mandate fit</small><b>{valueOf(company.mandate_fit, 'Not known yet')}</b></span><span><small>Confidence</small><b>{valueOf(company.research_confidence)}</b></span><span><small>Next step</small><b><span className={'sil-decision-pill ' + humanDecision(decision?.decision).toLowerCase()}>{humanDecision(decision?.decision)}</span></b></span></div>
                  <div className="sil-radar-mobile-signal">{signal ? 'Latest article · ' + formatDate(signal.published_at || signal.discovered_at) : 'No recent article found'}</div>
                </button>;
              })}
            </div>
            <table className="sil-radar-table">
              <thead><tr><th>Company</th><th>Sector</th><th>Stage</th><th>Fit</th><th>Confidence</th><th>Next step</th><th>Latest update</th></tr></thead>
              <tbody>
                {filteredCompanies.map(company => {
                  const decision = decisionsByStartup.get(String(company.id));
                  const signal = latestSignalFor(company);
                  const tracked = trackedStartupIds.includes(String(company.id));
                  return <tr key={String(company.id)} onClick={() => openCompany(company)} tabIndex={0} onKeyDown={event => { if (event.key === 'Enter') openCompany(company); }}>
                    <td><button type="button" className="sil-table-company" onClick={event => { event.stopPropagation(); openCompany(company); }}><span className="sil-company-avatar">{String(company.name || '?').trim().slice(0, 1).toUpperCase()}</span><span><b>{valueOf(company.name)}</b><small>{valueOf(company.description)}</small></span></button>{tracked && <span className="sil-tracked-label">Tracked</span>}</td>
                    <td>{valueOf(company.sector)}</td>
                    <td>{valueOf(company.stage)}</td>
                    <td><span className="sil-fit-value">{valueOf(company.mandate_fit, 'Not known yet')}</span></td>
                    <td>{valueOf(company.research_confidence)}</td>
                    <td><span className={'sil-decision-pill ' + humanDecision(decision?.decision).toLowerCase()}>{humanDecision(decision?.decision)}</span></td>
                    <td>{signal ? <span className="sil-last-signal"><b>{formatDate(signal.published_at || signal.discovered_at)}</b><small>{valueOf(signal.article_title)}</small></span> : <span className="sil-muted">Not known yet</span>}</td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>}
        </>}

        {view === 'shortlist' && <>
          <div className="sil-page-heading"><div><h1>Partner Shortlist</h1><p>Keep the decision and its rationale visible. Move each company when the evidence changes.</p></div><button type="button" className="sil-button sil-button-secondary" onClick={() => setView('radar')}>Add from Radar <Plus size={15}/></button></div>
          <div className="sil-shortlist-columns">
            {[
              { key: 'recommended_for_diligence', label: 'Meet', description: 'Prioritise a founder conversation.' },
              { key: 'watchlist', label: 'Watch', description: 'Keep monitoring the evidence.' },
              { key: 'passed', label: 'Pass', description: 'Not a priority at this stage.' },
            ].map(column => {
              const items = decisions.filter(item => item.decision === column.key);
              return <section className={'sil-shortlist-column ' + column.label.toLowerCase()} key={column.key}>
                <div className="sil-shortlist-column-head"><div><h2>{column.label}</h2><p>{column.description}</p></div><b>{items.length}</b></div>
                {items.length === 0 && <div className="sil-column-empty">No companies in this lane.</div>}
                {items.map(item => {
                  const company = asRow(item.startups);
                  return <article className="sil-shortlist-card" key={String(item.id)}>
                    <div className="sil-discover-meta"><span>{valueOf(company.sector)}</span><span>{formatDate(item.updated_at)}</span></div>
                    <h3>{valueOf(company.name)}</h3><p>{valueOf(company.description)}</p>
                    <div className="sil-shortlist-rationale"><b>Decision rationale</b><p>{valueOf(item.rationale)}</p><small>Next action: {item.decision === 'recommended_for_diligence' ? 'Prepare a focused founder conversation.' : item.decision === 'watchlist' ? 'Revisit when a new development or milestone is verified.' : 'Reconsider only if new evidence changes the thesis.'}</small></div>
                    <button type="button" className="sil-text-link" onClick={() => openCompany(company)}>Open company <ArrowRight size={14}/></button>
                    <button type="button" className="sil-remove-link" onClick={() => removeDecision(String(item.startup_id))} disabled={savingDecision}>Remove from shortlist</button>
                  </article>;
                })}
              </section>;
            })}
          </div>
        </>}

        {view === 'graveyard' && <>
          <div className="sil-page-heading"><div><h1>Startup Graveyard</h1><p>Documented failures and pivots, with the lesson that matters for today's screening decisions.</p></div><span className="sil-section-count">{graveyard.length} sourced cases</span></div>
          {graveyard.length < 5 ? <div className="sil-empty">The Graveyard appears after five sourced cases are available. No cases have been added to fill the gap.</div> : <div className="sil-graveyard-grid">
            {graveyard.map(item => {
              const similar = companies.filter(company => company.sector && company.sector === item.sector).slice(0, 3);
              const links = Array.isArray(item.evidence_urls) ? item.evidence_urls as unknown[] : [];
              return <article className="sil-graveyard-card" key={String(item.id)}>
                <div className="sil-discover-meta"><span>{valueOf(item.sector)}</span><span>{valueOf(item.outcome, valueOf(item.closure_status))}</span></div>
                <h3>{valueOf(item.company_name)}</h3><p>{valueOf(item.original_product)}</p>
                <div className="sil-graveyard-facts"><span>Founded <b>{valueOf(item.founded_year)}</b></span><span>Shutdown or pivot <b>{valueOf(item.shutdown_or_pivot_year || item.shutdown_date)}</b></span><span>Last stage <b>{valueOf(item.last_known_stage)}</b></span></div>
                <div><b>What happened</b><p>{valueOf(item.reason || item.documented_failure_factors)}</p></div>
                <div><b>Lesson</b><p>{valueOf(item.lessons_for_founders_and_investors)}</p></div>
                <div className="sil-failure-context"><b>Funding</b><p>Not known yet. No funding figure is stored in this case record.</p></div>
                {links.length > 0 && <div className="sil-graveyard-sources"><b>Sources</b>{links.slice(0, 4).map((link, index) => typeof link === 'string' && link.startsWith('http') ? <a key={index} href={link} target="_blank" rel="noreferrer">Source {index + 1} <ArrowUpRight size={12}/></a> : null)}</div>}
                {similar.length > 0 && <div className="sil-similar-links"><b>Radar companies in this sector</b>{similar.map(company => <button type="button" key={String(company.id)} onClick={() => openCompany(company)}>{valueOf(company.name)} <ArrowUpRight size={12}/></button>)}</div>}
              </article>;
            })}
          </div>}
        </>}
      </main>
    </div>

    {selectedCompany && <div className="sil-overlay" onClick={closeCompany}>
      <aside className="sil-company-drawer" role="dialog" aria-modal="true" aria-label="Company investment profile" onClick={event => event.stopPropagation()}>
        <div className="sil-drawer-header">
          <div><div className="sil-discover-meta"><span>{valueOf(companyRecord.sector)}</span><span>{valueOf(companyRecord.stage)}</span><span>{valueOf(companyRecord.headquarters)}</span></div><h2>{valueOf(companyRecord.name)}</h2><p>{valueOf(companyRecord.description)}</p></div>
          <button type="button" className="sil-icon-button" onClick={closeCompany} aria-label="Close company profile"><X size={18}/></button>
        </div>
        {loadingCompany && <div className="sil-empty"><RefreshCw size={16} className="sil-spin"/> Loading company evidence…</div>}
        {!loadingCompany && companyDetail && <>
          <div className="sil-company-summary">
            <div><span>Current view</span><b>{activeDecision ? humanDecision(activeDecision.decision) : ['Meet', 'Watch', 'Pass'].includes(String(reportContent.recommendation)) ? String(reportContent.recommendation) : 'Not evaluated'}</b><p>{valueOf(reportContent.decision_reason || activeDecision?.rationale)}</p></div>
            <div className="sil-company-score"><strong>{manualTotal === null ? 'Not scored' : Math.round(manualTotal)}</strong><span>{manualTotal === null ? 'Not enough evidence' : 'out of 100'}</span></div>
          </div>
          {missingPoints !== null && <div className="sil-inline-note"><ShieldCheck size={14}/> {missingPoints > 40 ? 'More than 40 score points lack evidence. The total is withheld.' : 'Evidence coverage: ' + (100 - missingPoints) + ' of 100 score points.'}</div>}
          <div className="sil-drawer-action-row">
            <button type="button" className="sil-button sil-button-primary" onClick={() => saveDecision(selectedCompanyId, 'recommended_for_diligence', decisionRationale || String(reportContent.decision_reason || ''))} disabled={savingDecision}><CheckCircle2 size={14}/> Meet</button>
            <button type="button" className="sil-button sil-button-secondary" onClick={() => saveDecision(selectedCompanyId, 'watchlist', decisionRationale || String(reportContent.decision_reason || ''))} disabled={savingDecision}>Watch</button>
            <button type="button" className="sil-button sil-button-quiet" onClick={() => saveDecision(selectedCompanyId, 'passed', decisionRationale || String(reportContent.decision_reason || ''))} disabled={savingDecision}>Pass</button>
            {typeof companyRecord.website === 'string' && companyRecord.website.startsWith('http') ? <a href={companyRecord.website} target="_blank" rel="noreferrer" className="sil-source-link">Website <ExternalLink size={13}/></a> : null}
            <button type="button" className="sil-button sil-button-secondary" onClick={() => window.print()}><FileText size={14}/> Partner memo</button>
          </div>
          <label className="sil-rationale-field">My decision rationale<textarea value={decisionRationale} onChange={event => setDecisionRationale(event.target.value)} placeholder="Why meet, watch or pass? What needs to be true?"/></label>
          <div className="sil-profile-grid">
            <section><h3>Why now</h3><p>{valueOf(reportContent.why_now)}</p></section>
            <section><h3>Biggest risk</h3><p>{valueOf(reportContent.biggest_risk || companyRecord.key_risks || companyRecord.key_investment_risks)}</p></section>
            <section><h3>Product and problem</h3><p>{valueOf(reportContent.product || companyRecord.product_and_problem || companyRecord.description)}</p></section>
            <section><h3>Traction</h3><p>{valueOf(reportContent.traction || companyRecord.traction_signals)}</p></section>
            <section><h3>Founders</h3>
              {companyFounders.length > 0 ? companyFounders.map((founder, index) => <div className="sil-founder" key={String(founder.id || index)}><b>{valueOf(founder.name)}</b><span>{valueOf(founder.role)}</span>{typeof founder.profile_url === 'string' && founder.profile_url.startsWith('http') ? <a href={founder.profile_url} target="_blank" rel="noreferrer"><Linkedin size={12}/> Public profile</a> : null}</div>) : <p>{valueOf(reportContent.founders || companyRecord.founder_background)}</p>}
            </section>
            <section><h3>Questions for the founder</h3>{Array.isArray(reportContent.founder_questions) && reportContent.founder_questions.length > 0 ? <ul>{(reportContent.founder_questions as unknown[]).map((question, index) => <li key={index}>{String(question)}</li>)}</ul> : <p>Not known yet</p>}</section>
            <section className="sil-profile-wide"><h3>My view</h3><p>{valueOf(reportContent.my_view)}</p></section>
          </div>
          {scoreRows.length > 0 && <section className="sil-drawer-section">
            <div className="sil-section-heading"><div><h3>Score breakdown</h3><p>Team, market, product, traction, defensibility and timing.</p></div></div>
            <div className="sil-score-breakdown">
              {scoreRows.map((line, index) => <div className="sil-score-line" key={String(line.key || index)}>
                <div><b>{valueOf(line.label)}</b><span>{valueOf(line.evidence_note)}</span><small>{valueOf(line.source_status, 'Unverified')} · {formatDate(line.source_date)}</small>{typeof line.source_url === 'string' && line.source_url.startsWith('http') ? <a href={line.source_url} target="_blank" rel="noreferrer">Evidence source <ArrowUpRight size={12}/></a> : <small>Source not known yet</small>}</div>
                <div className="sil-score-line-value"><strong>{line.score === null || line.score === undefined ? '—' : String(line.score) + ' / ' + String(line.weight)}</strong><span className="sil-score-bar"><i style={{ width: (line.score === null || line.score === undefined ? 0 : Math.max(0, Math.min(100, Number(line.score) / Number(line.weight || 1) * 100))) + '%' }}/></span></div>
              </div>)}
            </div>
          </section>}
          <section className="sil-drawer-section">
            <div className="sil-section-heading"><div><h3>Evidence and sources</h3><p>Each claim carries its source, retrieval date and review status.</p></div><span className="sil-section-count">{companyEvidence.length} claims</span></div>
            {companyEvidence.length === 0 && reportEvidence.length === 0 && <div className="sil-empty">No claim-level evidence is attached to this company yet.</div>}
            {reportEvidence.map((item, index) => <article className="sil-evidence-row" key={'report-' + index}><p>{valueOf(item.claim)}</p><div><span>Analyst-cited source</span><span>{valueOf(item.confidence)}</span><span>{formatDate(item.retrieved_at)}</span></div>{typeof item.source_url === 'string' && item.source_url.startsWith('http') ? <a href={item.source_url} target="_blank" rel="noreferrer">Open source <ArrowUpRight size={12}/></a> : <small>Source not known yet</small>}</article>)}
            {companyEvidence.map((item, index) => <article className="sil-evidence-row" key={String(item.id || index)}>
              <p>{valueOf(item.claim)}</p><div><span>{item.company_reported ? 'Company claim' : valueOf(item.source_type, 'Third-party source')}</span><span>{valueOf(item.confidence, 'Unverified')}</span><span>{formatDate(item.retrieved_at)}</span></div>
              {typeof item.source_url === 'string' && item.source_url.startsWith('http') ? <a href={item.source_url} target="_blank" rel="noreferrer">Open source <ArrowUpRight size={12}/></a> : <small>Source not known yet</small>}
            </article>)}
            {Array.isArray(companyReport?.citations) && (companyReport?.citations as Row[]).map((citation, index) => typeof citation.url === 'string' && citation.url.startsWith('http') ? <div className="sil-report-citation" key={index}><a href={String(citation.url)} target="_blank" rel="noreferrer">{valueOf(citation.title, 'Report source')} <ArrowUpRight size={12}/></a></div> : null)}
          </section>
          {companyFailures.length > 0 && <section className="sil-drawer-section"><h3>Similar failures to examine</h3>{companyFailures.map(failure => <div className="sil-similar-failure" key={String(failure.id)}><b>{valueOf(failure.company_name)}</b><p>{valueOf(failure.lessons_for_founders_and_investors || failure.reason)}</p></div>)}</section>}
          {reportContent.what_different_this_time && <section className="sil-drawer-section"><h3>What is different this time?</h3><p className="sil-difference-copy">{valueOf(reportContent.what_different_this_time)}</p></section>}
          <section className="sil-analyst-editor-entry">
            <div><b>Analyst report</b><p>Record the investment view, score evidence and sources. Publishing marks the report as human-reviewed.</p></div>
            <button type="button" className="sil-button sil-button-primary" onClick={() => session ? openEditor() : setSigninOpen(true)}><Plus size={14}/> Write analyst report</button>
          </section>
          {editorOpen && editor && <form className="sil-editor-panel" onSubmit={publishManualReport}>
            <div className="sil-editor-heading"><div><p>Manual research</p><h3>Analyst report editor</h3><span>Company: {valueOf(companyRecord.name)}</span></div><button type="button" className="sil-icon-button" onClick={() => setEditorOpen(false)}><X size={17}/></button></div>
            <label>One-line company description<textarea rows={2} value={editor.oneLiner} onChange={event => updateEditor('oneLiner', event.target.value)} placeholder="What does the company do?"/></label>
            <div className="sil-editor-two-col">
              <label>Decision<select value={editor.recommendation} onChange={event => updateEditor('recommendation', event.target.value as ManualEditor['recommendation'])}><option>Meet</option><option>Watch</option><option>Pass</option></select></label>
              <label>Confidence<select value={editor.confidence} onChange={event => updateEditor('confidence', event.target.value as ManualEditor['confidence'])}><option>High</option><option>Medium</option><option>Low</option><option>Insufficient</option></select></label>
            </div>
            <label>Decision rationale<textarea required rows={3} value={editor.decisionReason} onChange={event => updateEditor('decisionReason', event.target.value)} placeholder="State the two-line investment reason."/></label>
            <label>Why now<textarea rows={3} value={editor.whyNow} onChange={event => updateEditor('whyNow', event.target.value)} placeholder="What has changed in the market or company?"/></label>
            <label>Biggest risk<textarea rows={3} value={editor.biggestRisk} onChange={event => updateEditor('biggestRisk', event.target.value)} placeholder="What could invalidate the thesis?"/></label>
            <label>Product and problem<textarea rows={3} value={editor.product} onChange={event => updateEditor('product', event.target.value)}/></label>
            <label>Traction<textarea rows={3} value={editor.traction} onChange={event => updateEditor('traction', event.target.value)}/></label>
            <label>Founder background<textarea rows={2} value={editor.founders} onChange={event => updateEditor('founders', event.target.value)}/></label>
            <label>Questions for the founder<textarea rows={3} value={editor.founderQuestions} onChange={event => updateEditor('founderQuestions', event.target.value)} placeholder="One question per line."/></label>
            <label>My view: where I agree or disagree with existing research<textarea rows={3} value={editor.myView} onChange={event => updateEditor('myView', event.target.value)}/></label>
            <label>What is different this time?<textarea rows={3} value={editor.whatDifferent} onChange={event => updateEditor('whatDifferent', event.target.value)} placeholder="How is this company different from similar past failures?"/></label>
            <div className="sil-editor-score-head"><div><h4>Score breakdown</h4><p>Enter points only when the evidence supports them. Maximum total: 100.</p></div></div>
            {editor.scores.map((line, index) => <div className="sil-editor-score-line" key={line.key}>
              <div className="sil-editor-score-title"><b>{line.label}</b><span>Weight {line.weight}</span></div>
              <label>Points<input type="number" min="0" max={line.weight} step="0.5" value={line.score} onChange={event => updateScoreLine(index, 'score', event.target.value)} placeholder={'0–' + line.weight}/></label>
              <label>Evidence note<input value={line.evidence} onChange={event => updateScoreLine(index, 'evidence', event.target.value)} placeholder="What supports this score?"/></label>
              <label>Source URL<input type="url" value={line.sourceUrl} onChange={event => updateScoreLine(index, 'sourceUrl', event.target.value)} placeholder="https://…"/></label>
            </div>)}
            <label className="sil-review-confirm"><input type="checkbox" checked={editor.sourcesReviewed} onChange={event => updateEditor('sourcesReviewed', event.target.checked)}/> I have checked the cited sources and reviewed this assessment.</label>
            <div className="sil-editor-footer"><button type="button" className="sil-button sil-button-secondary" onClick={() => setEditorOpen(false)}>Cancel</button><button type="submit" className="sil-button sil-button-primary" disabled={publishingReport}>{publishingReport ? 'Publishing…' : 'Publish reviewed report'}</button></div>
          </form>}
        </>}
      </aside>
    </div>}

    {signinOpen && <div className="sil-modal-overlay" onClick={() => setSigninOpen(false)}>
      <section className="sil-signin-modal" role="dialog" aria-modal="true" aria-label="Analyst sign in" onClick={event => event.stopPropagation()}>
        <button type="button" className="sil-icon-button sil-modal-close" onClick={() => setSigninOpen(false)} aria-label="Close"><X size={17}/></button>
        <div className="sil-modal-icon"><ShieldCheck size={20}/></div>
        <h2>Analyst sign in</h2><p>Use your authorised workspace email to publish and manage analyst-reviewed reports.</p>
        <form onSubmit={sendSignInLink}><label>Email address<input required type="email" value={signinEmail} onChange={event => setSigninEmail(event.target.value)} placeholder="you@company.com"/></label><button type="submit" className="sil-button sil-button-primary" disabled={signinSending}>{signinSending ? 'Sending link…' : 'Send secure sign-in link'} <ArrowRight size={14}/></button></form>
        {signinMessage && <div className="sil-signin-message">{signinMessage}</div>}
      </section>
    </div>}

    {toast && <div className="sil-toast" role="status"><Check size={15}/>{toast}</div>}
  </div>;
}

function BookOpenIcon() {
  return <Lightbulb size={15}/>;
}

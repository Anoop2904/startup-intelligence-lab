import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

const PrivateWorkspace = lazy(() => import('./PrivateWorkspace'));
import type { LucideIcon } from 'lucide-react';
import {
  Activity, ArrowRight, ArrowUpRight, BrainCircuit, Building2, CalendarDays, CircleAlert,
  ExternalLink, FileSearch, GitCompareArrows, History, Layers3, RefreshCw, Scale, Search,
  ShieldCheck, SlidersHorizontal, StickyNote, Rss, Sparkles, X
} from 'lucide-react';

type View =
  | 'overview'
  | 'startup-radar'
  | 'discovery-queue'
  | 'evidence'
  | 'public-signals'
  | 'market-trends'
  | 'investment-research'
  | 'graveyard'
  | 'sources'
  | 'operating-manual'
  | 'research-reports'
  | 'decision-studio';

type Summary = {
  startup_count: number;
  public_signal_count: number;
  completed_report_count: number;
  consumer_ai_count: number;
  incomplete_score_count: number;
  data_status: string;
};

type RowRecord = Record<string, unknown>;
type ColumnSpec = { label: string; key: string; wide?: boolean };

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://cxpmavjuqetrycdiskaj.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_1mByj1gCyzs5ucEq5mq90Q_xO_HADo7';
const API_BASE = SUPABASE_URL.endsWith('/') ? SUPABASE_URL.slice(0, -1) : SUPABASE_URL;
const API = import.meta.env.VITE_API_BASE_URL || `${API_BASE}/functions/v1/startup-api`;

const emptySummary: Summary = {
  startup_count: 0,
  public_signal_count: 0,
  completed_report_count: 0,
  consumer_ai_count: 0,
  incomplete_score_count: 0,
  data_status: 'loading',
};

const primaryNavItems: { id: View; label: string; icon: LucideIcon }[] = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'public-signals', label: 'Discover', icon: Rss },
  { id: 'startup-radar', label: 'Startup Radar', icon: Building2 },
  { id: 'research-reports', label: 'Reports', icon: FileSearch },
  { id: 'decision-studio', label: 'Decision Studio', icon: Scale },
];

const collectionPaths: Partial<Record<View, string>> = {
  'startup-radar': '/api/public/startups?limit=100',
  'public-signals': '/api/public/source-items?limit=250',
  'research-reports': '/api/public/research-reports?limit=50',
  'decision-studio': '/api/public/startups?limit=100',
};

const pageMeta: Record<View, { eyebrow: string; title: string; description: string }> = {
  overview: {
    eyebrow: 'WEEKLY INVESTMENT BRIEF · INDIA',
    title: 'This week',
    description: 'A focused view of the public signals and emerging companies worth investigating next.',
  },
  'startup-radar': {
    eyebrow: 'COMPANY UNIVERSE',
    title: 'Startup Radar',
    description: 'Explore tracked companies, compare screening readiness and open the underlying company context.',
  },
  'discovery-queue': {
    eyebrow: 'INCOMING PUBLIC SIGNALS',
    title: 'Discovery Queue',
    description: 'Capture promising leads before they are verified and promoted into the startup radar.',
  },
  'public-signals': {
    eyebrow: 'DISCOVERY INBOX',
    title: 'Discover',
    description: 'A curated stream of startup, funding and market signals. Open the source, identify the company and decide what deserves deeper research.',
  },
  'research-reports': {
    eyebrow: 'PUBLISHED SCREENING',
    title: 'Research Reports',
    description: 'Completed screening reports, their investment thesis, source references and open diligence questions.',
  },
  'decision-studio': {
    eyebrow: 'INVESTMENT WORKBENCH',
    title: 'Decision Studio',
    description: 'Turn company context into a partner memo, side-by-side comparison and sharper diligence questions.',
  },
  evidence: {
    eyebrow: 'CLAIM-LEVEL PROVENANCE',
    title: 'Evidence Ledger',
    description: 'Trace research claims back to source URLs, retrieval dates and confidence levels.',
  },
  'market-trends': {
    eyebrow: 'SECTOR AND MARKET SIGNALS',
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
    { label: 'Score readiness', key: 'score_status' },
    { label: 'Confidence', key: 'research_confidence' },
  ],
  'discovery-queue': [
    { label: 'Lead', key: 'company_name', wide: true },
    { label: 'Signal source', key: 'discovery_source' },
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
    { label: 'Company', key: 'company_name', wide: true },
    { label: 'Published', key: 'created_at' },
    { label: 'Sources', key: 'citation_count' },
    { label: 'Review', key: 'open_report' },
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
    { label: 'Signal strength', key: 'signal_strength' },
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

function asText(value: unknown): string {
  if (value === null || value === undefined || value === '') return 'Unknown';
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

function readDemoList(key: string): string[] {
  try {
    const value = JSON.parse(window.localStorage.getItem(key) || '[]') as unknown;
    return Array.isArray(value) ? value.map(item => String(item)) : [];
  } catch {
    return [];
  }
}

function readDemoNotes(): Record<string, string> {
  try {
    const value = JSON.parse(window.localStorage.getItem('sil-demo-challenge-notes-v1') || '{}') as unknown;
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, string> : {};
  } catch {
    return {};
  }
}

function PublicWorkspace() {
  const [error, setError] = useState('');
  const [summary, setSummary] = useState<Summary>(emptySummary);
  const [startupPreview, setStartupPreview] = useState<RowRecord[]>([]);
  const [recentSignals, setRecentSignals] = useState<RowRecord[]>([]);
  const [rows, setRows] = useState<RowRecord[]>([]);
  const [search, setSearch] = useState('');
  const [loadingData, setLoadingData] = useState(false);
  const [activeView, setActiveView] = useState<View>('overview');
  const [openingReportId, setOpeningReportId] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<RowRecord | null>(null);
  const [sectorFilter, setSectorFilter] = useState('Consumer + AI');
  const [stageFilter, setStageFilter] = useState('All stages');
  const [confidenceSort, setConfidenceSort] = useState('Highest confidence');
  const [selectedCompany, setSelectedCompany] = useState<RowRecord | null>(null);
  const [companyDetail, setCompanyDetail] = useState<RowRecord | null>(null);
  const [loadingCompany, setLoadingCompany] = useState(false);
  const [studioCompanies, setStudioCompanies] = useState<RowRecord[]>([]);
  const [studioSignals, setStudioSignals] = useState<RowRecord[]>([]);
  const [studioTab, setStudioTab] = useState<'memo' | 'compare' | 'devils-advocate' | 'timeline' | 'triage'>('memo');
  const [memoCompanyId, setMemoCompanyId] = useState('');
  const [memoDetail, setMemoDetail] = useState<RowRecord | null>(null);
  const [memoLoading, setMemoLoading] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareProfiles, setCompareProfiles] = useState<RowRecord[]>([]);
  const [compareLoading, setCompareLoading] = useState(false);
  const [advocateCompanyId, setAdvocateCompanyId] = useState('');
  const [advocateDetail, setAdvocateDetail] = useState<RowRecord | null>(null);
  const [advocateLoading, setAdvocateLoading] = useState(false);
  const [triageIndex, setTriageIndex] = useState(0);
  const [trackedSignalIds, setTrackedSignalIds] = useState<string[]>(() => readDemoList('sil-demo-tracked-v1'));
  const [dismissedSignalIds, setDismissedSignalIds] = useState<string[]>(() => readDemoList('sil-demo-dismissed-v1'));
  const [challengeNotes, setChallengeNotes] = useState<Record<string, string>>(() => readDemoNotes());
  const [researchModalOpen, setResearchModalOpen] = useState(false);
  const [researchSignal, setResearchSignal] = useState<RowRecord | null>(null);
  const [researchCompanyId, setResearchCompanyId] = useState('');
  const [researchCompany, setResearchCompany] = useState<RowRecord | null>(null);
  const [researchLoading, setResearchLoading] = useState(false);
  const [researchBuilt, setResearchBuilt] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');

  useEffect(() => {
    try { window.localStorage.setItem('sil-demo-tracked-v1', JSON.stringify(trackedSignalIds)); } catch { /* Optional browser storage. */ }
  }, [trackedSignalIds]);

  useEffect(() => {
    try { window.localStorage.setItem('sil-demo-dismissed-v1', JSON.stringify(dismissedSignalIds)); } catch { /* Optional browser storage. */ }
  }, [dismissedSignalIds]);

  useEffect(() => {
    try { window.localStorage.setItem('sil-demo-challenge-notes-v1', JSON.stringify(challengeNotes)); } catch { /* Optional browser storage. */ }
  }, [challengeNotes]);

  async function publicApiFetch(path: string) {
    const response = await fetch(`${API}${path}`, {
      method: 'GET',
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.detail || 'The public workspace could not be loaded.');
    return payload;
  }

  async function loadOverview() {
    setLoadingData(true);
    setError('');
    try {
      const payload = await publicApiFetch('/api/public/overview');
      setSummary(payload.summary || emptySummary);
      setStartupPreview(payload.startups || []);
      setRecentSignals(payload.signals || []);
      setRows([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to connect to the public research workspace.');
      setSummary({ ...emptySummary, data_status: 'unavailable' });
      setStartupPreview([]);
      setRecentSignals([]);
    } finally {
      setLoadingData(false);
    }
  }

  async function loadCollection(view: View) {
    const path = collectionPaths[view];
    if (!path) return;
    setLoadingData(true);
    setError('');
    try {
      if (view === 'decision-studio') {
        const [companyPayload, signalPayload] = await Promise.all([
          publicApiFetch('/api/public/startups?limit=100'),
          publicApiFetch('/api/public/source-items?limit=250'),
        ]);
        const companies = companyPayload.items || [];
        setStudioCompanies(companies);
        setStudioSignals(signalPayload.items || []);
        setRows(companies);
        setCompareIds(previous => previous.length > 0 ? previous : companies.slice(0,2).map((company: RowRecord) => String(company.id)));
      } else {
        const payload = await publicApiFetch(path);
        setRows(payload.items || []);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load this public workspace view.');
      setRows([]);
    } finally {
      setLoadingData(false);
    }
  }

  useEffect(() => {
    if (activeView === 'overview') loadOverview();
    else loadCollection(activeView);
    // Search is a local filter over the already loaded public records.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeView]);

  async function fetchCompanyDetail(companyId: string): Promise<RowRecord> {
    return await publicApiFetch('/api/public/startups/' + encodeURIComponent(companyId)) as RowRecord;
  }

  function toggleTrackedSignal(row: RowRecord) {
    const id = String(row.id ?? '');
    if (!id) return;
    setTrackedSignalIds(previous => previous.includes(id) ? previous.filter(item => item !== id) : [...previous, id]);
  }

  function dismissTriageSignal() {
    if (!currentTriageSignal) return;
    const id = String(currentTriageSignal.id ?? '');
    setDismissedSignalIds(previous => previous.includes(id) ? previous : [...previous, id]);
    setTriageIndex(previous => Math.min(previous, Math.max(0, triageQueue.length - 2)));
  }

  function startResearchPreview(signal: RowRecord) {
    setResearchSignal(signal);
    setResearchCompanyId(typeof signal.name === 'string' && typeof signal.sector === 'string' ? String(signal.id || '') : '');
    setResearchCompany(null);
    setResearchBuilt(false);
    setResearchModalOpen(true);
    if (studioCompanies.length === 0) {
      void publicApiFetch('/api/public/startups?limit=100')
        .then(payload => setStudioCompanies(payload.items || []))
        .catch(e => setError(e instanceof Error ? e.message : 'Unable to load company options.'));
    }
  }

  function resetDemoActions() {
    setTrackedSignalIds([]);
    setDismissedSignalIds([]);
    setChallengeNotes({});
    setTriageIndex(0);
  }

  async function buildResearchPreview() {
    if (!researchCompanyId) return;
    setResearchLoading(true);
    setResearchCompany(null);
    try {
      setResearchCompany(await fetchCompanyDetail(researchCompanyId));
      setResearchBuilt(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to prepare the sample research view.');
    } finally {
      setResearchLoading(false);
    }
  }

  function updateChallengeNote(field: string, value: string) {
    if (!advocateCompanyId) return;
    const key = `${advocateCompanyId}:${field}`;
    setChallengeNotes(previous => ({ ...previous, [key]: value }));
  }

  async function openCompany(row: RowRecord) {
    const companyId = String(row.id ?? '');
    if (!companyId) return;
    setSelectedCompany(row);
    setCompanyDetail(null);
    setLoadingCompany(true);
    setError('');
    try {
      setCompanyDetail(await fetchCompanyDetail(companyId));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load the company profile.');
    } finally {
      setLoadingCompany(false);
    }
  }

  async function loadMemoProfile(companyId: string) {
    setMemoCompanyId(companyId);
    setMemoDetail(null);
    if (!companyId) return;
    setMemoLoading(true);
    try {
      setMemoDetail(await fetchCompanyDetail(companyId));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load the memo profile.');
    } finally {
      setMemoLoading(false);
    }
  }

  async function loadAdvocateProfile(companyId: string) {
    setAdvocateCompanyId(companyId);
    setAdvocateDetail(null);
    if (!companyId) return;
    setAdvocateLoading(true);
    try {
      setAdvocateDetail(await fetchCompanyDetail(companyId));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load the company context.');
    } finally {
      setAdvocateLoading(false);
    }
  }

  async function runComparison() {
    const ids = compareIds.filter(Boolean).slice(0, 3);
    if (ids.length < 2) return;
    setCompareLoading(true);
    setCompareProfiles([]);
    try {
      const profiles = await Promise.all(ids.map(fetchCompanyDetail));
      setCompareProfiles(profiles);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to compare these profiles.');
    } finally {
      setCompareLoading(false);
    }
  }

  useEffect(() => {
    const handleKeys = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen(true);
      }
      if (event.key === 'Escape') setCommandOpen(false);
    };
    window.addEventListener('keydown', handleKeys);
    return () => window.removeEventListener('keydown', handleKeys);
  }, []);

  async function openSavedResearchReport(row: RowRecord) {
    const reportId = String(row.id ?? '');
    if (!reportId) return;
    setOpeningReportId(reportId);
    setError('');
    try {
      const data = await publicApiFetch('/api/public/research-reports/' + encodeURIComponent(reportId));
      setActiveReport({
        id: data.id,
        company_name: data.company_name,
        status: data.status,
        report: data.report,
        citations: data.citations,
        source_context: data.source_context,
        note: data.note,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to open this completed research report.');
    } finally {
      setOpeningReportId(null);
    }
  }

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter(row => JSON.stringify(row).toLowerCase().includes(query));
  }, [rows, search]);

  const radarRows = useMemo(() => {
    const filtered = filteredRows.filter(row => {
      const sectorMatch = sectorFilter === 'All sectors' || String(row.sector || 'Unknown') === sectorFilter;
      const stageMatch = stageFilter === 'All stages' || String(row.stage || 'Unknown') === stageFilter;
      return sectorMatch && stageMatch;
    });
    const confidenceRank: Record<string, number> = { High: 0, Medium: 1, Low: 2, Insufficient: 3, Unknown: 4 };
    return [...filtered].sort((a, b) => {
      if (confidenceSort === 'Name A–Z') return String(a.name || '').localeCompare(String(b.name || ''));
      return (confidenceRank[String(a.research_confidence || 'Unknown')] ?? 4)
        - (confidenceRank[String(b.research_confidence || 'Unknown')] ?? 4);
    });
  }, [filteredRows, sectorFilter, stageFilter, confidenceSort]);

  const radarSectors = useMemo(() => [...new Set(rows.map(row => String(row.sector || 'Unknown')))].sort(), [rows]);
  const radarStages = useMemo(() => [...new Set(rows.map(row => String(row.stage || 'Unknown')))].sort(), [rows]);

  const metrics = [
    { label: 'Market signals', value: summary.public_signal_count, note: 'Public articles captured' },
    { label: 'Companies mapped', value: summary.startup_count, note: 'Profiles in the radar' },
    { label: 'Consumer + AI', value: summary.consumer_ai_count, note: 'Profiles in this focus area' },
    { label: 'Completed research', value: summary.completed_report_count, note: 'Reports ready for review' },
  ];

  const consumerProfiles = startupPreview.filter(company => company.sector === 'Consumer + AI');
  const triageQueue = useMemo(
    () => studioSignals.filter(signal => !dismissedSignalIds.includes(String(signal.id ?? ''))),
    [studioSignals, dismissedSignalIds],
  );
  const currentTriageSignal = triageQueue[triageIndex] as RowRecord | undefined;
  const commandResults = [
    { label: 'This week', description: 'Return to the investment brief', view: 'overview' as View },
    { label: 'Discover', description: 'Browse public market signals', view: 'public-signals' as View },
    { label: 'Startup Radar', description: 'Explore and compare company profiles', view: 'startup-radar' as View },
    { label: 'Decision Studio', description: 'Memo, compare, diligence and triage', view: 'decision-studio' as View },
    { label: 'Research Reports', description: 'Open completed company research', view: 'research-reports' as View },
  ].filter(item => (item.label + ' ' + item.description).toLowerCase().includes(commandQuery.toLowerCase()));

  function renderValue(row: RowRecord, key: string): ReactNode {
    const value = row[key];
    if (key === 'score_status') {
      const label = String(value || 'Not scored yet');
      const variant = label === 'Evidence complete' ? 'status-ready' : label === 'Evidence incomplete' ? 'status-pending' : 'status-neutral';
      return <span className={`decision-tag ${variant}`}>{label}</span>;
    }
    if (key === 'created_at' || key === 'published_at' || key === 'last_researched' || key === 'last_verified') {
      return <span>{value ? formatDate(value) : 'Unknown'}</span>;
    }
    if (key === 'citation_count') return <span>{Number(value || 0).toLocaleString('en-IN')} sources</span>;
    if (value === null || value === undefined || value === '') return <span className="cell-muted">Unknown</span>;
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

  const page = pageMeta[activeView];
  const currentColumns = columns[activeView] || [];
  const visibleRows = activeView === 'startup-radar' ? radarRows : filteredRows;
  const pageCount = activeView === 'overview' ? startupPreview.length : visibleRows.length;

  return <main className="shell public-view">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><BrainCircuit size={22}/></div><div><b>STARTUP</b><span>INTELLIGENCE LAB</span></div></div>
      <div className="nav-section-label">WORKSPACE</div>
      <nav className="primary-nav">
        {primaryNavItems.map(({ id, label, icon: Icon }) => (
          <button type="button" key={id} className={activeView === id ? 'active' : ''} onClick={() => { setActiveView(id); setSearch(''); setActiveReport(null); }}>
            <Icon size={17}/><span>{label}</span>{id === 'public-signals' ? <small>{summary.public_signal_count}</small> : id === 'decision-studio' ? <small className="nav-new">5 tools</small> : null}
          </button>
        ))}
      </nav>
      <div className="side-foot">
        <span className="side-principle"><ShieldCheck size={14}/> Recruiter demo · Interactive</span>
        <small>Actions are saved in this browser</small>
      </div>
    </aside>

    <section className="content">
      <header>
        <div><p className="eyebrow">{page.eyebrow}</p><h1>{page.title}</h1><p className="sub">{page.description}</p></div>
        <div className="header-actions">
          <button className="command-trigger" type="button" onClick={() => setCommandOpen(true)}><Search size={15}/><span>Jump to a company or tool</span><kbd>Ctrl K</kbd></button>
          <div className="header-updated"><CalendarDays size={14}/> {formatDate(new Date())}</div>
          <button className="icon-btn" onClick={() => activeView === 'overview' ? loadOverview() : loadCollection(activeView)} title="Refresh data"><RefreshCw size={16}/></button>
        </div>
      </header>

      {error && <div className="inline-alert"><CircleAlert size={17}/><span>{error}</span></div>}

      {activeView === 'overview' && <>
        <section className="partner-hero">
          <div className="partner-hero-main">
            <p className="eyebrow">INDIA · EARLY-STAGE COMPANY INTELLIGENCE</p>
            <h2>From market noise to a clearer founder shortlist.</h2>
            <p>Discover emerging companies, connect public signals to company context, and see what is ready for deeper diligence.</p>
            <div className="partner-hero-actions">
              <button className="primary-btn" type="button" onClick={() => setActiveView('startup-radar')}>Explore company radar <ArrowRight size={16}/></button>
              <button className="hero-text-btn" type="button" onClick={() => setActiveView('decision-studio')}>Open decision studio <ArrowUpRight size={15}/></button>
            </div>
          </div>
          <div className="partner-hero-side">
            <div className="hero-orbit"><span className="orbit-dot dot-a"/><span className="orbit-dot dot-b"/><span className="orbit-dot dot-c"/><div className="orbit-core"><BrainCircuit size={29}/></div></div>
            <div className="hero-side-caption"><span>THE INVESTMENT WORKFLOW</span><b>Signal <i>→</i> Company <i>→</i> Evidence <i>→</i> Decision</b></div>
          </div>
        </section>

        <section className="partner-kpi-strip" aria-label="Research coverage">
          <div className="partner-kpi"><span>Public signals</span><b>{Number(summary.public_signal_count || 0).toLocaleString('en-IN')}</b><small>Market activity captured</small></div>
          <div className="partner-kpi"><span>Company profiles</span><b>{Number(summary.startup_count || 0).toLocaleString('en-IN')}</b><small>Mapped in the radar</small></div>
          <div className="partner-kpi"><span>Consumer + AI</span><b>{Number(summary.consumer_ai_count || 0).toLocaleString('en-IN')}</b><small>Current focus universe</small></div>
          <div className="partner-kpi partner-kpi-last"><span>Reviewed research</span><b>{Number(summary.completed_report_count || 0).toLocaleString('en-IN')}</b><small>Completed reports published</small></div>
        </section>

        <section className="partner-home-grid">
          <article className="partner-focus-card">
            <div className="partner-section-head">
              <div><p className="eyebrow">CURRENT INVESTMENT LENS</p><h3>Consumer + AI</h3><p>Two profiles in the tracked universe. These are coverage records, not ranked investment recommendations.</p></div>
              <button className="text-action" type="button" onClick={() => { setActiveView('startup-radar'); setSectorFilter('Consumer + AI'); }}>View all <ArrowUpRight size={14}/></button>
            </div>
            <div className="partner-company-list">
              {loadingData && <div className="partner-empty">Loading company coverage…</div>}
              {!loadingData && consumerProfiles.length === 0 && <div className="partner-empty">No Consumer + AI profiles are currently tagged in the company universe.</div>}
              {consumerProfiles.slice(0,3).map((company,index) => (
                <button type="button" className="partner-company-row" key={String(company.id || index)} onClick={() => openCompany(company)}>
                  <span className="partner-company-monogram">{String(company.name || '?').trim().slice(0,1).toUpperCase()}</span>
                  <span className="partner-company-main"><b>{asText(company.name)}</b><small>{asText(company.description)}</small><em>{asText(company.headquarters)} <i>·</i> {asText(company.stage)}</em></span>
                  <span className="partner-company-state">{asText(company.research_confidence)} confidence <ArrowUpRight size={14}/></span>
                </button>
              ))}
            </div>
          </article>

          <aside className="partner-readiness-card">
            <div className="readiness-icon"><ShieldCheck size={19}/></div>
            <p className="eyebrow">DECISION READINESS</p>
            <h3>{summary.completed_report_count > 0 ? 'Research is available for review' : 'The meeting shortlist is not ready yet'}</h3>
            <p>{summary.completed_report_count > 0 ? 'Completed reports are available to inspect. Review their evidence and risks before deciding on founder outreach.' : 'AI research and human review are the final gates. The product keeps early signals separate from actual meeting recommendations.'}</p>
            <div className="readiness-progress">
              <div><span>Completed research</span><b>{summary.completed_report_count}</b></div>
              <div className="readiness-track"><i style={{width: summary.completed_report_count > 0 ? '100%' : '0%'}}/></div>
            </div>
            <div className="readiness-footer"><span>{summary.incomplete_score_count} historical scores withheld</span><span>Evidence-first</span></div>
            <button type="button" className="readiness-link" onClick={() => setActiveView('research-reports')}>View research reports <ArrowRight size={14}/></button>
          </aside>
        </section>

        <section className="partner-bottom-grid">
          <article className="partner-signal-card">
            <div className="partner-section-head compact">
              <div><p className="eyebrow">WHAT CHANGED IN THE MARKET</p><h3>Latest public signals</h3></div>
              <button className="text-action" type="button" onClick={() => setActiveView('public-signals')}>Explore signals <ArrowUpRight size={14}/></button>
            </div>
            <div className="partner-signal-list">
              {loadingData && <div className="partner-empty">Loading recent coverage…</div>}
              {!loadingData && recentSignals.length === 0 && <div className="partner-empty">No recent public signals are available.</div>}
              {recentSignals.slice(0,3).map((signal,index) => (
                <div className="partner-signal-row" key={String(signal.id || index)}>
                  <span className="partner-signal-date">{formatDate(signal.published_at)}</span>
                  <span className="partner-signal-main"><b>{asText(signal.article_title)}</b><small>{asText(signal.source_name)} · Public source · Not yet screened</small></span>
                  {typeof signal.article_url === 'string' && signal.article_url.startsWith('http') ? <a href={signal.article_url} target="_blank" rel="noreferrer" aria-label="Open original source"><ExternalLink size={15}/></a> : null}
                </div>
              ))}
            </div>
          </article>
          <article className="partner-value-card">
            <p className="eyebrow">WHY THIS PRODUCT EXISTS</p>
            <h3>Less time assembling fragments. More time exercising investment judgement.</h3>
            <div className="value-flow"><span>Discover</span><i>→</i><span>Verify</span><i>→</i><span>Prioritise</span></div>
            <p>One workflow connects market signals, company context, source evidence and the next diligence action. Every conclusion stays traceable.</p>
            <button className="text-action" type="button" onClick={() => { setActiveView('decision-studio'); setStudioTab('memo'); }}>Explore partner tools <ArrowRight size={14}/></button>
          </article>
        </section>
      </>}

      {activeView !== 'overview' && <>
        {activeView !== 'decision-studio' && <div className="collection-toolbar">
          <div><p className="eyebrow">{activeView === 'public-signals' ? 'PUBLIC DISCOVERY' : activeView === 'startup-radar' ? 'COMPANY PROFILES' : 'PUBLISHED RESEARCH'}</p><h3>{pageCount.toLocaleString('en-IN')} {activeView === 'public-signals' ? 'signals' : activeView === 'startup-radar' ? 'companies' : 'reports'}</h3><p className="toolbar-description">{activeView === 'public-signals' ? 'Browse recent articles from public publishers. Each item is a lead to inspect, not an investment recommendation.' : activeView === 'startup-radar' ? 'Filter the company universe, compare screening readiness and open a profile to inspect what is known.' : 'Completed reports only. Open a report to review its thesis, risks and source references.'}</p></div>
          <div className="collection-actions">
            <div className="search-form"><Search size={15}/><input aria-label="Search this view" placeholder={activeView === 'public-signals' ? 'Search headlines or publishers…' : 'Search company or sector…'} value={search} onChange={e => setSearch(e.target.value)}/>{search && <button type="button" onClick={() => setSearch('')}>Clear</button>}</div>
          </div>
        </div>}
        {activeView === 'startup-radar' && (
          <section className="radar-controls">
            <div className="filter-control"><label htmlFor="sector-filter">Sector</label><select id="sector-filter" value={sectorFilter} onChange={e => setSectorFilter(e.target.value)}><option>All sectors</option>{radarSectors.map(sector => <option key={sector}>{sector}</option>)}</select></div>
            <div className="filter-control"><label htmlFor="stage-filter">Stage</label><select id="stage-filter" value={stageFilter} onChange={e => setStageFilter(e.target.value)}><option>All stages</option>{radarStages.map(stage => <option key={stage}>{stage}</option>)}</select></div>
            <div className="filter-control"><label htmlFor="confidence-sort">Sort by</label><select id="confidence-sort" value={confidenceSort} onChange={e => setConfidenceSort(e.target.value)}><option>Highest confidence</option><option>Name A–Z</option></select></div>
            <div className="radar-filter-note"><SlidersHorizontal size={15}/><span>Scores are shown only when evidence is complete.</span></div>
          </section>
        )}

        {activeView === 'research-reports' && activeReport && <section className="research-report">
          <div className="research-report-head">
            <div>
              <p className="eyebrow">COMPLETED SCREENING REPORT</p>
              <h3>{asText(activeReport.company_name || (activeReport.report as RowRecord).company_name)}</h3>
              <p>{asText((activeReport.report as RowRecord).description)}</p>
            </div>
            <button className="icon-btn" type="button" onClick={() => setActiveReport(null)} title="Close report"><X size={16}/></button>
          </div>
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
            <article><h4>Traction signals</h4><p>{asText((activeReport.report as RowRecord).traction_summary)}</p></article>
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
                ? <p><a href={sourceContext.article_url} target="_blank" rel="noreferrer">Original discovery signal: {asText(sourceContext.article_title)} <ArrowUpRight size={12}/></a></p>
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
          <p className="research-disclaimer">{asText(activeReport.note)}</p>
        </section>}

        {activeView === 'decision-studio' && <section className="decision-studio">
          <div className="studio-intro">
            <div><p className="eyebrow">THE PARTNER WORKBENCH</p><h2>Turn research into a decision.</h2><p>Five tools let recruiters explore companies, build a memo, compare profiles, challenge a thesis and triage signals. Demo decisions and notes stay in this browser; shared company data is protected.</p></div>
            <div className="studio-ready"><span><ShieldCheck size={15}/> INTERACTIVE RECRUITER DEMO</span><b>{studioCompanies.length} company profiles loaded</b></div>
          </div>
          <div className="studio-tabs" role="tablist" aria-label="Decision Studio tools">
            <button type="button" className={studioTab === 'memo' ? 'active' : ''} onClick={() => setStudioTab('memo')}><StickyNote size={16}/> Partner memo</button>
            <button type="button" className={studioTab === 'compare' ? 'active' : ''} onClick={() => setStudioTab('compare')}><GitCompareArrows size={16}/> Compare</button>
            <button type="button" className={studioTab === 'devils-advocate' ? 'active' : ''} onClick={() => setStudioTab('devils-advocate')}><Scale size={16}/> Devil's advocate</button>
            <button type="button" className={studioTab === 'timeline' ? 'active' : ''} onClick={() => setStudioTab('timeline')}><History size={16}/> What changed</button>
            <button type="button" className={studioTab === 'triage' ? 'active' : ''} onClick={() => setStudioTab('triage')}><SlidersHorizontal size={16}/> Quick triage</button>
          </div>

          {studioTab === 'memo' && <div className="studio-tool-layout">
            <aside className="studio-controls">
              <p className="eyebrow">PARTNER MEMO BUILDER</p><h3>Start with a company.</h3>
              <label htmlFor="memo-company">Company profile</label>
              <select id="memo-company" value={memoCompanyId} onChange={e => loadMemoProfile(e.target.value)}>
                <option value="">Choose a tracked company…</option>
                {studioCompanies.map(company => <option key={String(company.id)} value={String(company.id)}>{asText(company.name)}</option>)}
              </select>
              <p>Builds a one-page brief from information already stored in the company profile. Unknown fields stay visible as unknown.</p>
              <div className="studio-control-note"><ShieldCheck size={15}/> No AI call or additional API spend is required for this preview.</div>
              <button className="primary-btn studio-action" type="button" disabled={!memoDetail || memoLoading} onClick={() => window.print()}>Print / Save as PDF <ArrowUpRight size={14}/></button>
            </aside>
            <article className="memo-preview">
              {memoLoading && <div className="studio-empty">Preparing company brief…</div>}
              {!memoLoading && !memoDetail && <div className="studio-empty"><StickyNote size={25}/><b>Your partner memo will appear here.</b><span>Select a company to create a structured, source-aware one-page brief.</span></div>}
              {!memoLoading && memoDetail && <>
                <div className="memo-header"><div><p className="eyebrow">CONFIDENTIAL · SCREENING DRAFT</p><h3>{asText(memoDetail.name)}</h3><p>{asText(memoDetail.description)}</p></div><span className="memo-stage">{asText(memoDetail.stage)}</span></div>
                <div className="memo-meta"><span>{asText(memoDetail.sector)}</span><span>{asText(memoDetail.headquarters)}</span><span>{asText(memoDetail.mandate_fit)} mandate fit</span><span>{asText(memoDetail.research_confidence)} confidence</span></div>
                <div className="memo-content-grid">
                  <section><h4>Product & problem</h4><p>{asText(memoDetail.product_and_problem || memoDetail.description)}</p></section>
                  <section><h4>Founder context</h4><p>{asText(memoDetail.founder_background)}</p></section>
                  <section><h4>Customer & distribution</h4><p>{asText(memoDetail.target_customer)}. {asText(memoDetail.distribution_strategy)}</p></section>
                  <section><h4>Business model</h4><p>{asText(memoDetail.business_model)}</p></section>
                  <section><h4>Traction signals</h4><p>{asText(memoDetail.traction_signals)}</p></section>
                  <section><h4>Risks & unknowns</h4><p>{asText(memoDetail.key_risks || memoDetail.key_investment_risks)}</p></section>
                </div>
                <div className="memo-evidence"><div><b>Evidence on file</b><span>{Array.isArray(memoDetail.evidence) ? memoDetail.evidence.length : 0} claim records</span></div>
                  {Array.isArray(memoDetail.evidence) && memoDetail.evidence.length > 0 ? (memoDetail.evidence as RowRecord[]).slice(0,4).map((item,index)=><p key={index}>{asText(item.claim)} <a href={String(item.source_url || '#')} target="_blank" rel="noreferrer">Source ↗</a></p>) : <p>No claim-level evidence attached. Verify material claims before relying on this memo.</p>}
                </div>
                <div className="memo-disclaimer">Prepared from the tracked company record · Not an investment recommendation · Human review required</div>
              </>}
            </article>
          </div>}

          {studioTab === 'compare' && <section className="studio-tool-panel">
            <div className="studio-tool-head"><div><p className="eyebrow">SIDE-BY-SIDE SCREENING</p><h3>Compare company profiles.</h3><p>Compare what is currently known across the same set of fields. Missing information remains visible.</p></div><button className="primary-btn" disabled={compareIds.filter(Boolean).length < 2 || compareLoading} onClick={runComparison}>{compareLoading ? 'Comparing…' : 'Compare companies'}</button></div>
            <div className="compare-selectors">
              {[0,1,2].map(index=><label key={index}>Company {index+1}<select value={compareIds[index] || ''} onChange={e=>setCompareIds(previous=>{const next=[...previous];next[index]=e.target.value;return next;})}><option value="">Select company…</option>{studioCompanies.map(company=><option key={String(company.id)} value={String(company.id)}>{asText(company.name)}</option>)}</select></label>)}
            </div>
            {compareLoading && <div className="studio-empty">Loading comparable company context…</div>}
            {!compareLoading && compareProfiles.length > 0 && <div className="compare-grid" style={{gridTemplateColumns:`repeat(${compareProfiles.length}, minmax(0, 1fr))`}}>
              {compareProfiles.map((profile,index)=><article className="compare-company" key={String(profile.id || index)}>
                <div className="compare-company-head"><span className="partner-company-monogram">{String(profile.name || '?').slice(0,1).toUpperCase()}</span><h4>{asText(profile.name)}</h4></div>
                <dl>
                  {([['Sector','sector'],['Stage','stage'],['Headquarters','headquarters'],['Mandate fit','mandate_fit'],['Research confidence','research_confidence'],['Score readiness','score_status'],['Product','product_and_problem'],['Target customer','target_customer'],['Business model','business_model'],['Traction','traction_signals'],['Key risks','key_risks']] as [string,string][]).map(([label,key])=><div key={key}><dt>{label}</dt><dd>{asText(profile[key] || (key === 'product_and_problem' ? profile.description : null))}</dd></div>)}
                </dl>
              </article>)}
            </div>}
            {!compareLoading && compareProfiles.length === 0 && <div className="studio-empty"><GitCompareArrows size={25}/><b>Compare two or three companies.</b><span>Select profiles above to see product, stage, mandate fit, evidence readiness, traction and risks side by side.</span></div>}
          </section>}

          {studioTab === 'devils-advocate' && <section className="studio-tool-panel">
            <div className="studio-tool-head"><div><p className="eyebrow">BULL CASE / BEAR CASE</p><h3>Try to break the thesis.</h3><p>Use the recorded company context to pressure-test the thesis. Your notes are saved locally in this browser.</p></div></div>
            <div className="studio-select-row"><label htmlFor="advocate-company">Company profile</label><select id="advocate-company" value={advocateCompanyId} onChange={e=>loadAdvocateProfile(e.target.value)}><option value="">Choose a tracked company…</option>{studioCompanies.map(company=><option key={String(company.id)} value={String(company.id)}>{asText(company.name)}</option>)}</select></div>
            {advocateLoading && <div className="studio-empty">Loading the existing company thesis and risk context…</div>}
            {!advocateLoading && advocateDetail && <div className="advocate-grid">
              <article className="advocate-card bull"><span className="advocate-label">THE BULL CASE · RECORDED CONTEXT</span><h4>Why this could work</h4><p>{asText(advocateDetail.why_interesting || advocateDetail.investment_thesis || advocateDetail.product_and_problem || advocateDetail.description)}</p><small>Source: tracked company profile. Verify before treating as corroborated.</small></article>
              <article className="advocate-card bear"><span className="advocate-label">THE BEAR CASE · RECORDED RISKS</span><h4>What could break</h4><p>{asText(advocateDetail.key_risks || advocateDetail.key_investment_risks)}</p><small>Known risks only; this is not a complete failure analysis.</small></article>
              <article className="advocate-card questions"><span className="advocate-label">PARTNER QUESTIONS · TEMPLATE</span><h4>What should we ask?</h4><ul><li>What repeat customer behaviour proves this is a habit, not a novelty?</li><li>What are contribution margins after acquisition, fulfilment and AI inference costs?</li><li>What would cause users to switch to a general-purpose model or incumbent?</li><li>Which traction metric would disconfirm the current thesis?</li></ul>
                <div className="challenge-notes">
                  <label>Strongest bear case<textarea value={challengeNotes[`${advocateCompanyId}:bear`] || ''} onChange={e=>updateChallengeNote('bear',e.target.value)} placeholder="What is the strongest reason this company might not work?"/></label>
                  <label>Proof still missing<textarea value={challengeNotes[`${advocateCompanyId}:proof`] || ''} onChange={e=>updateChallengeNote('proof',e.target.value)} placeholder="Which customer, revenue or retention evidence is missing?"/></label>
                  <label>Disconfirming metric<textarea value={challengeNotes[`${advocateCompanyId}:metric`] || ''} onChange={e=>updateChallengeNote('metric',e.target.value)} placeholder="Which metric would make you change your mind?"/></label>
                  <span className="challenge-saved"><ShieldCheck size={13}/> Notes save automatically in this browser.</span>
                </div></article>
              <article className="advocate-card ai-locked"><span className="advocate-label"><Sparkles size={14}/> LIVE AI SYNTHESIS</span><h4>Automated counter-thesis</h4><p>Live AI generation is paused in this recruiter demo. The research workflow can be tested through the sample research preview without consuming API credits.</p><button type="button" onClick={() => startResearchPreview(advocateDetail)}>Preview research workflow</button></article>
            </div>}
            {!advocateLoading && !advocateDetail && <div className="studio-empty"><Scale size={25}/><b>Select a company to challenge its thesis.</b><span>The tool separates recorded company context from AI-generated critique.</span></div>}
          </section>}

          {studioTab === 'timeline' && <section className="studio-tool-panel">
            <div className="studio-tool-head"><div><p className="eyebrow">MARKET CHANGE LOG</p><h3>What changed?</h3><p>A time-ordered view of public information entering the research inbox. These signals are not automatically attributed to a company.</p></div></div>
            <div className="change-timeline">
              {studioSignals.slice(0,12).map((signal,index)=><article className="change-event" key={String(signal.id || index)}>
                <span className="timeline-marker"/>
                <div className="change-event-date">{formatDate(signal.published_at || signal.discovered_at)}</div>
                <div className="change-event-main"><span>{asText(signal.source_name)} · Public signal</span><b>{asText(signal.article_title)}</b><p>{asText(signal.article_snippet)}</p>{typeof signal.article_url === 'string' && signal.article_url.startsWith('http') ? <a href={signal.article_url} target="_blank" rel="noreferrer">Open original source <ExternalLink size={12}/></a> : null}</div>
              </article>)}
              {studioSignals.length === 0 && <div className="studio-empty">No public events are available in the current feed.</div>}
            </div>
          </section>}

          {studioTab === 'triage' && <section className="studio-tool-panel">
            <div className="studio-tool-head"><div><p className="eyebrow">ONE SIGNAL AT A TIME</p><h3>Quick triage.</h3><p>Track a lead, preview the research structure or dismiss it from your local review queue. No shared data is changed.</p></div><div className="triage-head-actions"><span className="triage-count">{triageQueue.length ? triageIndex+1 : 0} / {triageQueue.length} · {trackedSignalIds.length} tracked</span><button type="button" className="triage-reset" onClick={resetDemoActions}>Reset my demo actions</button></div></div>
            {currentTriageSignal ? <article className="triage-card">
              <div className="triage-card-top"><span>{asText(currentTriageSignal.source_name)}</span><span>{formatDate(currentTriageSignal.published_at)}</span></div>
              <h3>{asText(currentTriageSignal.article_title)}</h3>
              <p>{asText(currentTriageSignal.article_snippet)}</p>
              <div className="triage-source-status"><span>Public source</span><span>Company match not yet verified</span></div>
              {typeof currentTriageSignal.article_url === 'string' && currentTriageSignal.article_url.startsWith('http') ? <a className="source-link" href={currentTriageSignal.article_url} target="_blank" rel="noreferrer">Read original source <ExternalLink size={13}/></a> : null}
              <div className="triage-actions">
                <button type="button" className={trackedSignalIds.includes(String(currentTriageSignal.id)) ? 'triage-selected' : ''} onClick={() => toggleTrackedSignal(currentTriageSignal)}>{trackedSignalIds.includes(String(currentTriageSignal.id)) ? '✓ Tracked' : 'Track'}</button>
                <button type="button" onClick={() => startResearchPreview(currentTriageSignal)}>Research <Sparkles size={13}/></button>
                <button type="button" onClick={dismissTriageSignal}>Dismiss</button>
                <button type="button" className="triage-next" onClick={()=>setTriageIndex(index=>(index+1)%Math.max(triageQueue.length,1))}>Next signal <ArrowRight size={14}/></button>
              </div>
              <div className="triage-readonly-note"><ShieldCheck size={14}/> Track decisions and diligence notes stay in this browser. Company records are unchanged.</div>
            </article> : <div className="studio-empty">No signals are available to triage.</div>}
          </section>}
        </section>}

        {activeView === 'public-signals' ? (
          <section className="signal-feed" aria-label="Public startup signals">
            {loadingData && <div className="feed-empty">Loading the discovery inbox…</div>}
            {!loadingData && filteredRows.length === 0 && <div className="feed-empty"><Rss size={24}/><b>No matching signals</b><span>Try a different search or clear the filter.</span></div>}
            {!loadingData && filteredRows.map((row,index) => (
              <article className="signal-card" key={String(row.id || index)}>
                <div className="signal-card-main">
                  <div className="signal-card-meta"><span className="publisher-label">{asText(row.source_name)}</span><span>·</span><span>{formatDate(row.published_at)}</span></div>
                  <h3>{asText(row.article_title)}</h3>
                  {row.article_snippet ? <p>{asText(row.article_snippet)}</p> : <p className="signal-muted">Open the original article to review the full signal.</p>}
                  <div className="signal-card-actions">
                    {typeof row.article_url === 'string' && row.article_url.startsWith('http') ? <a className="source-link" href={row.article_url} target="_blank" rel="noreferrer">Read original source <ArrowUpRight size={13}/></a> : null}
                    <span className="signal-review-note">Public source · Not yet screened</span>
                    <div className="signal-demo-actions">
                      <button type="button" className={trackedSignalIds.includes(String(row.id)) ? 'tracked' : ''} onClick={() => toggleTrackedSignal(row)}>{trackedSignalIds.includes(String(row.id)) ? '✓ Tracked' : 'Track signal'}</button>
                      <button type="button" onClick={() => startResearchPreview(row)}>Preview research <Sparkles size={12}/></button>
                    </div>
                  </div>
                </div>
                <div className="signal-card-cta">
                  <span>ORIGINAL SOURCE</span>
                  {typeof row.article_url === 'string' && row.article_url.startsWith('http') ? <a className="primary-compact" href={row.article_url} target="_blank" rel="noreferrer">Open article <ArrowUpRight size={13}/></a> : <span className="signal-review-note">Source unavailable</span>}
                </div>
              </article>
            ))}
          </section>
        ) : activeView === 'decision-studio' ? null : (
          <div className="table-panel module-table">
            {activeView === 'startup-radar' && <div className="radar-table-intro"><span>{visibleRows.length} profiles shown</span><span>Click a company to open its screening profile</span></div>}
            <div className="table-head" style={{gridTemplateColumns:`repeat(${currentColumns.length}, minmax(110px, 1fr))`}}>
              {currentColumns.map(col => <span key={col.key}>{col.label}</span>)}
            </div>
            {loadingData && <div className="empty-state">Loading companies…</div>}
            {!loadingData && visibleRows.length === 0 && <div className="empty-state"><Layers3 size={22}/><b>{activeView === 'research-reports' ? 'No published reports yet' : 'No matching companies'}</b><span>{activeView === 'research-reports' ? 'Completed reports will appear here after research and review. Failed attempts are never shown in the public demo.' : activeView === 'startup-radar' ? 'Try another sector or stage filter.' : 'Try a different search.'}</span></div>}
            {!loadingData && visibleRows.map((row,index) => <div
              className={activeView === 'startup-radar' ? 'table-row clickable-row' : 'table-row'}
              key={String(row.id || index)}
              style={{gridTemplateColumns:`repeat(${currentColumns.length}, minmax(110px, 1fr))`}}
              onClick={activeView === 'startup-radar' ? () => openCompany(row) : undefined}
              onKeyDown={activeView === 'startup-radar' ? e => { if (e.key === 'Enter' || e.key === ' ') openCompany(row); } : undefined}
              role={activeView === 'startup-radar' ? 'button' : undefined}
              tabIndex={activeView === 'startup-radar' ? 0 : undefined}
            >
              {currentColumns.map(col => <div className={col.wide ? 'wide-cell' : ''} key={col.key}>
                {col.key === 'open_report'
                  ? <button className="primary-compact research-action" type="button" onClick={e => { e.stopPropagation(); openSavedResearchReport(row); }} disabled={openingReportId === String(row.id)}>{openingReportId === String(row.id) ? 'Opening…' : 'Open report'}</button>
                  : col.key === 'name'
                    ? <div className="company-table-name"><b>{asText(row.name)}</b><small>{asText(row.description)}</small></div>
                    : renderValue(row,col.key)}
              </div>)}
            </div>)}
          </div>
        )}
        {activeView === 'startup-radar' && <p className="module-footnote">Historical numeric scores are withheld until their evidence is complete. “Unknown” means the current dataset does not establish the answer.</p>}
        {activeView === 'public-signals' && <p className="module-footnote">Signals are grouped as individual publisher articles because company-level matching has not yet been verified for every item.</p>}
      </>}

      <footer>STARTUP INTELLIGENCE LAB <span>INTERACTIVE RECRUITER DEMO · LOCAL WORKSPACE ACTIONS</span></footer>
    </section>
      {researchModalOpen && <div className="drawer-backdrop research-modal-backdrop" onClick={() => setResearchModalOpen(false)}>
        <section className="research-preview-modal" role="dialog" aria-modal="true" aria-label="Research workflow preview" onClick={e => e.stopPropagation()}>
          <div className="research-preview-head">
            <div><p className="eyebrow">RESEARCH WORKFLOW · HANDS-ON DEMO</p><h2>{researchSignal?.article_title ? 'Investigate a public signal.' : 'Prepare a company research view.'}</h2><p>Select the company you believe the signal relates to. The demo will assemble a structured research view from the existing company record.</p></div>
            <button className="icon-btn" type="button" onClick={() => setResearchModalOpen(false)} aria-label="Close research preview"><X size={17}/></button>
          </div>
          <div className="research-preview-label"><Sparkles size={14}/> SAMPLE WORKFLOW · NO AI CALL OR API CHARGE</div>
          {researchSignal && typeof researchSignal.article_title === 'string' && <article className="research-source-context">
            <span>{asText(researchSignal.source_name)} · {formatDate(researchSignal.published_at)}</span>
            <b>{asText(researchSignal.article_title)}</b>
            <p>{asText(researchSignal.article_snippet)}</p>
            {typeof researchSignal.article_url === 'string' && researchSignal.article_url.startsWith('http') ? <a href={researchSignal.article_url} target="_blank" rel="noreferrer">Open original source <ExternalLink size={13}/></a> : null}
          </article>}
          <label className="research-company-select">Company to investigate
            <select value={researchCompanyId} onChange={e=>{setResearchCompanyId(e.target.value);setResearchCompany(null);setResearchBuilt(false);}}>
              <option value="">Choose a tracked company…</option>
              {studioCompanies.map(company=><option key={String(company.id)} value={String(company.id)}>{asText(company.name)}</option>)}
            </select>
          </label>
          <div className="research-preview-actions">
            <button type="button" className="primary-btn" disabled={!researchCompanyId || researchLoading} onClick={buildResearchPreview}>{researchLoading ? 'Assembling profile…' : 'Build sample research view'} <ArrowRight size={14}/></button>
            <button type="button" className="quiet-btn" onClick={() => setResearchModalOpen(false)}>Close</button>
          </div>
          {researchBuilt && researchCompany && <div className="research-output">
            <div className="research-output-head"><div><p className="eyebrow">STRUCTURED COMPANY SCREEN</p><h3>{asText(researchCompany.name)}</h3></div><span>Illustrative · Existing data only</span></div>
            <div className="research-output-grid">
              <article><b>Product & problem</b><p>{asText(researchCompany.product_and_problem || researchCompany.description)}</p></article>
              <article><b>Founder context</b><p>{asText(researchCompany.founder_background)}</p></article>
              <article><b>Target customer & model</b><p>{asText(researchCompany.target_customer)} · {asText(researchCompany.business_model)}</p></article>
              <article><b>Traction signals</b><p>{asText(researchCompany.traction_signals)}</p></article>
              <article><b>Recorded risks</b><p>{asText(researchCompany.key_risks || researchCompany.key_investment_risks)}</p></article>
              <article><b>Evidence readiness</b><p>{asText(researchCompany.score_status)} · {Array.isArray(researchCompany.evidence) ? researchCompany.evidence.length : 0} source claims attached</p></article>
            </div>
            <div className="research-output-evidence">
              <b>Source records</b>
              {Array.isArray(researchCompany.evidence) && researchCompany.evidence.length > 0
                ? (researchCompany.evidence as RowRecord[]).slice(0,5).map((item,index)=><p key={index}>{asText(item.claim)} {typeof item.source_url === 'string' && item.source_url.startsWith('http') ? <a href={item.source_url} target="_blank" rel="noreferrer">Open source ↗</a> : <span>Source URL unavailable</span>}</p>)
                : <p>No claim-level evidence is attached to this company profile yet. The missing evidence is shown rather than inferred.</p>}
            </div>
            <div className="research-output-disclaimer">This is a structured demonstration generated from existing database fields. It is not AI-generated research, does not browse additional sources and does not verify claims. Live AI research is available only in the private owner workspace when billing is active.</div>
            <div className="research-output-buttons"><button type="button" className="primary-btn" onClick={() => {setResearchModalOpen(false);openCompany(researchCompany);}}>Open full company profile</button><button type="button" className="quiet-btn" onClick={() => window.print()}>Print sample view</button></div>
          </div>}
        </section>
      </div>}
      {commandOpen && <div className="command-backdrop" onClick={()=>{setCommandOpen(false);setCommandQuery('');}}>
        <section className="command-palette" role="dialog" aria-modal="true" aria-label="Jump to a tool or view" onClick={e=>e.stopPropagation()}>
          <div className="command-input"><Search size={17}/><input autoFocus value={commandQuery} onChange={e=>setCommandQuery(e.target.value)} placeholder="Search companies, pages and tools…"/><kbd>ESC</kbd></div>
          <p className="command-caption">NAVIGATION</p>
          {commandResults.map(item=><button type="button" key={item.view} onClick={()=>{setActiveView(item.view);setCommandOpen(false);setCommandQuery('');}}><span><b>{item.label}</b><small>{item.description}</small></span><ArrowRight size={15}/></button>)}
          <p className="command-caption">COMPANIES</p>
          {(studioCompanies.length ? studioCompanies : startupPreview).filter(company=>String(company.name||'').toLowerCase().includes(commandQuery.toLowerCase())).slice(0,5).map(company=><button type="button" key={String(company.id)} onClick={()=>{setActiveView('startup-radar');setCommandOpen(false);setCommandQuery('');openCompany(company);}}><span><b>{asText(company.name)}</b><small>{asText(company.sector)} · {asText(company.stage)}</small></span><ArrowUpRight size={15}/></button>)}
        </section>
      </div>}
      {selectedCompany && <div className="drawer-backdrop" onClick={() => { setSelectedCompany(null); setCompanyDetail(null); }}>
        <aside className="company-drawer" role="dialog" aria-modal="true" aria-label={String(selectedCompany.name || 'Company profile')} onClick={e => e.stopPropagation()}>
          <div className="drawer-head">
            <div><p className="eyebrow">COMPANY SCREENING PROFILE</p><h2>{asText(companyDetail?.name || selectedCompany.name)}</h2><p>{asText(companyDetail?.description || selectedCompany.description)}</p></div>
            <button className="icon-btn" type="button" onClick={() => { setSelectedCompany(null); setCompanyDetail(null); }} aria-label="Close company profile"><X size={17}/></button>
          </div>
          {loadingCompany && <div className="drawer-loading">Loading profile and source evidence…</div>}
          {!loadingCompany && companyDetail && <>
            <div className="drawer-meta">
              <span>{asText(companyDetail.sector)}</span><span>{asText(companyDetail.stage)}</span><span>{asText(companyDetail.headquarters)}</span>
            </div>
            <section className="drawer-score">
              <div><small>SCREENING READINESS</small><b>{asText(companyDetail.score_status)}</b></div>
              <p>{companyDetail.public_score !== null ? `Evidence-complete screening score: ${companyDetail.public_score}/100` : companyDetail.score_status === 'Evidence incomplete' ? 'A historical score exists, but it is hidden until its underlying evidence is complete.' : 'No numeric score has been published for this company.'}</p>
            </section>
            <div className="drawer-section-grid">
              <section><h3>Product and problem</h3><p>{asText(companyDetail.product_and_problem || companyDetail.description)}</p></section>
              <section><h3>Founder background</h3><p>{asText(companyDetail.founder_background)}</p></section>
              <section><h3>Target customer</h3><p>{asText(companyDetail.target_customer)}</p></section>
              <section><h3>Business model</h3><p>{asText(companyDetail.business_model)}</p></section>
              <section><h3>Traction signals</h3><p>{asText(companyDetail.traction_signals)}</p></section>
              <section><h3>Competitors</h3><p>{asText(companyDetail.competitors)}</p></section>
            </div>
            <section className="drawer-evidence">
              <div className="drawer-section-title"><div><p className="eyebrow">SOURCE TRACEABILITY</p><h3>Evidence on file</h3></div><span>{Array.isArray(companyDetail.evidence) ? companyDetail.evidence.length : 0} items</span></div>
              {Array.isArray(companyDetail.evidence) && companyDetail.evidence.length > 0
                ? (companyDetail.evidence as RowRecord[]).map((item,index) => (
                  <article className="drawer-evidence-item" key={index}>
                    <p>{asText(item.claim)}</p>
                    <div><span className={item.confidence === 'High' ? 'evidence-state evidence-verified' : item.confidence === 'Medium' ? 'evidence-state evidence-reported' : 'evidence-state evidence-unverified'}>{asText(item.confidence)}</span><span>{item.company_reported ? 'Company-reported' : 'Third-party source'}</span>{item.retrieved_at ? <span>{formatDate(item.retrieved_at)}</span> : null}</div>
                    {typeof item.source_url === 'string' && item.source_url.startsWith('http') ? <a href={item.source_url} target="_blank" rel="noreferrer">Open source <ExternalLink size={12}/></a> : <span className="cell-muted">No source URL stored</span>}
                  </article>
                ))
                : <p className="drawer-empty">No claim-level source records are attached to this profile yet.</p>}
            </section>
            <div className="drawer-actions">
              {typeof companyDetail.website === 'string' && companyDetail.website.startsWith('http') ? <a className="primary-btn" href={companyDetail.website} target="_blank" rel="noreferrer">Visit company website <ExternalLink size={14}/></a> : <span className="drawer-empty">Company website not available</span>}
              <span>Company details reflect the current tracked dataset. Verify material claims against primary sources.</span>
            </div>
          </>}
        </aside>
      </div>}
  </main>;
}


export default function App() {
  const isPrivateWorkspace = new URLSearchParams(window.location.search).get('workspace') === 'private';

  if (isPrivateWorkspace) {
    return (
      <Suspense fallback={<main className="auth-shell"><section className="auth-card"><p className="eyebrow">PRIVATE WORKSPACE</p><h1>Loading owner tools…</h1></section></main>}>
        <PrivateWorkspace />
      </Suspense>
    );
  }

  return <PublicWorkspace />;
}

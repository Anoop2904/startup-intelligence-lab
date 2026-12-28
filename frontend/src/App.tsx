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
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');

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
        setStudioCompanies(companyPayload.items || []);
        setStudioSignals(signalPayload.items || []);
        setRows(companyPayload.items || []);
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
  const currentTriageSignal = studioSignals[triageIndex] as RowRecord | undefined;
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
            <Icon size={17}/><span>{label}</span>{id === 'public-signals' ? <small>{summary.public_signal_count}</small> : null}
          </button>
        ))}
      </nav>
      <div className="side-foot">
        <span className="side-principle"><ShieldCheck size={14}/> Public preview · Read only</span>
        <small>Evidence before conviction</small>
      </div>
    </aside>

    <section className="content">
      <header>
        <div><p className="eyebrow">{page.eyebrow}</p><h1>{page.title}</h1><p className="sub">{page.description}</p></div>
        <div className="header-actions">
          <div className="header-updated"><CalendarDays size={14}/> {formatDate(new Date())}</div>
          <button className="icon-btn" onClick={() => activeView === 'overview' ? loadOverview() : loadCollection(activeView)} title="Refresh data"><RefreshCw size={16}/></button>

        </div>
      </header>

      {error && <div className="inline-alert"><CircleAlert size={17}/><span>{error}</span></div>}

      {activeView === 'overview' && <>
        <section className="weekly-brief">
          <div className="weekly-copy">
            <p className="eyebrow">WEEKLY INVESTMENT BRIEF · INDIA</p>
            <h2>Indian consumer AI founders worth a closer look.</h2>
            <p>Track the companies entering the market, understand the signals around them and separate what is known from what still needs diligence.</p>
            <div className="weekly-actions">
              <button className="primary-btn" type="button" onClick={() => { setActiveView('startup-radar'); setSectorFilter('Consumer + AI'); }}>Explore consumer AI <ArrowRight size={16}/></button>
              <button className="quiet-btn" type="button" onClick={() => setActiveView('public-signals')}>Review public signals <ArrowUpRight size={14}/></button>
            </div>
          </div>
          <aside className="meeting-gate">
            <span className="gate-label"><ShieldCheck size={15}/> MEETING SHORTLIST</span>
            <h3>No reviewed recommendations yet</h3>
            <p>Companies appear here only after research is completed and the evidence is reviewed. An early article is a lead — not a meeting recommendation.</p>
            <div className="gate-foot"><span>{summary.completed_report_count} completed reports published</span><span>{summary.incomplete_score_count} legacy scores held back</span></div>
          </aside>
        </section>

        <section className="metrics-section">
          <div className="section-heading-row"><div><p className="eyebrow">THE COVERAGE</p><h3>Research universe at a glance</h3></div><span className="live-note"><i/> Updated {formatDate(new Date())}</span></div>
          <div className="metrics">{metrics.map(({label,value,icon:Icon,note})=><article className="metric" key={label}><div className="metric-top"><span>{label}</span><Icon size={18}/></div><strong>{Number(value || 0).toLocaleString('en-IN')}</strong><small>{note}</small></article>)}</div>
        </section>

        <section className="home-grid">
          <article className="home-panel signals-panel">
            <div className="panel-heading">
              <div><p className="eyebrow">NEW INFORMATION</p><h3>Latest market signals</h3><p className="panel-subtitle">Recent reporting from startup and business publishers. These are leads, not recommendations.</p></div>
              <button className="text-action" type="button" onClick={() => setActiveView('public-signals')}>All signals <ArrowUpRight size={14}/></button>
            </div>
            <div className="latest-signal-list">
              {loadingData && <div className="home-empty">Loading recent signals…</div>}
              {!loadingData && recentSignals.length === 0 && <div className="home-empty">No recent public signals are available.</div>}
              {recentSignals.slice(0,3).map((signal,index) => (
                <div className="latest-signal" key={String(signal.id || index)}>
                  <div className="signal-date"><b>{formatDate(signal.published_at).split(' ')[0]}</b><small>{formatDate(signal.published_at).split(' ').slice(1).join(' ')}</small></div>
                  <div className="signal-details"><div className="signal-source">{asText(signal.source_name)} <span>·</span> {formatDate(signal.published_at)}</div><b>{asText(signal.article_title)}</b><small>{asText(signal.article_snippet)}</small></div>
                  {typeof signal.article_url === 'string' && signal.article_url.startsWith('http') ? <a className="signal-open" href={signal.article_url} target="_blank" rel="noreferrer" aria-label="Open original article"><ExternalLink size={15}/></a> : null}
                </div>
              ))}
            </div>
          </article>

          <article className="home-panel focus-panel">
            <div className="panel-heading">
              <div><p className="eyebrow">FOCUS AREA</p><h3>Consumer + AI</h3><p className="panel-subtitle">{summary.consumer_ai_count} company profiles currently carry this sector tag.</p></div>
              <button className="text-action" type="button" onClick={() => { setActiveView('startup-radar'); setSectorFilter('Consumer + AI'); }}>Open focus <ArrowUpRight size={14}/></button>
            </div>
            {startupPreview.filter(company => company.sector === 'Consumer + AI').map((company,index) => (
              <button className="focus-company" key={String(company.id || index)} type="button" onClick={() => { setActiveView('startup-radar'); setSectorFilter('Consumer + AI'); }}>
                <span className="company-monogram">{String(company.name || '?').trim().slice(0,1).toUpperCase()}</span>
                <span className="focus-company-copy"><b>{asText(company.name)}</b><small>{asText(company.stage)} · {asText(company.research_confidence)} confidence</small></span>
                <ArrowRight size={16}/>
              </button>
            ))}
            {startupPreview.filter(company => company.sector === 'Consumer + AI').length === 0 && <p className="focus-empty">Consumer + AI profiles will appear here as they are added to the tracked universe.</p>}
            <div className="focus-foot"><ShieldCheck size={15}/> No company is ranked until its evidence is sufficient.</div>
          </article>
        </section>
        <section className="screening-principle">
          <div><p className="eyebrow">THE SCREENING RULE</p><h3>Signals create leads. Evidence earns conviction.</h3><p>Historical score records with incomplete evidence are withheld from the public score view. Missing information is shown as unknown, not assumed.</p></div>
          <div className="screening-stats"><b>{summary.incomplete_score_count}</b><span>historical scores withheld</span></div>
        </section>
      </>}

      {activeView !== 'overview' && <>
        <div className="collection-toolbar">
          <div><p className="eyebrow">{activeView === 'public-signals' ? 'PUBLIC DISCOVERY' : activeView === 'startup-radar' ? 'COMPANY PROFILES' : 'PUBLISHED RESEARCH'}</p><h3>{pageCount.toLocaleString('en-IN')} {activeView === 'public-signals' ? 'signals' : activeView === 'startup-radar' ? 'companies' : 'reports'}</h3><p className="toolbar-description">{activeView === 'public-signals' ? 'Browse recent articles from public publishers. Each item is a lead to inspect, not an investment recommendation.' : activeView === 'startup-radar' ? 'Filter the company universe, compare screening readiness and open a profile to inspect what is known.' : 'Completed reports only. Open a report to review its thesis, risks and source references.'}</p></div>
          <div className="collection-actions">
            <div className="search-form"><Search size={15}/><input aria-label="Search this view" placeholder={activeView === 'public-signals' ? 'Search headlines or publishers…' : 'Search company or sector…'} value={search} onChange={e => setSearch(e.target.value)}/>{search && <button type="button" onClick={() => setSearch('')}>Clear</button>}</div>
          </div>
        </div>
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
                  </div>
                </div>
                <div className="signal-card-cta">
                  <span>ORIGINAL SOURCE</span>
                  {typeof row.article_url === 'string' && row.article_url.startsWith('http') ? <a className="primary-compact" href={row.article_url} target="_blank" rel="noreferrer">Open article <ArrowUpRight size={13}/></a> : <span className="signal-review-note">Source unavailable</span>}
                </div>
              </article>
            ))}
          </section>
        ) : (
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

      <footer>STARTUP INTELLIGENCE LAB <span>PUBLIC DEMO · READ-ONLY · EVIDENCE BEFORE CONVICTION</span></footer>
    </section>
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

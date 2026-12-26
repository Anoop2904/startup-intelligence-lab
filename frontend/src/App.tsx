import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  Activity, BrainCircuit, Building2, Database, Search, ShieldCheck,
  LogOut, Mail, RefreshCw, ArrowUpRight, CircleAlert, Layers3
} from 'lucide-react';
import { supabase, supabaseConfigured, supabasePublishableKey } from './lib/supabase';

type Summary = {
  startup_count: number;
  researched_count: number;
  high_potential_count: number;
  evidence_gap_count: number;
  queue_count: number;
  data_status: string;
};

type Startup = {
  id: string;
  name: string;
  sector: string | null;
  stage: string | null;
  mandate_fit: string;
  research_confidence: string;
  score: number | null;
  score_category: string | null;
};

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://cxpmavjuqetrycdiskaj.supabase.co';
const API_BASE = SUPABASE_URL.endsWith('/') ? SUPABASE_URL.slice(0, -1) : SUPABASE_URL;
const API = import.meta.env.VITE_API_BASE_URL || `${API_BASE}/functions/v1/startup-api`;
const emptySummary: Summary = {
  startup_count: 0, researched_count: 0, high_potential_count: 0,
  evidence_gap_count: 0, queue_count: 0, data_status: 'loading'
};

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<Summary>(emptySummary);
  const [startups, setStartups] = useState<Startup[]>([]);
  const [search, setSearch] = useState('');
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function sendMagicLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setError(''); setNotice('');
    const { error: authError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin + import.meta.env.BASE_URL, shouldCreateUser: true }
    });
    setBusy(false);
    if (authError) setError(authError.message);
    else setNotice('A secure sign-in link has been sent to your email. Open it in this browser to continue.');
  }

  async function signOut() {
    await supabase?.auth.signOut();
    setSummary(emptySummary);
    setStartups([]);
  }

  async function loadData(accessToken: string, searchTerm = '') {
    setLoadingData(true); setError('');
    const headers = { Authorization: `Bearer ${accessToken}`, apikey: supabasePublishableKey };
    try {
      const [meResponse, summaryResponse, startupsResponse] = await Promise.all([
        fetch(`${API}/api/me`, { headers }),
        fetch(`${API}/api/dashboard/summary`, { headers }),
        fetch(`${API}/api/startups?q=${encodeURIComponent(searchTerm)}&limit=8`, { headers })
      ]);
      const me = await meResponse.json();
      if (!meResponse.ok) throw new Error(me.detail || 'Unable to validate workspace access.');
      if (!summaryResponse.ok) throw new Error((await summaryResponse.json()).detail || 'Unable to load dashboard.');
      if (!startupsResponse.ok) throw new Error((await startupsResponse.json()).detail || 'Unable to load startup records.');
      setSummary(await summaryResponse.json());
      const list = await startupsResponse.json();
      setStartups(list.items || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to connect to the Startup Intelligence Lab API.');
      setSummary({ ...emptySummary, data_status: 'unavailable' });
      setStartups([]);
    } finally {
      setLoadingData(false);
    }
  }

  useEffect(() => {
    if (session?.access_token) loadData(session.access_token, search);
    // Search is intentionally handled by the submit action below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.access_token]);

  const metrics = useMemo(() => [
    { label: 'Startups tracked', value: summary.startup_count, icon: Building2, note: 'Canonical company records' },
    { label: 'Researched', value: summary.researched_count, icon: Search, note: 'Evidence confidence assigned' },
    { label: 'High potential', value: summary.high_potential_count, icon: BrainCircuit, note: 'Latest research score' },
    { label: 'Evidence gaps', value: summary.evidence_gap_count, icon: ShieldCheck, note: 'No evidence linked yet' },
  ], [summary]);

  if (!supabaseConfigured || !supabase) {
    return <main className="auth-shell"><section className="auth-card"><div className="brand-mark"><BrainCircuit size={24}/></div><p className="eyebrow">STARTUP INTELLIGENCE LAB</p><h1>Connect your workspace</h1><p className="auth-copy">Add the Supabase project URL and publishable key to the frontend environment to enable secure sign-in.</p><div className="auth-error">Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY.</div></section></main>;
  }

  if (!session) {
    return <main className="auth-shell"><section className="auth-card">
      <div className="brand-mark"><BrainCircuit size={24}/></div>
      <p className="eyebrow">PRIVATE RESEARCH WORKSPACE</p>
      <h1>Welcome back.</h1>
      <p className="auth-copy">Sign in with a secure, passwordless link to access your startup intelligence workspace.</p>
      <form className="login-form" onSubmit={sendMagicLink}>
        <label htmlFor="email">Work email</label>
        <div className="email-input"><Mail size={17}/><input id="email" type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)}/></div>
        <button className="primary-btn" type="submit" disabled={busy}>{busy ? 'Sending link…' : 'Send secure sign-in link'}</button>
      </form>
      {notice && <p className="auth-notice">{notice}</p>}
      {error && <p className="auth-error">{error}</p>}
      <p className="auth-foot">Access is restricted to approved workspace members.</p>
    </section></main>;
  }

  return <main className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><BrainCircuit size={22}/></div><div><b>STARTUP</b><span>INTELLIGENCE LAB</span></div></div>
      <nav><a className="active"><Activity size={17}/> Overview</a><a><Building2 size={17}/> Startup Radar</a><a><Search size={17}/> Discovery Queue</a><a><Database size={17}/> Evidence Ledger</a></nav>
      <div className="side-foot">RESEARCH WORKSPACE<br/><span>Evidence before conviction.</span></div>
    </aside>
    <section className="content">
      <header><div><p className="eyebrow">RESEARCH COMMAND CENTRE</p><h1>Startup Intelligence Lab</h1><p className="sub">Discover. Validate. Understand what matters.</p></div>
        <div className="header-actions"><div className={summary.data_status === 'connected' ? 'status live' : 'status'}><i/> {summary.data_status === 'connected' ? 'Database connected' : 'Connection unavailable'}</div><button className="icon-btn" onClick={() => loadData(session.access_token, search)} title="Refresh data"><RefreshCw size={16}/></button><button className="icon-btn" onClick={signOut} title="Sign out"><LogOut size={16}/></button></div>
      </header>
      <div className="hero"><div><span className="pill">EARLY-STAGE • INDIA</span><h2>Find the signal<br/>behind the startup noise.</h2><p>An evidence-first view of emerging companies, founders, markets and investment signals.</p></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="core"><BrainCircuit size={44}/></div><span className="dot d1"/><span className="dot d2"/><span className="dot d3"/></div></div>
      {error && <div className="inline-alert"><CircleAlert size={17}/><span>{error}</span></div>}
      <div className="section-head"><div><p className="eyebrow">YOUR PIPELINE</p><h3>Research overview</h3></div><span className="muted">Live Supabase metrics</span></div>
      <div className="metrics">{metrics.map(({label,value,icon:Icon,note})=><article className="metric" key={label}><div className="metric-top"><span>{label}</span><Icon size={18}/></div><strong>{value.toLocaleString('en-IN')}</strong><small>{note}</small></article>)}</div>
      <div className="section-head"><div><p className="eyebrow">COMPANY DATABASE</p><h3>Startup radar</h3></div><form className="search-form" onSubmit={e => { e.preventDefault(); loadData(session.access_token, search); }}><Search size={15}/><input placeholder="Search startups…" value={search} onChange={e => setSearch(e.target.value)}/><button type="submit">Search</button></form></div>
      <article className="table-panel">
        <div className="table-head"><span>Company</span><span>Sector / Stage</span><span>Mandate fit</span><span>Research confidence</span><span>Score</span></div>
        {loadingData && <div className="empty-state">Loading startup records…</div>}
        {!loadingData && startups.length === 0 && <div className="empty-state"><Layers3 size={22}/><b>No startups in the database yet</b><span>Once records are migrated or added, they will appear here.</span></div>}
        {startups.map(item => <div className="table-row" key={item.id}><div><b>{item.name}</b><small>{item.id.slice(0,8)}</small></div><div>{item.sector || '—'}<small>{item.stage || 'Stage not specified'}</small></div><div>{item.mandate_fit}</div><div>{item.research_confidence}</div><div>{item.score == null ? '—' : item.score.toFixed(1)} <small>{item.score_category || 'Not scored'}</small></div></div>)}
      </article>
      <div className="lower"><article className="panel"><p className="eyebrow">RESEARCH PRINCIPLE</p><h3>Evidence-led conviction</h3><p>Every material claim should be traceable to a source, retrieval date and confidence level. Conflicting evidence stays visible.</p><div className="principle"><ShieldCheck size={18}/><span>No evidence, no score.</span></div></article><article className="panel"><p className="eyebrow">DISCOVERY QUEUE</p><h3>{summary.queue_count} companies waiting</h3><p>Potential startups enter the queue before a full research profile is created and scored.</p><div className="principle"><ArrowUpRight size={18}/><span>Review before promotion to radar</span></div></article></div>
      <footer>STARTUP INTELLIGENCE LAB <span>VERSION 0.2.0 • AUTHENTICATED API</span></footer>
    </section>
  </main>;
}

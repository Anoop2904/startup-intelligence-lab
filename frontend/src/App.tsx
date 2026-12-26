import { useEffect, useState } from 'react';
import { Activity, BrainCircuit, Building2, Database, Search, ShieldCheck } from 'lucide-react';

type Summary = { startup_count: number; researched_count: number; high_potential_count: number; insufficient_evidence_count: number; data_status: string };
const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export default function App() {
  const [summary, setSummary] = useState<Summary>({ startup_count: 0, researched_count: 0, high_potential_count: 0, insufficient_evidence_count: 0, data_status: 'loading' });
  useEffect(() => { fetch(`${API}/api/dashboard/summary`).then(r => r.json()).then(setSummary).catch(() => setSummary(s => ({ ...s, data_status: 'api_offline' }))); }, []);
  const metrics = [
    { label: 'Startups tracked', value: summary.startup_count, icon: Building2 },
    { label: 'Researched', value: summary.researched_count, icon: Search },
    { label: 'High potential', value: summary.high_potential_count, icon: BrainCircuit },
    { label: 'Evidence gaps', value: summary.insufficient_evidence_count, icon: ShieldCheck },
  ];
  return <main className="shell">
    <aside className="sidebar"><div className="brand"><div className="brand-mark"><BrainCircuit size={22}/></div><div><b>STARTUP</b><span>INTELLIGENCE LAB</span></div></div><nav><a className="active"><Activity size={17}/> Overview</a><a><Building2 size={17}/> Startup Radar</a><a><Search size={17}/> Discovery Queue</a><a><Database size={17}/> Evidence Ledger</a></nav><div className="side-foot">RESEARCH WORKSPACE<br/><span>Evidence before conviction.</span></div></aside>
    <section className="content"><header><div><p className="eyebrow">RESEARCH COMMAND CENTRE</p><h1>Startup Intelligence Lab</h1><p className="sub">Discover. Validate. Understand what matters.</p></div><div className="status"><i/> {summary.data_status === 'not_connected' ? 'Database not connected' : summary.data_status === 'api_offline' ? 'API offline' : 'System online'}</div></header>
      <div className="hero"><div><span className="pill">EARLY-STAGE • INDIA</span><h2>Find the signal<br/>behind the startup noise.</h2><p>An evidence-first view of emerging companies, founders, markets and investment signals.</p></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="core"><BrainCircuit size={44}/></div><span className="dot d1"/><span className="dot d2"/><span className="dot d3"/></div></div>
      <div className="section-head"><div><p className="eyebrow">YOUR PIPELINE</p><h3>Research overview</h3></div><span className="muted">Live metrics when database is connected</span></div>
      <div className="metrics">{metrics.map(({label,value,icon:Icon})=><article className="metric" key={label}><div className="metric-top"><span>{label}</span><Icon size={18}/></div><strong>{value.toLocaleString('en-IN')}</strong><small>{summary.data_status === 'not_connected' ? 'Awaiting Supabase setup' : 'Current workspace'}</small></article>)}</div>
      <div className="lower"><article className="panel"><p className="eyebrow">RESEARCH PRINCIPLE</p><h3>Evidence-led conviction</h3><p>Every material claim should be traceable to a source, retrieval date and confidence level. Conflicting evidence stays visible.</p><div className="principle"><ShieldCheck size={18}/><span>No evidence, no score.</span></div></article><article className="panel"><p className="eyebrow">NEXT MILESTONE</p><h3>Connect the intelligence layer</h3><p>Configure Supabase, apply the versioned schema and migrate Airtable records with row-level reconciliation.</p><div className="principle"><Database size={18}/><span>Supabase PostgreSQL</span></div></article></div>
      <footer>STARTUP INTELLIGENCE LAB <span>VERSION 0.1.0 • FOUNDATION</span></footer>
    </section>
  </main>;
}

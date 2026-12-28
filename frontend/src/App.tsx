import { lazy, Suspense } from 'react';

const Workspace = lazy(() => import('./PrivateWorkspace'));

export default function App() {
  return (
    <Suspense fallback={<main className="auth-shell"><section className="auth-card"><p className="eyebrow">STARTUP INTELLIGENCE LAB</p><h1>Loading workspace…</h1></section></main>}>
      <Workspace />
    </Suspense>
  );
}

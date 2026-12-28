import { lazy, Suspense } from 'react';

const Workspace = lazy(() => import('./RedesignedWorkspace'));

export default function App() {
  return (
    <Suspense fallback={<main className="sil-page"><div className="sil-empty">Loading Startup Intelligence Lab…</div></main>}>
      <Workspace />
    </Suspense>
  );
}

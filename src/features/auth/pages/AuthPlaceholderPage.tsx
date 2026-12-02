import { Link } from 'react-router';

import { Panel } from '../../../components/ui/Panel';

export function AuthPlaceholderPage({ title }: { title: string }) {
  return (
    <main
      id="tartalom"
      tabIndex={-1}
      className="mx-auto max-w-lg px-5 py-12 sm:py-20"
    >
      <Panel>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-3 text-muted">
          Ez a funkció még készül. Az eseményeket addig is böngészheted.
        </p>
        <Link to="/" className="btn-primary mt-6">
          Események böngészése
        </Link>
      </Panel>
    </main>
  );
}

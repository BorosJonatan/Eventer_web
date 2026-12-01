import { useRef, useState, type ComponentProps } from 'react';
import { Route, Routes } from 'react-router';

import kreativNapokCover from '../../eventer-arculati-demo/dist/kreativ-napok.jpg';
import varosiForumCover from '../../eventer-arculati-demo/dist/varosi-forum.jpg';
import { EventCard } from '../components/events/EventCard';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Panel } from '../components/ui/Panel';
import { SelectField } from '../components/ui/SelectField';
import { TextareaField } from '../components/ui/TextareaField';
import { TextField } from '../components/ui/TextField';

const sampleCities = ['Budapest', 'Debrecen', 'Pécs', 'Szeged'];

type SampleEvent = Omit<ComponentProps<typeof EventCard>, 'location'> & {
  id: string;
  city: string;
  venue: string;
};

const sampleEvents: SampleEvent[] = [
  {
    id: 'kreativ-napok',
    name: 'Kreatív Napok',
    date: '2027-05-22',
    city: 'Budapest',
    venue: 'Fővárosi Kulturális Központ',
    cover: { src: kreativNapokCover },
    status: { label: 'Biztos hely', tone: 'success' },
  },
  {
    id: 'design-workshop',
    name: 'Design Workshop',
    date: '2027-05-30',
    city: 'Debrecen',
    venue: 'Belvárosi Alkotóműhely',
    status: { label: 'Várólistán', tone: 'warning' },
  },
  {
    id: 'varosi-forum',
    name: 'Városi Fórum',
    date: '2027-06-06',
    city: 'Szeged',
    venue: 'Városi Közösségi Ház',
    cover: { src: varosiForumCover },
    status: { label: 'Még nem jelentkeztél', tone: 'neutral' },
  },
];

// Ideiglenes arculati előnézet a kezdőlapon.
function DesignPreview() {
  const [saveFeedback, setSaveFeedback] = useState<'success' | 'error' | null>(
    null,
  );
  const [city, setCity] = useState('');
  const [showCovers, setShowCovers] = useState(true);
  const citySelect = useRef<HTMLSelectElement>(null);
  const filteredEvents = sampleEvents.filter(
    (event) => city === '' || event.city === city,
  );

  function clearCityFilter() {
    setCity('');
    citySelect.current?.focus();
  }

  return (
    <main lang="hu" className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-16">
      <header className="mb-8">
        <h1 className="text-4xl font-light tracking-tight sm:text-5xl">
          Eventer arculat
        </h1>
        <p className="mt-3 max-w-prose leading-relaxed text-muted">
          Próbáld ki az elsődleges és másodlagos gombot, illetve lépj végig az
          elemek között a Tab billentyűvel.
        </p>
      </header>

      <section aria-labelledby="sample-form-title">
        <Panel>
          <h2 id="sample-form-title" className="mb-5 text-2xl tracking-tight">
            Mintaűrlap
          </h2>
          <form
            className="grid gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              setSaveFeedback('success');
            }}
            onReset={() => setSaveFeedback(null)}
            onChange={() => setSaveFeedback(null)}
          >
            <TextField
              label="Esemény neve"
              name="eventName"
              placeholder="Például Kreatív napok"
              hint="Írj be egy nevet a minta kipróbálásához."
              required
            />
            <TextareaField
              label="Esemény leírása"
              name="description"
              hint="Írd le, mire számíthatnak a résztvevők."
              required
            />
            <div className="flex flex-wrap gap-3">
              <Button type="submit">Mentés</Button>
              <Button type="reset" variant="secondary">
                Alaphelyzet
              </Button>
              <Button
                variant="secondary"
                onClick={() => setSaveFeedback('error')}
              >
                Mentési hiba kipróbálása
              </Button>
            </div>
            <Alert tone="success">
              {saveFeedback === 'success' && 'A próba sikerült.'}
            </Alert>
            <Alert tone="error">
              {saveFeedback === 'error' && 'A mentés sikertelen. Próbáld újra.'}
            </Alert>
          </form>
        </Panel>
      </section>

      <section className="mt-6" aria-labelledby="shared-style-title">
        <Panel className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="shared-style-title" className="text-xl tracking-tight">
              Közös gombstílus
            </h2>
            <p className="mt-2 text-sm text-muted">
              A Mentés gomb és ez a link ugyanazt a <code>.btn-primary</code>{' '}
              osztályt használja.
            </p>
          </div>
          <a href="#sample-form-title" className="btn-primary">
            Vissza az űrlaphoz
          </a>
        </Panel>
      </section>

      <section className="mt-6" aria-labelledby="sample-events-title">
        <Panel>
          <h2 id="sample-events-title" className="mb-4 text-2xl tracking-tight">
            Eseménylista
          </h2>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div
              role="group"
              aria-label="Kártyanézet"
              className="flex flex-wrap gap-2"
            >
              <Button
                aria-pressed={showCovers}
                variant={showCovers ? 'primary' : 'secondary'}
                onClick={() => setShowCovers(true)}
              >
                Borítóképes
              </Button>
              <Button
                aria-pressed={!showCovers}
                variant={showCovers ? 'secondary' : 'primary'}
                onClick={() => setShowCovers(false)}
              >
                Kompakt
              </Button>
            </div>
            <div className="w-full sm:w-56">
              <SelectField
                ref={citySelect}
                label="Helyszín"
                name="city"
                value={city}
                onChange={(event) => setCity(event.target.value)}
              >
                <option value="">Minden helyszín</option>
                {sampleCities.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </SelectField>
            </div>
          </div>
          <p role="status" className="sr-only">
            {filteredEvents.length} esemény
          </p>
          {filteredEvents.length > 0 ? (
            <ul
              className={`grid gap-3 sm:grid-cols-2 sm:gap-4 ${showCovers ? '' : 'md:grid-cols-3'}`}
            >
              {filteredEvents.map((event) => (
                <li key={event.id}>
                  <EventCard
                    name={event.name}
                    date={event.date}
                    location={`${event.city} · ${event.venue}`}
                    cover={showCovers ? event.cover : undefined}
                    status={event.status}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="Nincs találat"
              description="Válassz másik helyszínt, vagy állítsd vissza a szűrőt."
              action={
                <Button variant="secondary" onClick={clearCityFilter}>
                  Szűrő törlése
                </Button>
              }
            />
          )}
        </Panel>
      </section>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<DesignPreview />} />
    </Routes>
  );
}

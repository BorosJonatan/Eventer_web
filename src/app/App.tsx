import { Route, Routes } from 'react-router';

import { AuthPlaceholderPage } from '../features/auth/pages/AuthPlaceholderPage';
import { EventDetailsPage } from '../features/events/pages/EventDetailsPage';
import { LandingPage } from '../features/events/pages/LandingPage';
import { DesignPreview } from './DesignPreview';
import { SiteHeader } from './SiteHeader';

export default function App() {
  return (
    <>
      <SiteHeader />
      <Routes>
        <Route index element={<LandingPage />} />
        <Route path="esemeny/:eventId" element={<EventDetailsPage />} />
        <Route
          path="bejelentkezes"
          element={<AuthPlaceholderPage title="Bejelentkezés" />}
        />
        <Route
          path="regisztracio"
          element={<AuthPlaceholderPage title="Regisztráció" />}
        />
        <Route path="arculat" element={<DesignPreview />} />
      </Routes>
    </>
  );
}

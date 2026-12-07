import { Route, Routes } from 'react-router';

import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { CreateEventPage } from '../features/events/pages/CreateEventPage';
import { EventDetailsPage } from '../features/events/pages/EventDetailsPage';
import { LandingPage } from '../features/events/pages/LandingPage';
import { createEventPath } from '../features/events/routes';
import { DesignPreview } from './DesignPreview';
import { SiteHeader } from './SiteHeader';

export default function App() {
  return (
    <>
      <SiteHeader />
      <Routes>
        <Route index element={<LandingPage />} />
        <Route path={createEventPath} element={<CreateEventPage />} />
        <Route path="esemeny/:eventId" element={<EventDetailsPage />} />
        <Route path="bejelentkezes" element={<LoginPage />} />
        <Route path="regisztracio" element={<RegisterPage />} />
        <Route path="arculat" element={<DesignPreview />} />
      </Routes>
    </>
  );
}

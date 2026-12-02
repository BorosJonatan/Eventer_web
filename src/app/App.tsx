import { Route, Routes } from 'react-router';

import { AuthPlaceholderPage } from '../features/auth/pages/AuthPlaceholderPage';
import { LandingPage } from '../features/events/pages/LandingPage';
import { DesignPreview } from './DesignPreview';

export default function App() {
  return (
    <Routes>
      <Route index element={<LandingPage />} />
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
  );
}

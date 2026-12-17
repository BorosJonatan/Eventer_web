import { Route, Routes } from 'react-router';

import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { EventLayout } from '../features/events/EventLayout';
import { CreateEventPage } from '../features/events/pages/CreateEventPage';
import { EventDetailsPage } from '../features/events/pages/EventDetailsPage';
import { EventOverviewPage } from '../features/events/pages/EventOverviewPage';
import { EventSettingsPage } from '../features/events/pages/EventSettingsPage';
import { LandingPage } from '../features/events/pages/LandingPage';
import { PersonalEventsPage } from '../features/events/pages/PersonalEventsPage';
import {
  createEventPath,
  eventSections,
  invitationsSection,
  personalLists,
  workgroupsSection,
} from '../features/events/routes';
import { EventTeamPage } from '../features/events/team/EventTeamPage';
import { DesignPreview } from './DesignPreview';
import { SiteHeader } from './SiteHeader';

export default function App() {
  return (
    <>
      <SiteHeader />
      <Routes>
        <Route index element={<LandingPage />} />
        <Route
          path={personalLists.admin.path}
          element={<PersonalEventsPage role="admin" />}
        />
        <Route
          path={personalLists.participant.path}
          element={<PersonalEventsPage role="participant" />}
        />
        <Route path={createEventPath} element={<CreateEventPage />} />
        <Route path="esemeny/:eventId">
          <Route index element={<EventDetailsPage />} />
          <Route element={<EventLayout />}>
            <Route
              path={eventSections.overview.path}
              element={<EventOverviewPage />}
            />
            <Route
              path={eventSections.settings.path}
              element={<EventSettingsPage />}
            />
            <Route
              path={`${eventSections.settings.path}/${workgroupsSection.path}`}
              element={<EventSettingsPage showWorkgroups />}
            />
            <Route path={eventSections.team.path} element={<EventTeamPage />} />
            <Route
              path={`${eventSections.team.path}/${invitationsSection.path}`}
              element={<EventTeamPage showInvitations />}
            />
          </Route>
        </Route>
        <Route path="bejelentkezes" element={<LoginPage />} />
        <Route path="regisztracio" element={<RegisterPage />} />
        <Route path="arculat" element={<DesignPreview />} />
      </Routes>
    </>
  );
}

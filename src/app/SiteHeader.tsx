import { Link, NavLink } from 'react-router';

import eventerLogo from '../../eventer-arculati-demo/dist/logo.svg';
import { useCurrentAccount } from '../features/auth/session-query';
import { createEventPath, personalLists } from '../features/events/routes';

export function SiteHeader() {
  const { data: account, isPending } = useCurrentAccount();

  return (
    <>
      <a
        href="#tartalom"
        className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-white focus:p-3"
      >
        Ugrás a tartalomra
      </a>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-5 gap-y-3 px-5 py-4 sm:px-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-xl font-bold text-brand-dark"
          >
            <img src={eventerLogo} alt="" width="29" height="33" />
            Eventer
          </Link>
          {account && (
            <nav aria-label="Főmenü" className="event-menu">
              <NavLink to="/" end className="event-menu-link">
                Események
              </NavLink>
              {Object.values(personalLists).map(({ path, title }) => (
                <NavLink key={path} to={path} className="event-menu-link">
                  {title}
                </NavLink>
              ))}
            </nav>
          )}
          {!isPending && (
            <nav
              aria-label="Fiók"
              className="flex min-w-0 flex-wrap gap-2 sm:gap-3"
            >
              {account ? (
                <>
                  <Link to={createEventPath} className="btn-primary text-sm">
                    Esemény létrehozása
                  </Link>
                  <Link
                    to="/bejelentkezes"
                    className="btn-secondary text-sm wrap-anywhere"
                  >
                    {account.username}
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/bejelentkezes" className="btn-secondary text-sm">
                    Bejelentkezés
                  </Link>
                  <Link to="/regisztracio" className="btn-primary text-sm">
                    Regisztráció
                  </Link>
                </>
              )}
            </nav>
          )}
        </div>
      </header>
    </>
  );
}

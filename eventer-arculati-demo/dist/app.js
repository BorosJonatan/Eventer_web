import { getReferenceView, renderReference } from './reference.js';
import { note, pill } from './ui.js';

const events = [
  {
    id: 'kreativ-napok', name: 'Kreatív Napok', date: '2027-05-22', city: 'Budapest',
    venue: 'Fővárosi Kulturális Központ', image: 'kreativ-napok.jpg',
    hours: '09:00–16:30', deadline: 'május 21., 18:00', fee: 'Fizetős',
    description: 'Egy nap beszélgetésekkel és közös gondolkodással azoknak, akik a kreatív iparban dolgoznak vagy most ismerkednek vele.',
    program: [['09:00–09:30', 'Megnyitó'], ['10:00–11:15', 'Szakmai beszélgetés'], ['13:30–14:30', 'Közös műhely']],
  },
  {
    id: 'design-workshop', name: 'Design Workshop', date: '2027-05-30', city: 'Debrecen',
    venue: 'Belvárosi Alkotóműhely', image: 'design-workshop.jpg', status: 'full',
    hours: '10:00–15:00', deadline: 'május 29., 20:00', fee: 'Ingyenes',
    description: 'Kiscsoportos tervezőműhely, ahol egy közös ötletből kézzel fogható prototípust készítünk.',
    program: [['10:00–10:20', 'Ismerkedés és feladat'], ['10:30–13:00', 'Tervezés csoportokban'], ['14:00–15:00', 'A prototípusok bemutatása']],
  },
  {
    id: 'varosi-forum', name: 'Városi Fórum', date: '2027-06-06', city: 'Szeged',
    venue: 'Városi Közösségi Ház', image: 'varosi-forum.jpg',
    hours: '16:00–18:00', deadline: 'június 6., 16:00', fee: 'Ingyenes',
    description: 'Nyilvános beszélgetés a városi közterekről, helyi kezdeményezésekről és a közösségi tervezésről.',
    program: [['16:00–16:15', 'Köszöntő'], ['16:15–17:30', 'Kerekasztal'], ['17:30–18:00', 'Közönségkérdések']],
  },
];

const paths = {
  search: '<circle cx="10.8" cy="10.8" r="6.7"/><path d="m16 16 4.2 4.2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 8-3 8-3 10h18c0-2-3-2-3-10M10 21h4"/>',
  pin: '<path d="M20 10c0 5-8 11-8 11s-8-6-8-11a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  arrow: '<path d="M19 12H5m7 7-7-7 7-7"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2m1-14a3 3 0 0 1 0 6m2 2a4 4 0 0 1 3 4v2"/>',
  schedule: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  ticket: '<path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4Z"/><path d="M15 6v2m0 3v2m0 3v2"/>',
  tasks: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="m8 10 1 1 2-2m-3 6 1 1 2-2m2-4h3m-3 5h3"/>',
  scan: '<path d="M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3m-8 0H5a2 2 0 0 1-2-2v-3M5 12h14"/>',
  arrowRight: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
};

function icon(name, className = '') {
  return `<svg class="${className}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}

const main = document.querySelector('main');
const navigation = document.querySelector('#nav');
const sidebar = document.querySelector('.sidebar');
const menuToggle = document.querySelector('#menu-toggle');
const menuDialog = document.querySelector('#mobile-menu');
const mobileLayout = window.matchMedia('(max-width: 760px)');
const registration = document.querySelector('#registration');
const announcement = document.querySelector('#announcement');
const filters = { search: '', month: '', city: '' };
const storageKey = 'eventer-arculati-demo-jelentkezesek';
const waitlistKey = 'eventer-arculati-demo-varolista';
const modeKey = 'eventer-arculati-demo-nezet';
const dateFormat = new Intl.DateTimeFormat('hu-HU', { month: 'long', day: 'numeric', timeZone: 'UTC' });
let registrations = new Set(['varosi-forum']);
let waitlist = new Set();
let selectedEvent = null;
let mode = 'participant';

try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(saved)) registrations = new Set(saved.filter(id => events.some(event => event.id === id)));
  const savedWaitlist = JSON.parse(localStorage.getItem(waitlistKey));
  if (Array.isArray(savedWaitlist)) waitlist = new Set(savedWaitlist.filter(id => events.some(event => event.id === id && event.status === 'full')));
} catch {
  // The demo can keep its state in memory when storage is unavailable.
}
try {
  if (sessionStorage.getItem(modeKey) === 'admin') mode = 'admin';
} catch {
  // The sidebar can keep its current demo view in memory.
}

const modes = {
  participant: {
    home: '#felfedezes', name: 'Kovács Anna', initials: 'KA', role: 'Résztvevő', profile: '#nezet/profil',
    groups: [
      ['Események', [
        ['#felfedezes', 'Felfedezés', 'search'], ['#esemenyeim', 'Eseményeim', 'calendar'],
        ['#nezet/esemenytortenet', 'Korábbi részvételek', 'schedule'],
      ]],
      ['Fiók', [['#ertesitesek', 'Értesítések', 'bell']]],
    ],
  },
  admin: {
    home: '#nezet/attekintes', name: 'Farkas Júlia', initials: 'FJ', role: 'Admin', profile: '#nezet/admin-profil',
    groups: [
      ['Kreatív Napok', [
        ['#nezet/attekintes', 'Eseménykezelés', 'settings'], ['#nezet/program', 'Program', 'calendar'],
        ['#nezet/szeminariumok', 'Szemináriumok', 'grid'], ['#nezet/kozlemenyek', 'Közlemények', 'bell'],
      ]],
      ['Helyszíni szervezés', [
        ['#nezet/resztvevok', 'Résztvevők', 'ticket'], ['#nezet/beleptetes', 'Beléptetés', 'scan'],
        ['#nezet/szervezok', 'Szervezők és meghívók', 'people'], ['#nezet/munkacsoportok', 'Munkacsoportok', 'people'],
        ['#nezet/muszakok', 'Műszakok', 'schedule'],
        ['#nezet/feladatok', 'Feladatok', 'tasks'],
      ]],
    ],
  },
};

function heading(title, description) {
  return `<header class="page-head"><div><h1>${title}</h1>${description ? `<p>${description}</p>` : ''}</div></header>`;
}

function metadata(event) {
  const date = dateFormat.format(new Date(event.date));
  return `<p class="meta">${icon('calendar')} <time datetime="${event.date}">${date}</time> <span aria-hidden="true">·</span> ${event.city}</p>`;
}

function cards(items, { own = false, featured = false } = {}) {
  return `<div class="cards${own ? ' cards--own' : ''}${featured ? ' cards--featured' : ''}">${items.map((event, index) => {
    const lead = featured && index === 0;
    return `
    <article>
      <a class="card" href="#esemeny/${event.id}">
        <img src="${event.image}" width="380" height="232" alt="">
        <div class="card-info"><h2>${event.name}</h2>${metadata(event)}
          ${lead ? `<p class="card-summary">${event.description}</p><span class="card-more">Eseményadatlap ${icon('arrowRight')}</span>` : ''}
          ${own ? (waitlist.has(event.id) ? pill('Várólistán', 'amber') : pill('Biztos hely', 'green')) : ''}
        </div>
      </a>
    </article>`;
  }).join('')}</div>`;
}

function empty(title, copy, showLink = false) {
  return `<div class="empty"><h2>${title}</h2><p>${copy}</p>${showLink ? '<a class="secondary" href="#felfedezes">Események felfedezése</a>' : ''}</div>`;
}

function updateMatches() {
  const search = filters.search.trim().toLocaleLowerCase('hu-HU');
  const matches = events.filter(event =>
    `${event.name} ${event.city} ${event.venue}`.toLocaleLowerCase('hu-HU').includes(search) &&
    (!filters.month || event.date.slice(5, 7) === filters.month) &&
    (!filters.city || event.city === filters.city)
  );
  document.querySelector('#results').innerHTML = matches.length
    ? `<div class="result-heading"><h2>Közelgő események</h2><span class="quiet">${matches.length} esemény</span></div>${cards(matches, { featured: matches.length === 3 })}`
    : empty('Nincs találat', 'Próbálj másik keresést, dátumot vagy helyszínt.');
  announcement.textContent = `${matches.length} esemény`;
}

function discovery() {
  main.innerHTML = `<div class="content discovery">
    ${heading('Felfedezés', 'Közelgő rendezvények és programok.')}
    <div class="toolbar">
      <label class="field search-field">${icon('search')}<span class="visually-hidden">Esemény keresése</span><input id="search" type="search" placeholder="Esemény keresése"></label>
      <label class="field">${icon('calendar')}<span class="visually-hidden">Dátum</span>
        <select id="month"><option value="">Dátum</option><option value="05">Május</option><option value="06">Június</option></select>${icon('chevron', 'chevron')}
      </label>
      <label class="field">${icon('pin')}<span class="visually-hidden">Helyszín</span>
        <select id="city"><option value="">Helyszín</option>${events.map(event => `<option>${event.city}</option>`).join('')}</select>${icon('chevron', 'chevron')}
      </label>
    </div>
    <section id="results" aria-label="Események"></section>
  </div>`;
  for (const key of Object.keys(filters)) {
    const input = document.querySelector(`#${key}`);
    input.value = filters[key];
    input.addEventListener('input', () => {
      filters[key] = input.value;
      updateMatches();
    });
  }
  updateMatches();
}

function detail(event) {
  const isRegistered = registrations.has(event.id);
  const isWaiting = waitlist.has(event.id);
  const full = event.status === 'full';
  const registrationBlock = isRegistered
    ? `<p>${icon('check')} Biztos helyed van.</p><a class="primary" href="#esemenyeim">Eseményeim</a>
      ${event.id === 'kreativ-napok' ? '<a class="secondary" href="#nezet/sajat-jelentkezes">Saját jelentkezés mintája</a>' : ''}
      <button id="leave" class="secondary">Részvétel lemondása</button>`
    : isWaiting
      ? `${note('Várólistán vagy', 'Biztos hely esetén külön értesítést kapsz.', 'amber')}<button id="leave" class="secondary">Leiratkozás a várólistáról</button>`
      : `${full ? note('Az esemény betelt', 'Várólistára továbbra is feliratkozhatsz.', 'amber') : ''} 
        <button id="join" class="primary">${full ? 'Feliratkozom a várólistára' : 'Jelentkezem'}</button>`;
  main.innerHTML = `<div class="content">
    <a class="back" href="#felfedezes">${icon('arrow')} Felfedezés</a>
    <header class="detail-head"><h1>${event.name}</h1>${metadata(event)}<p class="quiet">${event.hours}</p></header>
    <div class="detail-grid">
      <div class="detail-story">
        <img class="hero" src="${event.image}" alt="">
        <section class="panel"><h2>Az eseményről</h2><p>${event.description}</p>
          <p class="below-panel">Kapcsolattartó <span class="quiet">program@example.com</span></p></section>
        <section class="panel"><h2>Program</h2>
          <ul class="program">${event.program.map(([time, title]) => `<li><span class="program-time">${time}</span>${title}</li>`).join('')}</ul>
        </section>
      </div>
      <section class="panel booking">
        <h2>Jelentkezés</h2>
        <p class="meta">${icon('pin')} ${event.venue}</p>
        <p class="quiet">Határidő: ${event.deadline}<br>${event.fee}</p>
        ${registrationBlock}
      </section>
    </div>
  </div>`;
  function showRegistration(action, title, copy) {
    selectedEvent = { event, action };
    registration.returnValue = 'cancel';
    registration.querySelector('h2').textContent = title;
    registration.querySelector('#registration-copy').textContent = copy;
    registration.showModal();
  }
  document.querySelector('#join')?.addEventListener('click', () => {
    if (full) showRegistration('wait', 'Feliratkozás a várólistára', 'Biztos hely esetén külön értesítést kapsz. Várólistásként még nem léptethetnek be, és szemináriumra sem jelentkezhetsz.');
    else showRegistration('join', 'Jelentkezés', `Jelentkezel a következő eseményre? ${event.name}`);
  });
  document.querySelector('#leave')?.addEventListener('click', () => {
    if (isWaiting) showRegistration('leave-wait', 'Leiratkozás a várólistáról', `Leiratkozol a(z) ${event.name} esemény várólistájáról?`);
    else showRegistration('leave', 'Részvétel lemondása', 'A helyed felszabadul, és az eseményhez tartozó szemináriumi jelentkezéseid és várólistás helyeid is megszűnnek.');
  });
}

function myEvents() {
  const items = events.filter(event => registrations.has(event.id) || waitlist.has(event.id));
  main.innerHTML = `<div class="content">${heading('Eseményeim', 'Jelentkezéseid és várólistás helyeid.')}
    <div class="reference-split">
      <section aria-label="Aktuális eseményeim">
        ${items.length ? cards(items, { own: true }) : empty('Még nincs jelentkezésed', 'A jelentkezéseid itt jelennek meg.', true)}
      </section>
      <section class="panel participation-summary">
        <h2>Részvételi állapot</h2>
        <dl><div><dt>Biztos hely</dt><dd>${registrations.size}</dd></div>
            <div><dt>Várólistán</dt><dd>${waitlist.size}</dd></div></dl>
        <a class="secondary" href="#nezet/esemenytortenet">Korábbi részvételek</a>
      </section>
    </div>
  </div>`;
}

function notifications() {
  const items = [...registrations, ...waitlist].reverse().map(id => events.find(event => event.id === id));
  main.innerHTML = `<div class="content focused-content">${heading('Értesítések')}
    ${items.length ? `<div class="notice-list">${items.map(event => `
      <a class="panel notice" href="#esemeny/${event.id}">${icon('check')}
        <div><strong>${event.name}</strong><p>${waitlist.has(event.id)
          ? 'Várólistára kerültél. Biztos hely esetén külön értesítést kapsz.'
          : 'Visszaigazoltuk a jelentkezésed. Biztos helyed van.'}</p></div>
      </a>`).join('')}</div>` : empty('Nincs értesítés', 'A jelentkezési visszaigazolások itt jelennek meg.')}
  </div>`;
}

function renderNavigation(activeHref) {
  const profile = modes[mode];
  document.querySelectorAll('.brand').forEach(brand => { brand.href = profile.home; });
  document.querySelectorAll('[data-mode]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  });
  navigation.innerHTML = profile.groups.map(([name, links]) => `<div class="nav-section"><span>${name}</span>
    ${links.map(([href, label, symbol]) => `<a href="${href}" ${href === activeHref ? 'aria-current="page"' : ''}>
      ${icon(symbol)} ${label}</a>`).join('')}</div>`).join('');
  const referenceLink = document.querySelector('#reference-link');
  referenceLink.innerHTML = `${icon('grid')} Összes nézet`;
  if (activeHref === '#osszes-nezet') referenceLink.setAttribute('aria-current', 'page');
  else referenceLink.removeAttribute('aria-current');
  const profileLink = document.querySelector('.profile');
  profileLink.href = profile.profile;
  profileLink.setAttribute('aria-label', `${profile.name} · ${profile.role} · Saját profil`);
  profileLink.innerHTML = `<span class="avatar" aria-hidden="true">${profile.initials}</span>
    <span>${profile.name}<small>${profile.role} · Demófiók</small></span>`;
}

function render(moveFocus = false) {
  const [route, eventId] = location.hash.slice(1).split('/');
  const event = route === 'esemeny' && events.find(item => item.id === eventId);
  const reference = getReferenceView(route, eventId);
  mode = reference ? reference.mode ?? mode : 'participant';
  try {
    sessionStorage.setItem(modeKey, mode);
  } catch {
    // The current mode is still available in this tab.
  }
  const activeHref = event ? '#felfedezes' : location.hash || '#felfedezes';
  renderNavigation(activeHref);

  if (reference) renderReference(main, reference);
  else if (event) detail(event);
  else if (route === 'esemenyeim') myEvents();
  else if (route === 'ertesitesek') notifications();
  else discovery();
  document.title = `Eventer · ${main.querySelector('h1').textContent}`;

  if (moveFocus) {
    window.scrollTo(0, 0);
    main.focus();
  }
}

function syncMenuLayout() {
  if (mobileLayout.matches) {
    menuDialog.append(sidebar);
    return;
  }

  if (menuDialog.open) menuDialog.close();
  menuDialog.before(sidebar);
}

menuToggle.addEventListener('click', () => {
  menuDialog.showModal();
  menuToggle.setAttribute('aria-expanded', 'true');
});

document.querySelector('#menu-close').addEventListener('click', () => menuDialog.close());
menuDialog.addEventListener('click', event => {
  if (event.target === menuDialog) menuDialog.close();
});
menuDialog.addEventListener('close', () => {
  menuToggle.setAttribute('aria-expanded', String(menuDialog.open));
});

sidebar.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (menuDialog.open && link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    menuDialog.close();
  }
});

mobileLayout.addEventListener('change', syncMenuLayout);
syncMenuLayout();

document.querySelector('.mode-switch').addEventListener('click', event => {
  const next = event.target.closest('button[data-mode]')?.dataset.mode;
  if (next && next !== mode) location.hash = modes[next].home;
});

registration.addEventListener('close', () => {
  const selection = selectedEvent;
  selectedEvent = null;
  if (!selection || registration.returnValue !== 'confirm') return;
  const { event, action } = selection;
  const status = {
    join: () => { registrations.add(event.id); return 'Jelentkezés visszaigazolva'; },
    wait: () => { waitlist.add(event.id); return 'Feliratkoztál a várólistára'; },
    leave: () => { registrations.delete(event.id); return 'A részvételt lemondtad'; },
    'leave-wait': () => { waitlist.delete(event.id); return 'Leiratkoztál a várólistáról'; },
  };
  const message = status[action]();
  try {
    localStorage.setItem(storageKey, JSON.stringify([...registrations]));
    localStorage.setItem(waitlistKey, JSON.stringify([...waitlist]));
  } catch {
    // The current tab still shows the confirmed registration.
  }
  render(true);
  announcement.textContent = `${message}: ${event.name}`;
});

document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
});
window.addEventListener('hashchange', () => {
  if (menuDialog.open) menuDialog.close();
  render(true);
});
render();

import { publicViews } from './public-views.js';
import { organizerViews } from './organizer-views.js';
import { admissionViews } from './admission-views.js';
import { seminarViews } from './seminar-views.js';
import { teamViews } from './team-views.js';

const groups = [
  ['public', 'Felfedezés és fiók'],
  ['participation', 'Saját részvétel'],
  ['event', 'Esemény és program'],
  ['admission', 'Jelentkezések és beléptetés'],
  ['seminars', 'Szemináriumok'],
  ['team', 'Szervezői munka'],
];

const directViews = [
  ['public', 'felfedezes', 'Felfedezés', 'Keresés, időpontszűrés és eseménykártyák.'],
  ['public', 'esemeny/kreativ-napok', 'Nyilvános eseményadatlap', 'Eseményinformációk, program és jelentkezés.'],
  ['participation', 'esemenyeim', 'Eseményeim', 'Aktuális események és korábbi részvételek.'],
  ['participation', 'ertesitesek', 'Értesítések', 'Jelentkezési visszajelzések és eseményhírek.'],
].map(([group, href, title, description]) => ({ group, href: '#' + href, title, description }));

const views = [...publicViews, ...organizerViews, ...admissionViews, ...seminarViews, ...teamViews]
  .map(view => ({
    ...view,
    href: '#nezet/' + view.id,
    mode: view.mode ?? (view.participant || ['public', 'participation'].includes(view.group) ? 'participant' : 'admin'),
  }));
const catalog = [...directViews, ...views];
const galleryView = { id: 'osszes-nezet', title: 'Összes nézet' };

function searchKey(value) {
  return value.toLocaleLowerCase('hu-HU').normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

function gallery(main) {
  main.innerHTML = `<div class="content reference catalog">
    <header class="ref-head gallery-head"><h1>Összes nézet</h1>
      <p>Az Eventer asztali MVP-jének kattintható képernyőtára.</p></header>
    <div class="catalog-filters">
      <label class="reference-field"><span>Nézet keresése</span><input id="catalog-search" type="search" placeholder="Például beléptetés"></label>
      <label class="reference-field"><span>Terület</span><select id="catalog-group">
        <option value="">Minden terület</option>${groups.map(([id, title]) => `<option value="${id}">${title}</option>`).join('')}
      </select></label>
    </div>
    <p id="catalog-count" class="quiet" role="status"></p>
    <div id="catalog-results"></div>
  </div>`;

  const search = main.querySelector('#catalog-search');
  const group = main.querySelector('#catalog-group');
  const results = main.querySelector('#catalog-results');
  const count = main.querySelector('#catalog-count');

  function filter() {
    const query = searchKey(search.value.trim());
    const matches = catalog.filter(view => (!group.value || view.group === group.value) &&
      searchKey(`${view.title} ${view.description}`).includes(query));
    count.textContent = `${matches.length} nézet`;
    results.innerHTML = groups.map(([id, title]) => {
      const items = matches.filter(view => view.group === id);
      if (!items.length) return '';
      return `<section class="catalog-group"><header><h2>${title}</h2><span>${items.length} nézet</span></header><div class="catalog-grid">
        ${items.map(view => `<a class="catalog-card" href="${view.href}">
          <h3>${view.title}</h3><p>${view.description}</p><span class="catalog-arrow" aria-hidden="true">↗</span></a>`).join('')}
      </div></section>`;
    }).join('') || '<div class="empty"><h2>Nincs ilyen nézet</h2><p>Próbálj másik kifejezést vagy területet.</p></div>';
  }

  search.addEventListener('input', filter);
  group.addEventListener('change', filter);
  filter();
}

export function getReferenceView(route, id) {
  if (route === galleryView.id) return galleryView;
  if (route === 'nezet') return views.find(view => view.id === id);
}

export function renderReference(main, view) {
  if (view === galleryView) {
    gallery(main);
    return;
  }

  const adminContext = view.mode === 'admin' && view.group !== 'public' && view.id !== 'attekintes';
  const group = groups.find(([key]) => key === view.group)[1];
  main.innerHTML = `<div class="content reference">
    <nav class="crumbs" aria-label="Útvonal">${adminContext
      ? '<a href="#nezet/attekintes">Eseménykezelés</a>' : '<a href="#osszes-nezet">Összes nézet</a>'}
      <span aria-hidden="true">/</span><span>${group}</span>
    </nav>
    ${view.hasOwnHeading ? '' : `<header class="ref-head"><h1>${view.title}</h1><p>${view.intro ?? view.description}</p></header>`}
    ${view.body()}
  </div>`;

  for (const formElement of main.querySelectorAll('form[data-result]')) {
    formElement.addEventListener('submit', event => {
      event.preventDefault();
      formElement.querySelector('[role="status"]').textContent = formElement.dataset.result;
    });
  }

  for (const button of main.querySelectorAll('button[data-open]')) {
    button.addEventListener('click', () => {
      const popup = document.getElementById(button.dataset.open);
      popup.returnValue = 'cancel';
      popup.showModal();
    });
  }
  for (const popup of main.querySelectorAll('dialog[data-reference-dialog]')) {
    popup.addEventListener('close', () => {
      if (popup.returnValue !== 'confirm') return;
      const result = main.querySelector(`[data-result-for="${popup.id}"]`);
      result.textContent = result.dataset.message;
    });
  }
  for (const input of main.querySelectorAll('[data-table-search]')) {
    input.addEventListener('input', () => {
      const query = searchKey(input.value.trim());
      const section = input.closest('.table-search');
      const rows = [...section.querySelectorAll('tbody tr')];
      for (const row of rows) row.hidden = !searchKey(row.textContent).includes(query);
      section.querySelector('.table-empty').hidden = rows.some(row => !row.hidden);
    });
  }
  view.bind?.(main);
}

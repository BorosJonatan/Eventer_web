import { actions, dialog, field, form, list, note, panel, routeLink, select, table } from './ui.js';

const eventStart = '2027-05-22T09:00';
const eventEnd = '2027-05-22T16:30';
const dateTime = (name, value) => `<input name="${name}" type="datetime-local" ${value ? `value="${value}"` : ''} required>`;

function eventFields(editing) {
  return `<div class="field-pair">${field('Esemény neve', editing ? '<input value="Kreatív Napok" required>' : '<input required>')}
      ${field('Helyszín', editing ? '<input value="Fővárosi Kulturális Központ" required>' : '<input required>')}</div>` +
    `<div class="field-pair">${field('Kezdés', dateTime('start', editing ? eventStart : ''))}
      ${field('Befejezés', dateTime('end', editing ? eventEnd : ''))}</div>` +
    field('Nyilvános kapcsolattartó e-mail-címe', editing
      ? '<input required type="email" value="program@example.com">' : '<input required type="email">') +
    field('Leírás', `<textarea rows="3">${editing ? 'Szakmai beszélgetések és közös alkotás a kreatív iparról.' : ''}</textarea>`) +
    field('Borítókép', '<input type="file" accept="image/*">') +
    `<div class="field-pair">${field('Férőhely (opcionális)',
      `<input type="number" min="1" ${editing ? 'value="120"' : 'placeholder="Nincs korlát"'}>`)}
      ${field('Díjazás', select(editing ? ['Fizetős', 'Ingyenes', 'Nincs megadva'] : ['Nincs megadva', 'Ingyenes', 'Fizetős']))}</div>`;
}

function bindTimeOrder(main) {
  const start = main.querySelector('[name="start"]');
  const end = main.querySelector('[name="end"]');
  const validate = () => {
    end.setCustomValidity(start.value && end.value && end.value <= start.value
      ? 'A befejezésnek a kezdés utánra kell esnie.' : '');
  };
  start.addEventListener('input', validate);
  end.addEventListener('input', validate);
  validate();
}

export const organizerViews = [
  {
    group: 'event', id: 'attekintes', title: 'Eseménykezelés', description: 'Szervezői kezdőnézet a programhoz és a jelentkezésekhez.',
    hasOwnHeading: true,
    body: () => `
      <header class="admin-hero">
        <div><p>Eseménykezelés</p><h1>Kreatív Napok</h1>
          <p>2027. május 22. · Fővárosi Kulturális Központ</p></div>
        ${actions(routeLink('esemeny-szerkesztese', 'Eseményadatok szerkesztése', 'primary'),
          routeLink('esemeny-letrehozasa', 'Új esemény'))}
      </header>
      <div class="stats">
        <div class="panel"><span>Biztos hely</span><strong>118 <small>/ 120</small></strong></div>
        <div class="panel"><span>Várólistán</span><strong>0</strong></div>
        <div class="panel"><span>Jelentkezés</span><strong class="stat-text">Nyitva</strong><small>Zárás május 21-én, 18:00-kor</small></div>
      </div>
      <div class="reference-split">
        ${panel('Következő programpontok', list([
          ['Megnyitó', '09:00–09:30 · Nagyterem'],
          ['Szakmai beszélgetés', '10:00–11:15 · Nagyterem'],
          ['Közös műhely', '13:30–14:30 · Műhelyterem'],
        ]), routeLink('program', 'Teljes program'))}
        ${panel('Szervezői műveletek', `<div class="stack">
          ${routeLink('resztvevok', 'Résztvevők és várólista')}
          ${routeLink('beleptetes', 'Beléptetés')}
          <a class="secondary" href="#esemeny/kreativ-napok">Nyilvános adatlap</a>
        </div>`)}
      </div>
      ${panel('Az esemény területei', actions(
        routeLink('szeminariumok', 'Szemináriumok'), routeLink('munkacsoportok', 'Munkacsoportok'),
        routeLink('szervezok', 'Szervezők'), routeLink('muszakok', 'Műszakok'), routeLink('feladatok', 'Feladatok'),
        routeLink('kozlemenyek', 'Közlemények'), routeLink('esemeny-allapot', 'Eseményállapot')))}`,
  },
  {
    group: 'event', id: 'esemeny-letrehozasa', title: 'Új esemény', description: 'Alapadatok, opcionális férőhely és azonnali közzététel.',
    body: () => `<div class="reference-narrow">${panel('Eseményadatok', form(
      eventFields(false) +
      note('Az esemény azonnal megjelenik', 'A publikus adatlapon a kapcsolattartáshoz itt megadott e-mail-cím látható.'),
      'Esemény közzététele', 'A közzététel mintája sikeres.'))}</div>`,
    bind: bindTimeOrder,
  },
  {
    group: 'event', id: 'esemeny-szerkesztese', title: 'Eseményadatok szerkesztése',
    description: 'Időpont, helyszín, férőhely és nyilvános adatok.',
    body: () => `<div class="reference-split">
      ${panel('Kreatív Napok', form(eventFields(true),
        'Változások mentése', 'A mentési visszajelzés mintája.'))}
      ${panel('Kapcsolódó beállítások', '<div class="stack">' +
        routeLink('jelentkezesi-idoszak', 'Jelentkezési időszak') + routeLink('ferohely', 'Férőhely módosítása') +
        routeLink('szeminariummodul', 'Szemináriummodul') + routeLink('esemeny-allapot', 'Eseményállapot') + '</div>' +
        '<div class="below-panel">' + note('Időpont vagy helyszín változása',
          'A jelentkezők, várólistások és szervezők értesítést és e-mailt kapnak. Az időpont módosításakor a jelentkezési határidőt és az érintett programpontokat is ellenőrizni kell.') + '</div>')}
    </div>`,
    bind: bindTimeOrder,
  },
  {
    group: 'event', id: 'program', title: 'Program', description: 'Jelentkezés nélküli, időrendbe rendezett általános programpontok.',
    body: () => panel('Május 22., szombat', table(
      ['Programpont', 'Kezdés', 'Befejezés', 'Helyszín'],
      [['Megnyitó', '09:00', '09:30', 'Nagyterem'], ['Szakmai beszélgetés', '10:00', '11:15', 'Nagyterem'], ['Közös műhely', '13:30', '14:30', 'Műhelyterem']]),
      actions('<a class="secondary" href="#esemeny/kreativ-napok">Publikus program</a>', routeLink('program-szerkesztese', 'Új programpont', 'primary'))),
  },
  {
    group: 'event', id: 'program-szerkesztese', title: 'Programpont szerkesztése',
    description: 'Általános programpont adatai és teremütközési figyelmeztetés.',
    body: () => `<div class="reference-narrow">
      ${panel('Új általános programpont', form(
        field('Név', '<input required value="Záróbeszélgetés">') +
        `<div class="field-pair">${field('Kezdés', dateTime('start', '2027-05-22T15:00'))}${field('Befejezés', dateTime('end', '2027-05-22T16:00'))}</div>` +
        field('Helyszín (opcionális)', '<input value="Nagyterem">'), 'Programpont mentése', 'A programpont mentésének mintája.'))}
      ${panel('Teremütközési állapot', note('Szemináriummal ütköző programpont',
        'A programpont megerősítéssel menthető. Az ütközés idején az érintett szeminárium nem fogad új jelentkezést, a meglévő helyek megmaradnak.', 'amber') +
        actions(dialog('confirm-program', 'Mented ütközéssel?', '<p>Az érintett szeminárium jelentkezői értesítést kapnak.</p>',
          'Mentés megerősítése', 'A teremütközéses mentés mintája.')))}
    </div>`,
    bind: bindTimeOrder,
  },
  {
    group: 'event', id: 'esemeny-allapot', title: 'Eseményállapot', description: 'Lemondás, visszaállítás és törlés feltételei.',
    body: () => `<div class="reference-split">
      ${panel('Kreatív Napok', '<p>Az esemény vége előtt lemondható. A lemondás szünetelteti a jelentkezést, a meghívók elfogadását és a beléptetést.</p>' +
        actions(dialog('cancel-event', 'Lemondod az eseményt?',
          '<p>Az érintettek azonnal alkalmazásbeli értesítést kapnak. A lemondási e-mail tíz perc múlva indul, ha addig az eseményt nem állítod vissza.</p>',
          'Esemény lemondása', 'A lemondás visszajelzésének mintája.', 'primary danger'),
        routeLink('esemeny-visszaallitas', 'Visszaállítás mintája')))}
      ${panel('Törlés', note('A törlés itt nem elérhető', 'Ehhez az eseményhez már tartozik résztvevői jelentkezés.', 'amber'))}
    </div>
    ${panel('Törölhető esemény mintája', '<p>Nyári Ötletműhely · 0 korábbi jelentkezés · 0 csatlakozott szervező · 2 függő meghívó</p>' +
      actions(dialog('delete-event', 'Törlöd a Nyári Ötletműhelyt?',
        '<p>Elvész az esemény adatlapja, a programja és az 1 létrehozott szemináriuma. A 2 függő meghívó érvénytelenné válik, a címzettek e-mailt kapnak.</p>',
        'Esemény törlése', 'A törlés visszajelzésének mintája.', 'primary danger')))}`,
  },
  {
    group: 'event', id: 'esemeny-visszaallitas', title: 'Esemény visszaállítása',
    description: 'Lemondott esemény és a korábbi jelentkezések visszaállítása.',
    body: () => `<div class="reference-narrow">${panel('Kreatív Napok', note('Lemondva', 'A meghirdetett végéig az esemény visszaállítható.', 'red') +
      actions(dialog('restore-event', 'Visszaállítod az eseményt?',
        '<p>A közben visszavont jelentkezések lezárva maradnak. A korábban külön lemondott szemináriumok lemondottak maradnak. Az érintettek értesítést kapnak.</p>',
        'Esemény visszaállítása', 'A visszaállítás visszajelzésének mintája.')))}</div>`,
  },
];

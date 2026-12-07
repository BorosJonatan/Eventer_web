import { actions, dialog, field, form, list, note, panel, pill, routeLink, select, table } from './ui.js';

const events = [
  ['Digitális történetmesélés', '11:30–12:30 · Stúdió', '18 / 20 hely', 'szeminarium-adatlap'],
  ['Tipográfiai műhely', '14:30–15:30 · Műhelyterem', '16 / 16 hely', 'szeminarium-varolista'],
  ['Portfólió építése', '14:45–15:45 · Stúdió', '9 / 12 hely', 'szeminarium-utkozes'],
];

export const seminarViews = [
  {
    group: 'seminars', participant: true, id: 'szeminarium-sajat', title: 'Választható szemináriumok',
    description: 'Résztvevői lista, férőhelyek és szemináriumi jelentkezés.',
    intro: 'Kreatív Napok · május 22. · Biztos eseményhely',
    body: () => panel('Szemináriumok', list(events.map(([name, time, places, id]) =>
      [name, `${time} · ${places}`, routeLink(id, 'Megnyitás')]))),
  },
  {
    group: 'seminars', participant: true, id: 'szeminarium-adatlap', title: 'Szeminárium adatlapja',
    description: 'Időpont, terem és jelentkezés szabad helyre.',
    intro: 'Digitális történetmesélés · Kreatív Napok',
    body: () => `<div class="reference-split">
      ${panel('Digitális történetmesélés', '<p>Gyakorlati műhely digitális történetek felépítéséről.</p>' +
        list([['Időpont', '2027. május 22., 11:30–12:30'], ['Terem', 'Stúdió']]))}
      ${panel('Jelentkezés', list([['Férőhely', '18 jelentkező', pill('2 szabad hely', 'green')]]) +
        actions(dialog('join-seminar', 'Jelentkezel a szemináriumra?',
          '<p>Digitális történetmesélés · 11:30–12:30 · Stúdió</p>',
          'Jelentkezem', 'A biztos szemináriumi hely visszajelzésének mintája.'),
        routeLink('szeminarium-sajat', 'További szemináriumok')))}
    </div>`,
  },
  {
    group: 'seminars', participant: true, id: 'szeminarium-varolista', title: 'Szemináriumi várólista',
    description: 'Feliratkozás betelt szemináriumra, visszajelzés és lemondás.',
    intro: 'Tipográfiai műhely · május 22., 14:30–15:30 · Műhelyterem',
    body: () => `<div class="reference-split">
      ${panel('Minden hely foglalt', note('Betelt', 'Feliratkozhatsz a várólistára. Ha a szeminárium kezdete előtt helyet kapsz, értesítünk.', 'amber') +
        actions(dialog('seminar-wait', 'Feliratkozol a várólistára?', '<p>A feliratkozáshoz biztos eseményhelyed van.</p>',
          'Feliratkozom', 'A szemináriumi várólistás visszajelzés mintája.')))}
      ${panel('Saját várólistás hely mintája', list([['Tipográfiai műhely', '14:30–15:30 · Műhelyterem', pill('Várólistán', 'amber')]]) +
        actions(dialog('leave-seminar-wait', 'Leiratkozol a várólistáról?',
          '<p>A szemináriumi várólistás helyed megszűnik.</p>', 'Leiratkozás', 'A leiratkozás visszajelzésének mintája.', 'secondary')))}
    </div>`,
  },
  {
    group: 'seminars', participant: true, id: 'szeminarium-utkozes', title: 'Szemináriumi jelentkezés ütközéssel',
    description: 'Átfedő biztos hely vagy várólista miatti visszajelzés.',
    body: () => `<div class="reference-narrow">${panel('Portfólió építése',
      note('Az időpont ütközik', 'Ez a szeminárium 14:45–15:45 között tart, és átfed a Tipográfiai műhely 14:30–15:30-as várólistás helyével. A meglévő várólistás hely lemondása után jelentkezhetsz.', 'red') +
      actions(routeLink('szeminarium-varolista', 'Meglévő várólistás hely megnyitása')))}</div>`,
  },
  {
    group: 'seminars', id: 'szeminariumok', title: 'Szemináriumok kezelése',
    description: 'Szemináriumi állapotok és férőhelyek szervezői listája.',
    body: () => panel('Kreatív Napok', table(['Szeminárium', 'Időpont és terem', 'Résztvevők', 'Szervezők', 'Összesen', 'Várólistán'],
      [[routeLink('szeminarium-jelentkezok', 'Digitális történetmesélés', 'text-link'), '11:30–12:30 · Stúdió', '16', '2', '18 / 20', '0'],
        [routeLink('szeminarium-varolista', 'Tipográfiai műhely', 'text-link'), '14:30–15:30 · Műhelyterem', '14', '2', '16 / 16', '3'],
        ['Portfólió építése', '14:45–15:45 · Stúdió', '8', '1', '9 / 12', '0']]),
    actions(routeLink('szeminarium-szerkesztese', 'Új szeminárium', 'primary'), routeLink('szeminariummodul', 'Modul beállításai'))),
  },
  {
    group: 'seminars', id: 'szeminarium-szerkesztese', title: 'Szeminárium szerkesztése',
    description: 'Név, terem, kezdés, befejezés, jelentkezés nyitása és opcionális férőhely.',
    body: () => `<div class="reference-split">
      ${panel('Szeminárium adatai', form(
        field('Név', '<input value="Digitális történetmesélés" required>') +
        field('Terem', '<input value="Stúdió" required>') +
        `<div class="field-pair">${field('Kezdés', '<input name="seminar-start" type="datetime-local" required value="2027-05-22T11:30" min="2027-05-22T09:00" max="2027-05-22T16:29">')}
        ${field('Befejezés', '<input name="seminar-end" type="datetime-local" required value="2027-05-22T12:30" min="2027-05-22T09:01" max="2027-05-22T16:30">')}</div>` +
        field('Jelentkezés nyitása (opcionális)', '<input name="seminar-opens" type="datetime-local">', 'Üresen hagyva a jelentkezés azonnal megnyílik.') +
        field('Férőhely', '<input type="number" min="1" value="20">', 'Korlátozott férőhelyhez várólista tartozik.'),
        'Szeminárium mentése', 'A szeminárium mentésének mintája.'))}
      ${panel('Ütközési visszajelzés', note('A Nagyterem foglalt', '10:00–11:15 között itt van a Szakmai beszélgetés általános programpont. Válassz másik termet vagy időpontot.', 'red'))}
    </div>`,
    bind: main => {
      const [start, end, opens] = main.querySelectorAll('[name^="seminar-"]');
      const validate = () => {
        end.setCustomValidity(start.value && end.value && start.value >= end.value
          ? 'A befejezésnek a kezdés utánra kell esnie.' : '');
        opens.setCustomValidity(opens.value && end.value && opens.value >= end.value
          ? 'A jelentkezésnek a szeminárium vége előtt kell megnyílnia.' : '');
      };
      for (const input of [start, end, opens]) input.addEventListener('input', validate);
      validate();
    },
  },
  {
    group: 'seminars', id: 'szeminarium-jelentkezok', title: 'Szemináriumi jelentkezők',
    description: 'Biztos helyek és várólista, szerepenkénti létszámmal.',
    intro: 'Digitális történetmesélés · 11:30–12:30 · Stúdió',
    body: () => `<div class="stats"><div class="panel"><span>Résztvevő</span><strong>16</strong></div>
      <div class="panel"><span>Szervező</span><strong>2</strong></div><div class="panel"><span>Biztos hely összesen</span><strong>18 <small>/ 20</small></strong></div></div>
      ${panel('Jelentkezési lista', table(['Név', 'Eseményszerep', 'Szemináriumi állapot'],
        [['Kovács Anna', 'Résztvevő', pill('Biztos hely', 'green')], ['Bíró Emese', 'Segítő', pill('Biztos hely', 'green')]]),
      actions(routeLink('szeminarium-korrekcio', 'Korrekció mintája'), routeLink('szeminarium-lemondas', 'Lemondás mintája')))}`,
  },
  {
    group: 'seminars', id: 'szeminarium-lemondas', title: 'Szeminárium lemondása',
    description: 'Lemondási megerősítés és a jelentkezések lezárása.',
    body: () => `<div class="reference-narrow">${panel('Digitális történetmesélés',
      note('18 jelentkezést érint', 'Lemondáskor az érintettek alkalmazásbeli értesítést és e-mailt kapnak. Az előzmények megmaradnak.', 'amber') +
      actions(dialog('cancel-seminar', 'Lemondod a szemináriumot?', '<p>A jelentkezések lezárulnak.</p>',
        'Szeminárium lemondása', 'A szeminárium lemondásának mintája.', 'primary danger')))}</div>`,
  },
  {
    group: 'seminars', id: 'szeminarium-korrekcio', title: 'Szemináriumi jelentkezés javítása',
    description: 'Lezárt szeminárium jelentkezésének utólagos javítása indoklással.',
    body: () => `<div class="reference-narrow">${panel('Digitális történetmesélés · véget ért', form(
      field('Személy', select(['Nagy Lili', 'Kovács Anna'])) +
      field('Művelet', select(['Tévesen kimaradt jelentkezés rögzítése', 'Tévesen rögzített jelentkezés megszüntetése'])) +
      field('Indoklás', '<textarea rows="3" required></textarea>') +
      '<p class="quiet">A korrekció a jelentkezési nyilvántartást módosítja. Az eseményhez nincs szemináriumi jelenléti nyilvántartás.</p>',
      'Korrekció rögzítése', 'A szemináriumi korrekció visszajelzésének mintája.'))}</div>`,
  },
  {
    group: 'seminars', id: 'szeminariummodul', title: 'Szemináriummodul',
    description: 'Modul állapota és az aktív helyek miatt tiltott kikapcsolás.',
    body: () => `<div class="reference-narrow">${panel('Modulbeállítás', 
      '<label class="toggle-row"><input type="checkbox" checked disabled> Szemináriumok bekapcsolva</label>' +
      '<div class="below-panel">' + note('Most nem kapcsolható ki', 'Aktív szemináriumi jelentkezés vagy várólista akadályozza a kikapcsolást.', 'amber') + '</div>' +
      table(['Szeminárium', 'Aktív hely', 'Várólistán'],
        [['Digitális történetmesélés', '18', '0'], ['Tipográfiai műhely', '16', '3']]),
      routeLink('szeminariumok', 'Szemináriumok'))}</div>`,
  },
];

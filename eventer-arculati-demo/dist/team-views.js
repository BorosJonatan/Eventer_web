import { actions, dialog, field, form, list, note, panel, pill, routeLink, searchTable, select, table } from './ui.js';

const taskStates = ['Nincs elkezdve', 'Folyamatban', 'Elvégezve'];
const organizers = ['Bíró Emese', 'Tóth Márk', 'Farkas Júlia'];

export const teamViews = [
  {
    group: 'team', id: 'szervezok', title: 'Szervezők és meghívók',
    description: 'A szervezői lista a résztvevőktől elkülönítve, függő meghívókkal.',
    body: () => `${panel('Szervezők', searchTable('Név vagy e-mail-cím', ['Név', 'E-mail', 'Eseményszerep', 'Beléptetés'],
      [['Farkas Júlia', 'julia@example.com', pill('Admin'), 'Még nem lépett be'],
        ['Tóth Márk', 'mark@example.com', pill('Vezető'), 'Még nem lépett be'],
        ['Bíró Emese', 'emese@example.com', pill('Segítő'), 'Még nem lépett be']]),
    actions(routeLink('munkacsoportok', 'Munkacsoportok'), routeLink('admin-atadas', 'Adminátadás')))}
    ${panel('Függő meghívók', table(['E-mail', 'Szerep', 'Állapot'],
      [['marton@example.com', 'Segítő', pill('Elfogadásra vár', 'amber')]]),
    routeLink('meghivo-kuldese', 'Meghívó küldése', 'primary'))}`,
  },
  {
    group: 'team', id: 'meghivo-kuldese', title: 'Meghívó küldése',
    description: 'Szerepmeghívó e-mail-címre, vagy meglévő meghívó kezelése.',
    body: () => `<div class="reference-split">
      ${panel('Új meghívó', form(
        field('Címzett e-mail-címe', '<input type="email" required>') +
        field('Eseményszerep', select(['Résztvevő', 'Segítő', 'Vezető'])) +
        '<p class="quiet">A meghívót a címzett az ehhez az e-mailhez tartozó igazolt fiókjával fogadhatja el.</p>',
        'Meghívó küldése', 'A meghívó küldésének mintája.'))}
      ${panel('marton@example.com', list([['Segítői meghívó', 'Május 15-én elküldve', pill('Függőben', 'amber')]]) +
        actions(dialog('resend-invite', 'Újraküldöd a meghívót?', '<p>A korábbi meghívólink érvénytelenné válik.</p>',
          'Újraküldés', 'Az újraküldés visszajelzésének mintája.', 'secondary'),
        dialog('revoke-invite', 'Visszavonod a meghívót?', '<p>A címzett a korábbi linken már nem fogadhatja el.</p>',
          'Visszavonás', 'A visszavonás visszajelzésének mintája.', 'secondary text-danger')))}
    </div>`,
  },
  {
    group: 'team', id: 'admin-atadas', title: 'Adminszerep átadása',
    description: 'Átadási felkérés meglévő vezetőnek, függő és elfogadott állapot.',
    body: () => `<div class="reference-split">
      ${panel('Adminátadási felkérés', list([['Tóth Márk', 'Jelenlegi szerep: vezető', pill('Elfogadásra vár', 'amber')]]) +
        '<p class="below-panel">Az elfogadásig Farkas Júlia marad az esemény adminja. Egyszerre egy felkérés lehet függőben.</p>' +
        actions(dialog('revoke-transfer', 'Visszavonod a felkérést?', '<p>Tóth Márk értesítést kap a visszavonásról.</p>',
          'Felkérés visszavonása', 'A visszavonás visszajelzésének mintája.', 'secondary text-danger')))}
      ${panel('Címzetti megerősítés mintája', note('Érvényesség', 'A felkérés legkésőbb az esemény meghirdetett vége után 30 nappal lejár.') +
        actions(dialog('accept-transfer', 'Elfogadod az adminszerepet?', '<p>Elfogadás után Tóth Márk lesz az admin, Farkas Júlia szerepe vezetőre változik.</p>',
          'Átadás elfogadása', 'Az elfogadás visszajelzésének mintája.')))}
    </div>`,
  },
  {
    group: 'team', id: 'szerepvaltas', title: 'Saját eseményszerep módosítása',
    description: 'Segítőből résztvevővé váltás és a szabad férőhely feltétele.',
    body: () => `<div class="reference-split">
      ${panel('Bíró Emese · segítő', list([['Résztvevővé válás', 'A határidő előtt, szabad résztvevői helyre', pill('Van szabad hely', 'green')]]) +
        actions(dialog('self-role', 'Résztvevővé váltasz?',
          '<p>A befejezetlen személyes feladataidról és a jövőbeli műszakjaidról lekerülsz, a munkacsoporttagságaid megszűnnek. A szemináriumi jelentkezéseid megmaradnak.</p>',
          'Váltás résztvevőre', 'A szerepváltás visszajelzésének mintája.')))}
      ${panel('Betelt esemény mintája', note('Jelenleg nincs szabad hely', 'Segítő maradsz. Ha a határidő előtt felszabadul egy hely, újra megpróbálhatod a váltást.', 'amber'))}
    </div>`,
  },
  {
    group: 'team', id: 'munkacsoportok', title: 'Munkacsoportok',
    description: 'Szervezői csapatok, tagság és a csoporthoz rendelt műveleti jogok.',
    body: () => `${panel('Kreatív Napok', table(['Csoport', 'Tagok', 'Csoportjogok', ''],
      [['Beléptető csapat', '3 fő', 'Beléptetés', routeLink('munkacsoport-adatlap', 'Megnyitás')],
        ['Teremfelelősök', '4 fő', 'Műszakok megtekintése', ''],
        ['Kommunikáció', '2 fő', 'Nincs műveleti részjog', '']]),
    routeLink('munkacsoport-letrehozasa', 'Új munkacsoport', 'primary'))}
    ${panel('Egyéni beállítások', '<p>A segítő részjogaihoz külön megadás vagy tiltás állítható be.</p>' +
      actions(routeLink('egyeni-jogok', 'Bíró Emese részjogai')))}`,
  },
  {
    group: 'team', id: 'munkacsoport-letrehozasa', title: 'Munkacsoport létrehozása',
    description: 'Új csoport és szervezői szerepű tagok.',
    body: () => `<div class="reference-narrow">${panel('Csoportadatok', form(
      field('Munkacsoport neve', '<input required>') +
      '<fieldset class="inline-fieldset"><legend>Tagok</legend><div class="toggle-list">' + organizers.map(name =>
        `<label><input type="checkbox"> ${name}</label>`).join('') + '</div></fieldset>',
      'Munkacsoport létrehozása', 'A munkacsoport létrehozásának mintája.'))}</div>`,
  },
  {
    group: 'team', id: 'munkacsoport-adatlap', title: 'Munkacsoport adatlapja',
    description: 'Tagság kezelése és a csoporthoz rendelt jogosultságok.',
    intro: 'Beléptető csapat · Kreatív Napok',
    body: () => `<div class="reference-split">
      ${panel('Tagok', list([
        ['Bíró Emese', 'Segítő', routeLink('egyeni-jogok', 'Egyéni jogok')],
        ['Tóth Márk', 'Vezető'],
        ['Farkas Júlia', 'Admin'],
      ]) + actions(dialog('add-to-team', 'Szervező felvétele',
        field('Tag', select(['Varga Márton · segítő', 'Kiss Nóra · segítő'])) +
        '<p>A csoporthoz műveleti részjog tartozik. A tagot admin vagy vezető veheti fel.</p>',
        'Tag felvétele', 'A csoportba felvétel visszajelzésének mintája.')))}
      ${panel('Műveleti jogok', list([['Eseménybeléptetés', 'A csoport jogot ad a tagoknak', pill('Megadva', 'green')]]) +
        actions(routeLink('csoportjogok', 'Csoportjogok szerkesztése')))}
    </div>`,
  },
  {
    group: 'team', id: 'csoportjogok', title: 'Munkacsoport jogai',
    description: 'Műveleti részjogok kiválasztása a szükséges megtekintési joggal.',
    body: () => `<div class="reference-narrow">${panel('Beléptető csapat', form(
      '<fieldset class="inline-fieldset"><legend>Adminisztráció</legend><div class="toggle-list">' +
      '<label><input type="checkbox" checked> Eseménybeléptetés</label>' +
      '<label><input type="checkbox"> Résztvevők és várólista megtekintése</label>' +
      '<label><input type="checkbox"> Szervezők megtekintése</label></div></fieldset>' +
      '<fieldset class="inline-fieldset"><legend>Műszakok</legend><div class="toggle-list">' +
      '<label><input type="checkbox" id="shift-view"> Műszakok megtekintése</label>' +
      '<label><input type="checkbox" class="requires-shift-view"> Műszakok kezelése</label>' +
      '<label><input type="checkbox" class="requires-shift-view"> Beosztás műszakra</label></div></fieldset>',
      'Csoportjogok mentése', 'A csoportjogok mentésének mintája.'))}
      <dialog id="remove-dependencies" class="reference-dialog" aria-labelledby="remove-dependencies-title">
        <form method="dialog"><h2 id="remove-dependencies-title">Kiveszed a megtekintési jogot?</h2>
        <p>A műszakkezelés és a beosztás a megtekintésre épül. A kiválasztott kezelési jogok is kikerülnek.</p>
        <div class="dialog-actions"><button class="secondary" value="cancel">Mégse</button>
        <button class="primary" value="confirm">Jogok kivétele</button></div></form>
      </dialog></div>`,
    bind: main => {
      const read = main.querySelector('#shift-view');
      const writes = [...main.querySelectorAll('.requires-shift-view')];
      const popup = main.querySelector('#remove-dependencies');
      for (const control of writes) control.addEventListener('change', () => { if (control.checked) read.checked = true; });
      read.addEventListener('change', () => {
        if (!read.checked && writes.some(control => control.checked)) {
          read.checked = true;
          popup.returnValue = 'cancel';
          popup.showModal();
        }
      });
      popup.addEventListener('close', () => {
        if (popup.returnValue === 'confirm') {
          read.checked = false;
          for (const control of writes) control.checked = false;
        }
      });
    },
  },
  {
    group: 'team', id: 'egyeni-jogok', title: 'Segítő egyéni jogosultságai',
    description: 'Csoport szerinti jog, külön megadás és külön tiltás.',
    intro: 'Bíró Emese · Beléptető csapat',
    body: () => `<div class="reference-narrow">${panel('Egyéni kivételek', form(
      field('Eseménybeléptetés', select(['Csoport szerint', 'Külön megadva', 'Külön letiltva'], 'id="entry-right"')) +
      '<p class="callout blue" id="entry-effective" role="status">A Beléptető csapat jelenleg megadja a beléptetési jogot.</p>' +
      field('Résztvevők és várólista megtekintése', select(['Csoport szerint', 'Külön megadva', 'Külön letiltva'])) +
      field('Szervezők megtekintése', select(['Csoport szerint', 'Külön megadva', 'Külön letiltva'])) +
      '<p class="quiet">A csoporttagság megmarad. A csoportos feladatok és közlemények hozzáférése a tagsághoz kötött.</p>',
      'Jogosultságok mentése', 'Az egyéni jogok mentésének mintája.'))}</div>`,
    bind: main => {
      const input = main.querySelector('#entry-right');
      input.addEventListener('change', () => {
        main.querySelector('#entry-effective').textContent = [
          'A Beléptető csapat jelenleg megadja a beléptetési jogot.',
          'A beléptetési jog egyénileg meg van adva.',
          'Az egyéni tiltás felülírja a csoport beléptetési jogát.',
        ][input.selectedIndex];
      });
    },
  },
  {
    group: 'team', id: 'muszakok', title: 'Műszakok',
    description: 'Műszakok időpont szerint, szervezői beosztással.',
    body: () => panel('Kreatív Napok · május 22.', table(['Műszak', 'Időszak', 'Beosztottak', 'Állapot'],
      [['Előkészítés', '08:00–09:00', 'Tóth Márk', pill('Tervezett')],
        ['Érkeztetés', '09:00–11:00', 'Bíró Emese, Farkas Júlia', pill('Tervezett')],
        ['Bontás', '16:30–17:30', 'Tóth Márk', pill('Tervezett')]]),
    actions(routeLink('muszak-szerkesztes', 'Műszak szerkesztése', 'primary'), routeLink('sajat-munka', 'Saját munka'))),
  },
  {
    group: 'team', id: 'muszak-szerkesztes', title: 'Műszak szerkesztése és beosztás',
    description: 'Műszak szerkesztése, időütközés és felülbírálható figyelmeztetés.',
    body: () => `<div class="reference-split">
      ${panel('Érkeztetés', form(field('Műszak neve', '<input value="Érkeztetés" required>') +
        `<div class="field-pair">${field('Kezdés', '<input type="datetime-local" value="2027-05-22T09:00" required>')}
          ${field('Befejezés', '<input type="datetime-local" value="2027-05-22T11:00" required>')}</div>` +
        field('Beosztott szervező', select(organizers)), 'Műszak mentése', 'A műszak mentésének mintája.'))}
      <div>${panel('Műszakütközés', note('A beosztás nem menthető', 'Tóth Márknak már van műszakja 09:30–10:30 között. Válassz másik személyt vagy időpontot.', 'red'))}
      ${panel('Szemináriumi ütközés', note('A műszak szemináriumi hellyel ütközik', 'Bíró Emesének ebben az időszakban biztos szemináriumi helye van.', 'amber') +
        actions(dialog('shift-overlap', 'Mented a műszakbeosztást ütközéssel?',
          '<p>A szemináriumi hely megmarad, az érintett figyelmeztetést kap.</p>', 'Mentés ütközéssel',
          'Az ütközéssel mentett beosztás mintája.', 'secondary')))}</div>
    </div>`,
  },
  {
    group: 'team', id: 'feladatok', title: 'Feladatok',
    description: 'Egyéni és munkacsoportos feladatok, határidő és állapot.',
    body: () => panel('Kreatív Napok', table(['Feladat', 'Felelős', 'Határidő', 'Állapot'],
      [[routeLink('feladat-adatlap', 'Regisztrációs pult előkészítése', 'text-link'), 'Beléptető csapat', 'május 22., 08:30', pill('Folyamatban')],
        ['Teremjelzések kihelyezése', 'Tóth Márk', 'május 22., 09:00', pill('Nincs elkezdve', 'amber')],
        ['Technikai próba', 'Farkas Júlia', 'május 21., 18:00', pill('Elvégezve', 'green')]]),
    routeLink('feladat-szerkesztese', 'Új feladat', 'primary')),
  },
  {
    group: 'team', id: 'feladat-szerkesztese', title: 'Feladat szerkesztése',
    description: 'Feladat kiosztása szervezőnek vagy munkacsoportnak.',
    body: () => `<div class="reference-narrow">${panel('Feladatadatok', form(
      field('Név', '<input required>') + field('Leírás (opcionális)', '<textarea rows="3"></textarea>') +
      field('Határidő (opcionális)', '<input type="datetime-local">') +
      field('Felelős', select(['Beléptető csapat · munkacsoport', ...organizers])),
      'Feladat mentése', 'A feladat mentésének mintája.'))}</div>`,
  },
  {
    group: 'team', id: 'feladat-adatlap', title: 'Feladat adatlapja',
    description: 'Feladatrészletek és a kijelölt szervezők által állítható állapot.',
    intro: 'Regisztrációs pult előkészítése · Beléptető csapat',
    body: () => `<div class="reference-split">
      ${panel('Feladat részletei', '<p>A bejárat melletti pult előkészítése az érkeztetéshez.</p>' +
        list([['Felelős', 'Beléptető csapat'], ['Határidő', '2027. május 22., 08:30']]))}
      ${panel('Feladatállapot', form(field('Állapot', select([taskStates[1], taskStates[0], taskStates[2]])),
        'Állapot mentése', 'A feladatállapot mentésének mintája.'))}
    </div>`,
  },
  {
    group: 'team', id: 'sajat-munka', title: 'Saját feladatok és műszakok',
    description: 'A szervezőhöz vagy munkacsoportjához tartozó saját munka.',
    intro: 'Bíró Emese · Kreatív Napok',
    body: () => `<div class="reference-split">
      ${panel('Saját feladatok', list([['Regisztrációs pult előkészítése', 'Beléptető csapat · május 22., 08:30', routeLink('feladat-adatlap', 'Megnyitás')]]))}
      ${panel('Saját műszakok', list([['Érkeztetés', 'Május 22., 09:00–11:00 · Főbejárat', pill('Beosztva')]]))}
    </div>`,
  },
  {
    group: 'team', id: 'kozlemenyek', title: 'Közlemények kezelése',
    description: 'Közzétett közlemények célcsoporttal és műveletekkel.',
    body: () => panel('Kreatív Napok', table(['Közlemény', 'Célcsoport', 'Közzétéve', ''],
      [['Érkezés a rendezvényre', 'Összes eseménytag', 'május 15., 10:00', routeLink('kozlemeny-adatlap', 'Megnyitás')],
        ['Pultátadás', 'Beléptető csapat', 'május 16., 14:00', '']]),
    routeLink('kozlemeny-szerkesztese', 'Új közlemény', 'primary')),
  },
  {
    group: 'team', id: 'kozlemeny-szerkesztese', title: 'Közlemény szerkesztése',
    description: 'Cím, szöveg és célcsoport választása az azonnali közzétételhez.',
    body: () => `<div class="reference-narrow">${panel('Új közlemény', form(
      field('Cím', '<input required>') + field('Szöveg', '<textarea rows="5" required></textarea>') +
      field('Célcsoport', select(['Összes eseménytag', 'Résztvevők', 'Szervezők', 'Munkacsoport', 'Szemináriumi jelentkezők és várólistások'], 'id="notice-target"')) +
      `<div id="notice-team" hidden>${field('Munkacsoport', select(['Beléptető csapat', 'Teremfelelősök', 'Kommunikáció']))}</div>` +
      `<div id="notice-seminar" hidden>${field('Szeminárium', select(['Digitális történetmesélés', 'Tipográfiai műhely']))}</div>` +
      '<p class="quiet">Közzétételkor a címzettek alkalmazásbeli értesítést kapnak.</p>',
      'Közlemény közzététele', 'A közzététel visszajelzésének mintája.'))}</div>`,
    bind: main => {
      const target = main.querySelector('#notice-target');
      target.addEventListener('change', () => {
        main.querySelector('#notice-team').hidden = target.selectedIndex !== 3;
        main.querySelector('#notice-seminar').hidden = target.selectedIndex !== 4;
      });
    },
  },
  {
    group: 'team', participant: true, id: 'kozlemeny-adatlap', title: 'Közlemény olvasása',
    description: 'Célcsoportnak elérhető bejegyzés és a törölt közlemény állapota.',
    body: () => `<div class="reference-narrow">
      ${panel('Érkezés a rendezvényre', '<p>A bejárat 8:30-kor nyílik. Készítsd elő a saját belépési QR-kódodat az érkeztetéshez.</p>',
      '<span class="quiet">május 15., 10:00</span>')}
      ${panel('Korábbi értesítés mintája', note('A közlemény már nem elérhető', 'Ezt a közleményt eltávolították.', 'amber'))}
    </div>`,
  },
];

import { actions, dialog, field, form, list, note, panel, pill, routeLink, searchTable, select } from './ui.js';

const confirmed = () => pill('Biztos hely', 'green');
const waiting = () => pill('Várólistán', 'amber');
const communityRows = [
  ['Kovács Anna', 'anna@example.com', 'Résztvevő', 'Rendezett'],
  ['Szabó Dávid', 'david@example.com', 'Résztvevő', 'Rendezetlen'],
  ['Nagy Lili', 'lili@example.com', 'Résztvevő', 'Nincs ellenőrizve'],
];

export const admissionViews = [
  {
    group: 'admission', id: 'jelentkezesi-idoszak', title: 'Jelentkezési időszak',
    description: 'Jelentkezés nyitása, határideje, lezárása és újranyitási visszajelzés.',
    body: () => `<div class="reference-split">
      ${panel('Időpontok', form(
        field('Nyitás', '<input type="datetime-local" value="2027-04-25T09:00" readonly>', 'A jelentkezés már megnyílt.') +
        field('Zárás', '<input type="datetime-local" value="2027-05-21T18:00" max="2027-05-22T09:00" required>', 'Legkésőbb az esemény kezdetéig.'),
        'Határidő mentése', 'A határidő mentésének mintája.'), pill('Nyitva', 'green'))}
      ${panel('Azonnali lezárás', '<p>A lezárással megszűnik az önálló jelentkezés és az automatikus helyadás a várólistáról.</p>' +
        actions(dialog('close-registration', 'Lezárod a jelentkezést?', '<p>A határidő a lezárás időpontjára változik.</p>',
          'Jelentkezés lezárása', 'A lezárási visszajelzés mintája.', 'secondary text-danger')) +
        '<div class="below-panel">' + note('Újranyitás', 'Az esemény kezdete előtt új határidő adható meg. A szabad helyeket ilyenkor először a jogosult várólistások kapják meg.') + '</div>')}
    </div>`,
  },
  {
    group: 'admission', id: 'resztvevok', title: 'Résztvevők', description: 'Kereshető jelentkezési, beléptetési és fizetési állapot.',
    body: () => panel('Kreatív Napok · résztvevők', searchTable(
      'Név vagy e-mail-cím', ['Név', 'E-mail', 'Jelentkezés', 'Beléptetés', 'Fizetési állapot'],
      communityRows.map(([name, email, , payment]) => [name, email, confirmed(), 'Még nem lépett be', payment])),
    actions(routeLink('varolista', 'Várólista'), routeLink('fizetesi-allapot', 'Fizetési állapot'),
      routeLink('jelentkeztetes', 'Résztvevő felvétele', 'primary'))),
  },
  {
    group: 'admission', id: 'varolista', title: 'Várólista', description: 'Várólistás jelentkezések, forrás és időpont szervezői nézetben.',
    intro: 'Design Workshop · betelt esemény',
    body: () => panel('Várólistás résztvevők', searchTable('Név vagy e-mail-cím',
      ['Név', 'E-mail', 'Állapot', 'Várakozás kezdete'],
      [['Nagy Lili', 'lili@example.com', waiting(), 'május 12., 14:21'],
        ['Veres Dániel', 'daniel@example.com', waiting(), 'május 13., 09:15']]) +
      '<div class="below-panel">' + note('Hely felszabadulása', 'A határidőig a rendszer osztja ki a szabad helyet. Határidő után szabad helyre a szervező választhat a várólistáról.') + '</div>',
    routeLink('ferohely', 'Férőhely módosítása')),
  },
  {
    group: 'admission', id: 'jelentkeztetes', title: 'Szervezői jelentkeztetés',
    description: 'Résztvevő keresése igazolt fiókkal és felvétele saját kérésére.',
    body: () => `<div class="reference-split">
      ${panel('Fiók keresése', searchTable('Név vagy e-mail-cím', ['Név', 'E-mail', 'Fiók', 'Jelentkezés'],
        [['Veres Dániel', 'daniel@example.com', pill('Igazolt', 'green'), 'Nincs jelentkezés'],
          ['Kiss Réka', 'reka@example.com', pill('Igazolásra vár', 'amber'), 'Nincs jelentkezés']]))}
      ${panel('Veres Dániel felvétele', note('Szabad hely elérhető', 'Az érintett kérésére helyet rögzíthetsz. A művelet naplózott, a résztvevő visszaigazolást kap.') +
        actions(dialog('add-participant', 'Jelentkezteted Veres Dánielt?',
          '<p>Az igazolt fiókhoz biztos helyet rögzítesz a Kreatív Napokra.</p>',
          'Résztvevő felvétele', 'A jelentkeztetési visszajelzés mintája.')))}
    </div>`,
  },
  {
    group: 'admission', id: 'ferohely', title: 'Férőhely módosítása',
    description: 'Korlát csökkentése, érintett jelentkezések és a várólistára kerülés.',
    body: () => `<div class="reference-split">
      ${panel('Létszámkorlát', list([
        ['Jelenlegi férőhely', '118 biztos hely', pill('120 fő')],
        ['Tervezett férőhely', '2 résztvevő helyét érinti', pill('116 fő', 'amber')],
      ]) + actions(dialog('capacity-impact', 'Megerősíted a létszámcsökkentést?',
        list([['Nagy Lili', 'Várólistára kerül · 1 szemináriumi hely megszűnik'],
          ['Veres Dániel', 'Várólistára kerül · 1 szemináriumi várólistás hely megszűnik']]) +
        '<p>Az érintettek alkalmazásbeli és e-mail értesítést kapnak.</p>',
        'Létszámkorlát módosítása', 'A létszámmódosítás visszajelzésének mintája.')))}
      ${panel('Férőhelyszabály', note('Már beléptetett résztvevő helye védett',
        'Ha a csökkentés beléptetett résztvevőt érintene, a módosítás nem menthető.', 'amber'))}
    </div>`,
  },
  {
    group: 'admission', id: 'fizetesi-allapot', title: 'Fizetési állapot kezelése',
    description: 'Személyenkénti állapot rögzítése fizetős eseménynél.',
    body: () => `<div class="reference-split">
      ${panel('Kreatív Napok · fizetős esemény', searchTable('Név vagy e-mail-cím',
        ['Név', 'E-mail', 'Eseményszerep', 'Fizetési állapot'], communityRows))}
      ${panel('Szabó Dávid', form(
        field('Fizetési állapot', select(['Rendezetlen', 'Rendezett', 'Nincs ellenőrizve', 'Fizetés alól mentesített'])) +
        '<p class="quiet">A fizetés az alkalmazáson kívül történik. A változás naplózott, és a résztvevő értesítést kap.</p>',
        'Állapot mentése', 'A fizetési állapot mentésének mintája.'))}
    </div>`,
  },
  {
    group: 'admission', id: 'beleptetes', title: 'Beléptetés',
    description: 'QR-beolvasás és kézi keresés ugyanahhoz a beléptetési ellenőrzéshez.',
    body: () => `<div class="reference-split">
      ${panel('Keresés név vagy e-mail-cím alapján', searchTable('Például Szabó Dávid',
        ['Név', 'E-mail', 'Állapot', ''],
        [['Szabó Dávid', 'david@example.com', confirmed(), routeLink('beleptetes-ellenorzese', 'Megnyitás')],
          ['Kovács Anna', 'anna@example.com', confirmed(), routeLink('beleptetes-rendezett', 'Megnyitás')]]))}
      ${panel('QR-beolvasás', '<div class="scan-box"><p>A helyszínen az esemény belépési QR-kódját olvasd be.</p></div>' +
        actions(routeLink('beleptetes-ellenorzese', 'Minta beolvasása', 'primary')))}
    </div>`,
  },
  {
    group: 'admission', id: 'beleptetes-ellenorzese', title: 'Beléptetés fizetési figyelmeztetéssel',
    description: 'Biztos hely ellenőrzése és külön jóváhagyás rendezetlen fizetésnél.',
    body: () => `<div class="reference-split">
      ${panel('Szabó Dávid', list([
        ['Eseményszerep', 'Kreatív Napok', pill('Résztvevő')],
        ['Jelentkezés', 'A hely biztosítva', confirmed()],
        ['Beléptetési állapot', 'Még nem lépett be', pill('Beléptethető')],
      ]))}
      ${panel('Fizetési állapot', note('Rendezetlen', 'A fizetős eseményre beléptetheted a résztvevőt. Ehhez külön megerősítés szükséges.', 'amber') +
        actions(dialog('unpaid-entry', 'Belépteted rendezetlen fizetéssel?',
          '<p>A beléptetés és a végrehajtó naplózásra kerül.</p>', 'Beléptetés megerősítése',
          'A beléptetési visszaigazolás mintája.'), routeLink('beleptetes-korrekcio', 'Korrekció mintája')))}
    </div>`,
  },
  {
    group: 'admission', id: 'beleptetes-rendezett', title: 'Beléptetés rendezett fizetéssel',
    description: 'A biztos hely ellenőrzése és a beléptetés eredménye.',
    body: () => `<div class="reference-narrow">${panel('Kovács Anna', list([
      ['Eseményszerep', 'Kreatív Napok', pill('Résztvevő')],
      ['Jelentkezés', 'A hely biztosítva', confirmed()],
      ['Fizetési állapot', 'Fizetős esemény', pill('Rendezett', 'green')],
    ]) + `<div class="below-panel">${form('', 'Beléptetés rögzítése', 'Sikeres beléptetés · Kovács Anna.')}</div>`)}</div>`,
    bind: main => {
      const formElement = main.querySelector('form');
      formElement.addEventListener('submit', () => {
        const button = formElement.querySelector('button');
        button.disabled = true;
        button.textContent = 'Beléptetve';
      });
    },
  },
  {
    group: 'admission', id: 'beleptetes-korrekcio', title: 'Beléptetés javítása',
    description: 'Korábbi beléptetés indoklással javítható.',
    body: () => `<div class="reference-narrow">${panel('Szabó Dávid · beléptetési előzmény', form(
      field('Helyes állapot', select(['Még nem lépett be', 'Beléptetve'])) +
      field('Indoklás', '<textarea rows="3" required></textarea>', 'Az indoklás a beléptetési naplóba kerül.'),
      'Korrekció rögzítése', 'A beléptetési korrekció visszajelzésének mintája.'))}</div>`,
  },
  {
    group: 'admission', id: 'resztvevo-eltavolitasa', title: 'Résztvevő eltávolítása',
    description: 'Eltávolítás vagy eltávolítás tiltással, indoklással és megerősítéssel.',
    body: () => `<div class="reference-narrow">${panel('Nagy Lili', note('A biztos hely felszabadul',
        'A kapcsolódó szemináriumi jelentkezések megszűnnek. A résztvevő értesítést kap.', 'amber') +
      actions(dialog('remove-person', 'Eltávolítod a résztvevőt?',
        field('Művelet', select(['Eltávolítás', 'Eltávolítás és tiltás'])) +
        field('Indoklás', '<textarea rows="3" required></textarea>'),
        'Eltávolítás megerősítése', 'Az eltávolítás visszajelzésének mintája.', 'primary danger')))}</div>`,
  },
];

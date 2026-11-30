import { actions, dialog, field, form, list, note, panel, pill, routeLink } from './ui.js';

function profileForm(name, email) {
  return `<div class="reference-narrow">${panel('Fiókadatok', form(
    `<div class="field-pair">${field('Név', `<input value="${name}" autocomplete="name" required>`)}
      ${field('E-mail-cím', `<input type="email" value="${email}" readonly>`, 'Igazolt e-mail-cím')}</div>`,
    'Név mentése', 'A névmódosítás mintája mentve.'))}</div>`;
}

function invite(expired) {
  return `<div class="invitation-layout">
    <section class="invitation-copy">
      <header><h1>${expired ? 'Lejárt meghívó' : 'Meghívás a Kreatív Napokra'}</h1></header>
      <p>${expired
        ? 'A Kreatív Napok jelentkezési határideje elmúlt. A programot és a helyszínt továbbra is megnézheted az esemény adatlapján.'
        : 'Kovács Anna, résztvevőként meghívtak a Kreatív Napokra. A helyedet a jelentkezés megerősítésekor kapod meg.'}</p>
      <dl class="invitation-meta">
        <div><dt>Jelentkezési határidő</dt><dd><time datetime="2027-05-21T18:00">2027. május 21., 18:00</time></dd></div>
        ${expired ? '' : '<div><dt>Igazolt fiók</dt><dd>anna@example.com</dd></div>'}
      </dl>
      <div class="reference-actions">
        <a class="primary" href="#esemeny/kreativ-napok">${expired ? 'Eseményadatlap megnyitása' : 'Tovább a jelentkezéshez'}</a>
        ${expired ? '<a class="text-link" href="#felfedezes">További események</a>' : routeLink('meghivo-ervenytelen', 'Lejárt meghívó mintája', 'text-link')}
      </div>
    </section>
    <aside class="invitation-event" aria-labelledby="invitation-event-title">
      <img src="kreativ-napok.jpg" width="380" height="232" alt="">
      <div>
        <h2 id="invitation-event-title">Kreatív Napok</h2>
        <dl>
          <div><dt>Időpont</dt><dd>2027. május 22. · 09:00–16:30</dd></div>
          <div><dt>Helyszín</dt><dd>Fővárosi Kulturális Központ, Budapest</dd></div>
        </dl>
      </div>
    </aside>
  </div>`;
}

export const publicViews = [
  {
    group: 'public', id: 'belepes', title: 'Bejelentkezés', description: 'Belépés e-mail-címmel és jelszóval.',
    body: () => `<div class="reference-narrow">${panel('Belépés a fiókodba', form(
      field('E-mail-cím', '<input type="email" autocomplete="email" required>') +
      field('Jelszó', '<input type="password" autocomplete="current-password" required>'),
      'Bejelentkezés', 'A belépési űrlap kitöltve. A demóban a mintafiók már elérhető.'))}
      <p class="below-panel">Még nincs fiókod? ${routeLink('fiok-letrehozasa', 'Fiók létrehozása', 'text-link')}</p></div>`,
  },
  {
    group: 'public', id: 'fiok-letrehozasa', title: 'Fiók létrehozása', description: 'Név, e-mail-cím és jelszó megadása.',
    body: () => `<div class="reference-narrow">${panel('Regisztráció', form(
      `<div class="field-pair">${field('Név', '<input autocomplete="name" required>')}
      ${field('E-mail-cím', '<input type="email" autocomplete="email" required>')}</div>` +
      field('Jelszó', '<input type="password" autocomplete="new-password" required>'),
      'Fiók létrehozása', 'A regisztrációs űrlap kitöltve. Nyisd meg az e-mail-cím igazolásának mintáját.'))}
      <p class="below-panel">${routeLink('email-igazolasa', 'E-mail-cím igazolásának megtekintése', 'text-link')}</p></div>`,
  },
  {
    group: 'public', id: 'email-igazolasa', title: 'E-mail-cím igazolása', description: 'Visszajelzés az eseményjelentkezés előtt.',
    body: () => `<div class="reference-narrow">${panel('Nézd meg a postaládádat',
      '<p>A fiók aktiválásához nyisd meg az e-mailben kapott igazoló linket.</p>' +
      '<div class="below-panel"><a class="secondary" href="#felfedezes">Események böngészése</a></div>')}</div>`,
  },
  {
    group: 'public', id: 'profil', title: 'Saját profil', description: 'Megjelenített név módosítása és a fiók e-mail-címe.',
    body: () => profileForm('Kovács Anna', 'anna@example.com'),
  },
  {
    group: 'public', mode: 'admin', id: 'admin-profil', title: 'Admin fiókprofilja',
    description: 'Az admin demófiók neve és igazolt e-mail-címe.',
    body: () => profileForm('Farkas Júlia', 'julia@example.com'),
  },
  {
    group: 'participation', id: 'varolista-sajat', title: 'Saját várólistás állapot', description: 'Betelt esemény és várólistás visszajelzés.',
    body: () => `<div class="reference-narrow">${panel('Design Workshop', 
      list([['Várólistán vagy', '2027. május 30. · Belvárosi Alkotóműhely', pill('Várólistán', 'amber')]]) +
      note('Még nincs biztos helyed', 'Várólistásként nem léptethetnek be, és szemináriumra sem jelentkezhetsz. Ha felszabadul számodra egy hely, értesítünk.', 'amber') +
      '<div class="below-panel"><a class="secondary" href="#esemenyeim">Vissza az eseményeimhez</a></div>')}</div>`,
  },
  {
    group: 'participation', id: 'sajat-jelentkezes', title: 'Saját jelentkezés', description: 'Biztos eseményhely, fizetési állapot és lemondás.',
    intro: 'Kreatív Napok · május 22. · Fővárosi Kulturális Központ',
    body: () => `<div class="reference-split">
      ${panel('Részvételed', list([
        ['Eseményjelentkezés', '2027. május 22., 09:00–16:30', pill('Biztos hely', 'green')],
        ['Beléptetés', 'A helyszínen mutasd be a belépési kódot.', pill('Még nem léptél be')],
        ['Fizetési állapot', 'Fizetős esemény', pill('Rendezett', 'green')],
      ]) + actions(routeLink('sajat-qr', 'Belépési QR-kód', 'primary'), routeLink('szeminarium-sajat', 'Szemináriumok')))}
      ${panel('Részvétel lemondása', '<p>Beléptetés előtt lemondhatod a részvételedet.</p>' +
        actions(dialog('cancel-own', 'Lemondod a részvételed?', '<p>A helyed felszabadul, és a szemináriumi jelentkezéseid és várólistás helyeid megszűnnek.</p>',
          'Részvétel lemondása', 'A lemondási visszajelzés mintája.', 'secondary text-danger')))}
    </div>`,
  },
  {
    group: 'participation', id: 'sajat-qr', title: 'Saját belépési QR-kód', description: 'Eseményhez kötött belépési kód és a beléptetés állapota.',
    intro: 'A helyszíni érkeztetésnél ezt a kódot mutasd be.',
    body: () => `<section class="panel qr-ticket">
      <div>
        <h2>Kreatív Napok</h2>
        <dl>
          <div><dt>Résztvevő</dt><dd>Kovács Anna</dd></div>
          <div><dt>Időpont</dt><dd>2027. május 22. · 09:00–16:30</dd></div>
          <div><dt>Helyszín</dt><dd>Fővárosi Kulturális Központ</dd></div>
          <div><dt>Jelentkezés</dt><dd>${pill('Biztos hely', 'green')}</dd></div>
        </dl>
        ${routeLink('sajat-jelentkezes', 'Saját jelentkezés')}
      </div>
      <figure><img class="qr-sample" src="demo-qr.png" width="232" height="232" alt="Kreatív Napok minta QR-kód">
        <figcaption>Minta QR-kód</figcaption></figure>
    </section>`,
  },
  {
    group: 'participation', id: 'esemenytortenet', title: 'Korábbi részvételek', description: 'Lezárult események, saját részvétel és program.',
    body: () => panel('Eseménytörténet', list([
      ['Tavaszi Alkotónap', '2027. április 17. · Közösségi Műhely', pill('Részt vettél', 'green')],
      ['Nyitott Stúdió', '2027. március 27. · Alkotóház', pill('Nem kapott helyet', 'amber')],
    ]) + actions(routeLink('korabbi-program', 'Tavaszi Alkotónap programja'))),
  },
  {
    group: 'participation', id: 'korabbi-program', title: 'Korábbi esemény programja', description: 'Visszanézhető program és részvételi állapot.',
    intro: 'Tavaszi Alkotónap · 2027. április 17.',
    body: () => panel('A nap programja', list([
      ['Megnyitó', '09:00–09:30 · Közösségi Műhely'],
      ['Közös alkotás', '10:00–12:00 · Alkotótér'],
    ]), pill('Részt vettél', 'green')),
  },
  {
    group: 'participation', id: 'meghivo', title: 'Eseménymeghívó elfogadása', description: 'Meghívó eseményre az igazolt címzetti fiókkal.',
    hasOwnHeading: true,
    body: () => invite(false),
  },
  {
    group: 'participation', id: 'meghivo-ervenytelen', title: 'Lejárt meghívó', description: 'Visszajelzés a jelentkezési határidő lejárta után.',
    hasOwnHeading: true,
    body: () => invite(true),
  },
  {
    group: 'public', id: 'lemondott-adatlap', title: 'Lemondott esemény adatlapja', description: 'Nyilvános lemondási állapot és lezárt jelentkezés.',
    body: () => `<div class="reference-split">
      <div class="detail-story"><img class="hero" src="varosi-forum.jpg" alt="">
        ${panel('Városi Fórum', '<p>2027. június 6., 16:00–18:00 · Városi Közösségi Ház, Szeged</p>', pill('Lemondva', 'red'))}
      </div>
      ${panel('Jelentkezés', note('Az eseményt lemondták', 'A meghirdetett esemény adatlapja még megtekinthető. Új jelentkezést már nem fogadunk.', 'red'))}
    </div>`,
  },
];

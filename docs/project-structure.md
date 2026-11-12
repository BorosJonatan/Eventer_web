# Mappaszerkezet

## Alapelv

A struktúra a 2026. október 8-i, 31 oldalas felület- és menüleírás webes részét követi.
A projekt a reszponzív React webappot tartalmazza; a Laravel backend és a C# kliens külön projekt.
A funkciók közösek asztali és telefonos weben. Az admin, vezető és segítő közös szervezői
funkciókat használ, eseményenként meghatározott műveleti jogokkal.
A résztvevői oldalak is ugyanazon üzleti modulokban kapnak helyet.

## Elkészített struktúra

```text
src/
  main.tsx
  app/
    App.tsx
    App.css
    layouts/
    navigation/
  features/
    auth/
    profile/
    events/
    dashboard/
    registrations/
    check-in/
    program/
    seminars/
    team/
    shifts/
    tasks/
    equipment/
    announcements/
    notifications/
    reports/
    my-work/
  components/
    ui/
    feedback/
  lib/
    api/
    permissions/
  styles/
    index.css
  assets/
  test/
    setup.ts
    examples/
      Counter.tsx
      Counter.test.tsx

mock-api/
  routes/
  middleware/
  data/
e2e/
  home.spec.ts
  example.spec.ts
  fixtures/
docs/
  project-structure.md
  development-plan.md
  reference/
    Mesterremek_feluletek_es_menuk.pdf
```

Minden funkciómodulban elő van készítve a `pages/` és `components/` mappa.
Az üres mappák `.gitkeep` fájljai törölhetők, amikor valódi fájl kerül beléjük.

## A funkciómodulok feladata

| Mappa           | Felelősség                                                                                                                                      |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth`          | Belépés, fiókregisztráció, kijelentkezés, aktuális session és a megkezdett folyamat folytatása azonosítás után.                                 |
| `profile`       | Globális fiókadatok, elérhetőség és jelszómódosítás.                                                                                            |
| `events`        | Keresés, nyilvános adatlap, saját események, létrehozás, eseményválasztás és eseménybeállítások.                                                |
| `dashboard`     | A kiválasztott esemény szervezői áttekintése.                                                                                                   |
| `registrations` | Eseményjelentkezés, saját jelentkezés, saját esemény-QR és részvételi állapot; szervezői résztvevőlista, adatjavítás és helyszíni regisztráció. |
| `check-in`      | Esemény- és szemináriumi beléptetés, kamerás QR-beolvasás, kézi keresés, ismételt beolvasás, napló és korrekció.                                |
| `program`       | Programpontok, termek, többnapos és párhuzamos időrend; olvasás és szervezői szerkesztés.                                                       |
| `seminars`      | Kapcsolható szemináriumok, kapacitás, időablak, jelentkezés, várólista és saját szemináriumi program.                                           |
| `team`          | Eseménytagság, szerepek, meghívók, vezetők, segítők, munkacsoportok és műveleti jogok kiosztása.                                                |
| `shifts`        | Műszakok, beosztások, helyszínek és műszakcserék.                                                                                               |
| `tasks`         | Feladatok, checklistek, felelősök, határidők és megjegyzések.                                                                                   |
| `equipment`     | Eszköznyilvántartás, állapot, felelős, kiadás, visszavétel és mozgásnapló.                                                                      |
| `announcements` | Eseményhez kötött, célzott közlemények olvasása és jogosultság szerinti kezelése.                                                               |
| `notifications` | Globális személyes értesítések, eseményre mutató hivatkozással.                                                                                 |
| `reports`       | Alapstatisztikák és fontos műveletek auditnaplójának megjelenítése.                                                                             |
| `my-work`       | Saját műszakok, feladatok és checklistek összefogása a kapcsolódó modulok adataiból.                                                            |

A saját QR adatának gazdája a `registrations`; a `my-work` és a `check-in` nem vezet belőle külön adatmodellt.
A saját feladat és műszak is a `tasks`, illetve `shifts` modulhoz tartozik.

## Egy modul későbbi fájljai

Az első funkció elkészítésekor a modul gyökerében kaphat helyet az `api.ts`, `queries.ts`
és `types.ts`. Ezek most nem jöttek létre üres TypeScript-fájlokként.

- `pages/`: útvonalról megnyitott képernyők, például `LoginPage.tsx`.
- `components/`: az adott funkció űrlapjai, listái, kártyái és részletei.
- `api.ts`: a funkció HTTP-kérései a közös API-kliensen keresztül.
- `queries.ts`: TanStack Query lekérdezések és módosítások. Eseményadatok cache-kulcsában szerepeljen az eseményazonosító.
- `types.ts`: API-adatok és helyi adatok típusai.

Külön `hooks`, `utils`, `schemas` vagy `store` mappa csak tényleges igény esetén kell.
A tesztek a tesztelt fájl mellett legyenek. A Counter jelenlegi fájljai fejlesztői tesztpéldaként
kerültek a `src/test/examples` mappába.

## Alkalmazás és közös kód

- `app/App.tsx`: jelenlegi alkalmazásgyökér. A router és providerek később szétválaszthatók; a meglévő providerek most a `main.tsx`-ben maradtak.
- `app/layouts/`: főmenüs keret, eseménymunkatér, résztvevői/szervezői elrendezés.
- `app/navigation/`: főmenü, eseménymenük, mobil gyorsmenük és meglévő eseményszerepet kiválasztó nézet.
- `components/ui/`: több modulban használt, üzleti logikától független elemek.
- `components/feedback/`: betöltés, üres lista, hiba, joghiány és kikapcsolt modul visszajelzései.
- `lib/api/`: közös HTTP-kliens, credential/CSRF-kezelés és API-hibák feldolgozása.
- `lib/permissions/`: a backend eseményszerepeinek és műveleti jogainak frontend értelmezése. A tényleges hozzáférést a backend ellenőrzi.
- `styles/`: globális Tailwind-belépés és későbbi stílusváltozók.
- `assets/`: importált képek; a meglévő mintaképek megmaradtak.
- `public/`: közvetlen URL-ről betöltött statikus fájlok.

A szerveradatokat és az aktuális felhasználót a TanStack Query kezelje.
Zustand valóban közös kliensoldali állapothoz kell; ne duplikáljuk benne a sessiont és a jogosultságokat.
A frontend ne importáljon a `mock-api` mappából; HTTP-n kommunikáljon vele.

## A PDF-ből következő szabályok

1. A főmenü globális, az eseménymunkatér eseményazonosítóhoz kötött.
2. A segítő menüje jog nélkül is látható, de védett adat nem kérhető le és nem jeleníthető meg.
3. Eseményt törölni és új vezetőt hozzáadni csak az esemény adminja jogosult; ezek nem delegálhatók.
4. A szemináriumkapcsoló és a műveleti jog külön ellenőrzés, külön visszajelzéssel.
5. Az eseményregisztráció és a check-in külön művelet és állapot.
6. A mobilweb teljes szervezői funkciókört adjon; a szerkesztés ne csak drag and droppal működjön.
7. A C# kliens USB-pultja nem ennek a webes repositorynak a feladata.

Nincs előkészítve szállás, étkeztetés, fizetés, számlázás, nyomtatás, külön előadói rendszer,
natív mobilalkalmazás, offline szinkronizáció vagy realtime infrastruktúra.

## Gyökérkönyvtár

A Vite, Vitest, TypeScript, ESLint és Playwright konfigurációja a gyökérben marad.
A CI és a Husky saját mappájában marad. A `dist`, `node_modules`, `playwright-report`
és `test-results` generált, Gitből kizárt könyvtárak. A PDF a `docs/reference` mappába került.

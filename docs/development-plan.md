# Fejlesztési előkészítés

## Rögzített döntések

- A felületleírás mind a 31 oldala áttekintve; a webes MVP-modulok mappái elkészültek.
- Reszponzív React webapp, azonos üzleti funkciókörrel telefonon és asztali böngészőben.
- Laravel backend; a felhasználó megerősítette a Laravel Sanctum cookie- és sessionalapú webes hitelesítést.
- A mock API helyi HTTP-szerver lesz, valódi cookie/session-viselkedéssel; most csak a helye van előkészítve.
- Nem készült üzleti funkció, API-kliens vagy futtatható mock szerver.
- Nem került új npm-csomag a projektbe. A csomagfájlok korábbi helyi módosításai megmaradtak.

## Eszközök

A React, TypeScript, Vite, React Router, TanStack Query, Zustand, Tailwind CSS,
ESLint, Prettier, Husky, lint-staged, Vitest, React Testing Library, jsdom és Playwright már telepítve van.
A mappák kialakításához további alkalmazásfüggőség nem szükséges.

| Mikor                             | Még szükséges vagy mérlegelendő                                                                  | Indok                                                                                                      |
| --------------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| Mock szerver készítésekor         | `express`, `express-session`, `@types/express`, `@types/express-session` fejlesztői függőségként | Helyi HTTP-végpontok, szerveroldali session és HttpOnly cookie. Memóriabeli tesztadatok elegendők.         |
| Mock szerver indításakor          | Opcionálisan `tsx`                                                                               | TypeScript futtatás figyelő módban; az indítást a tényleges Node 24 környezethez igazítjuk.                |
| QR-folyamat készítésekor          | QR-generálás és kamerás olvasás                                                                  | Lehetséges jelölt a `qr-scanner`, generáláshoz a `qrcode`; utóbbi nem kell, ha a backend kész QR-képet ad. |
| Összetett űrlapoknál, ha indokolt | Űrlapkezelő és sémaellenőrző                                                                     | Az első valódi űrlap tapasztalatai alapján döntsünk.                                                       |

Sanctumhoz nem kell külön React Sanctum-csomag. A natív `fetch` elegendő lehet,
ha a közös API-kliens helyesen kezeli a cookie-kat és a CSRF-fejlécet.
Axios, MSW, naptár-, diagram- vagy drag and drop könyvtár most nem előfeltétel.
A Codegen a telepített Playwright része; a VS Code-bővítmény külön szerkesztőeszköz.

Források:

- [Sanctum SPA-hitelesítés](https://laravel.com/docs/13.x/sanctum#spa-authentication)
- [Express session](https://expressjs.com/en/resources/middleware/session/)
- [tsx](https://github.com/privatenumber/tsx)
- [QR scanner](https://github.com/nimiq/qr-scanner)
- [QR generator](https://github.com/soldair/node-qrcode)

## Mock API és Sanctum

A `mock-api/routes/` az üzleti végpontokat, a `middleware/` a session-, CSRF- és
eseményszintű jogosultsági ellenőrzéseket, a `data/` a visszaállítható tesztadatokat fogadja majd.

A Sanctum SPA-folyamatát kell megcélozni: CSRF-cookie lekérése (`/sanctum/csrf-cookie`),
belépés, aktuális felhasználó lekérése, kijelentkezés, lejárt session és CSRF-hiba.
A session-cookie HttpOnly. Az `XSRF-TOKEN` cookie olvasható: a kliens az értékét
URL-dekódolva az `X-XSRF-TOKEN` fejlécbe teszi. A kérések küldjék a szükséges cookie-kat.
A login, logout és aktuálisfelhasználó-végpont pontos útvonala a backenddel egyeztetendő;
ezeket a Sanctum nem határozza meg önmagában.

Az Express mock a frontend protokollját és válaszait utánozza, nem a Laravel sessiontitkosítását
vagy teljes belső működését. Nem helyettesíti a valódi Laravel/Sanctum integráció ellenőrzését.
A Vite proxy és a végpontok útvonalai az egyeztetett backendhez igazodjanak.

Kell tesztadat mind a négy eseményszerephez, korlátozott segítőhöz, több eseményben eltérő szerephez,
bekapcsolt/kikapcsolt szemináriumhoz, várólistához és már beolvasott QR-hoz.
A memóriabeli adatok és sessionök újraindításkor elveszhetnek; reprodukálható alapállapot kell.

## Nyitott specifikációs pontok

Ezek a mappák létrehozását nem akadályozzák; az érintett funkció kódolása előtt kell dönteni róluk.

1. **API-szerződés:** végpontok, mezők, azonosítók, lapozás, szűrés, rendezés és egységes hiba-/validációs válaszok.
2. **Sanctum-integráció:** hostok, fejlesztői proxy, session lejárata, CSRF és visszairányítás belépés után. E-mail-megerősítés és jelszó-visszaállítás pontos köre.
3. **Jogosultságok:** engedélyek pontos neve és válaszformátuma, több eseményszerep kezelése, segítői delegálás API-válaszai.
4. **Életciklusok:** eseménypiszkozat, közzététel, lezárás és törlés; jelentkezési mezők, jóváhagyás, lemondás és meghívók lejárata.
5. **Idő és férőhely:** esemény-időzóna, dátumformátum, ütközések, várólista sorrendje és előreléptetése.
6. **QR és check-in:** QR-tartalom, visszavonás/újrakiadás, kézi azonosító, beléptetési pontok és korrekciók válaszai.
7. **Értesítések és nézetek:** olvasottság, frissítés módja, dashboard-mutatók és auditmezők. Realtime nem előfeltétel.
8. **Megjelenés:** arculat, mobil töréspontok és alapkomponensek; a PDF működési leírás, nem részletes látványterv.

## Következő fejlesztési sorrend

1. Auth-, esemény- és jogosultsági API-szerződés; minimális mock session/CSRF-folyamat.
2. Főmenü, eseménymunkatér, belépés, fiókregisztráció és aktuális felhasználó.
3. Eseménykeresés, létrehozás, saját események és eseményjelentkezés; négy szerep és két admin-kivétel.
4. Kapcsolható szemináriumlista, jelentkezés, várólista; saját QR, kézi check-in, majd kamera.
5. Program/termek, csapat, beosztás, feladatok, eszközök, közlemények és alap kimutatások, egyesével.

A fő folyamatokat néhány érdemi teszt fedje le. A CI bővítése és a Node-verzió rögzítése
külön kis lépés lehet; további karbantartási automatizálás most nem cél.

## Konfigurációjavítás az átrendezés mellett

A meglévő `vite.config.ts` a Vite által nem ismert `test` mező miatt elakasztotta a TypeScript-buildet.
A tesztbeállítások külön `vitest.config.ts` fájlba kerültek, a tesztgyűjtés pedig
`src/**/*.{test,spec}.{ts,tsx}` mintára szűkült, így a Vitest nem futtatja a Playwright-teszteket.
Az új konfiguráció bekerült a Node-oldali TypeScript-ellenőrzésbe.

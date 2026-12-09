# Eventer web

Rendezvényszervező és rendezvénylebonyolító platform reszponzív webes kliense.
React + TypeScript + Vite, React Router, TanStack Query és Tailwind CSS alapokon.
A jelenlegi alapverzió funkcióit és tervezett API-útvonalait az [alapfunkciók listája](alapfunkciok.md) rögzíti.

## Indítás és ellenőrzés

A helyben ellenőrzött környezet Node.js **24.15.0**, npm **11.12.1**.
A Node-verziót a `.nvmrc` rögzíti, a támogatott 24-es verzióágat a `package.json`
`engines` mezője jelzi. A CI is a `.nvmrc` alapján választ Node-verziót.

```powershell
npm ci
npm run dev
```

A kezdőlapon a Vite a `GET /events` és a `GET /events/:id` mock végpontokon
szolgálja ki a mintaeseményeket. A `POST /auth/signin` regisztrálja a fiókot,
a `POST /auth/login` bejelentkezteti a felhasználót. A helyi mock a Vite
újraindításáig memóriában tárolja a fiókokat. A regisztráció próbakérésének
mezői az `email`, a `password`, a `username` és a `birthDate`
(`YYYY-MM-DD` formátumban). A jelszót a szerver hasheli.

Ha a valódi API-t teszteled, állítsd be a `.env.local` fájlban az
`EVENTER_API_TARGET=http://localhost:8000`
változót a backend címére, majd indítsd újra a Vite-ot. Ekkor a Vite a backendnek
továbbítja az `/auth`, az `/events`, a `/sessions` és a `/users` útvonalakon
küldött kéréseket. A telepített kliens a saját originjén éri el ezeket az útvonalakat.

A helyi belépési folyamat az `X-Eventer-Session: cookie` fejléccel jelzi a
sütis munkamenetet. A mock a sikeres belépéskor `201` választ ad, és
`HttpOnly; Secure; SameSite=Strict; Path=/` munkamenetsütit állít be.
A mock bejelentkezéskor és kijelentkezéskor ellenőrzi a kérés eredetét.

Az oldal indulásakor a `GET /sessions/current` ellenőrzi a munkamenetet. A böngésző
automatikusan elküldi a sütit az azonos originű API-nak, így az oldal frissítése
után is megmarad a bejelentkezés. A `DELETE /auth/logout` a szerveren
érvényteleníti az aktuális munkamenetet és törli a sütit.
A mock egy óráig tárolja a munkameneteket. A mockot `localhost` címen próbáld ki.

```powershell
npm run lint
npm run build
npm run test:run
```

Az `npm test` figyelő módban futtatja a unit- és komponensteszteket.
A build TypeScript-ellenőrzést is végez. A Vitest csak a `src` alatti teszteket gyűjti.

A reprodukálható telepítéshez használd az `npm ci` parancsot: ez a verziókezelt
`package-lock.json` pontos verzióit telepíti.

### Biztonsági függőségjavítások (2026. november 12.)

- Vitest: `3.2.7` → `4.1.12`, a javított 4.1-es ágon maradva. Ez javítja a mocker
  sérülékenységeit, és eltávolítja a sérülékeny Tinypool-függőséget.
- A `minimatch@>=7.0.0 <11.0.1` függőségeket célzott npm `overrides` beállítás
  cseréli `11.0.1`-re. Erre az ESLint és a TypeScript-ESLint függőségei miatt van
  szükség; eltávolítható, ha ezek már maguktól is javított minimatch-verziót kérnek.
- A többi közvetlen függőség verziótartománya változatlan.

A javítások háttere: [Vitest mocker](https://github.com/advisories/GHSA-qxg6-89mg-rqv8),
[Tinypool](https://github.com/tinylibs/tinypool/security/advisories/GHSA-85c8-ppgw-ccpr),
[minimatch](https://github.com/isaacs/minimatch/security/advisories/GHSA-g3hv-75wg-m249).
A jelenlegi biztonsági állapot az `npm audit` paranccsal ellenőrizhető.

A fejlesztői szerver futása mellett, a Vite által kiírt címmel:

```powershell
npx playwright codegen http://localhost:5173
npx playwright test e2e/home.spec.ts --project=chromium
```

A Playwright jelenleg nem indít automatikusan fejlesztői szervert.
Az `e2e/example.spec.ts` megőrzött mintateszt, külső weboldalt használ.

## Projektfelépítés

- `src/app/`: alkalmazásgyökér, későbbi layoutek és navigáció.
- `src/features/`: üzleti funkciók, saját oldalakkal és komponensekkel.
- `src/components/`: közös UI-elemek és visszajelző komponensek.
- `src/lib/`: közös API-kezelés és frontend jogosultsági segédek helye.
- `src/styles/`: globális stílusok.
- `src/assets/`: importált erőforrások; `public/`: közvetlen URL-en elért fájlok.
- `src/test/`: tesztbeállítások és a megőrzött Counter tesztpélda.
- `mock-api/`: helyi HTTP-mock és mintaesemények.
- `e2e/`: Playwright-tesztek és későbbi közös fixture-ök.

## Jelenlegi állapot

A kezdőlapon vendégként lehet nyilvános eseményekre keresni, és megnyitható az
eseményadatlap. A regisztráció a `/regisztracio`, a bejelentkezés és az aktuális
fiók nézete a `/bejelentkezes` útvonalon érhető el. Az arculati előnézet az
`/arculat` útvonalon érhető el.

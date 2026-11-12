# Eventer web

Rendezvényszervező és rendezvénylebonyolító platform reszponzív webes kliense.
React + TypeScript + Vite, React Router, TanStack Query és Tailwind CSS alapokon.
A tervezett backend Laravel, a webes hitelesítés Laravel Sanctum cookie- és sessionalapú megoldásával történik.

## Indítás és ellenőrzés

A helyben ellenőrzött környezet Node.js **24.15.0**, npm **11.12.1**.
A Node-verziót a `.nvmrc` rögzíti, a támogatott 24-es verzióágat a `package.json`
`engines` mezője jelzi. A CI is a `.nvmrc` alapján választ Node-verziót.

```powershell
npm ci
npm run dev
```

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
- `mock-api/`: helyi mock HTTP-szerver előkészített helye; még nem futtatható.
- `e2e/`: Playwright-tesztek és későbbi közös fixture-ök.
- `docs/`: struktúraleírás, fejlesztési előkészítés és a forrásdokumentum.

Részletek: [Mappaszerkezet](docs/project-structure.md).

Következő lépések, szükséges eszközök és nyitott kérdések: [Fejlesztési előkészítés](docs/development-plan.md).

Forrás: [Mesterremek felületek és menük](docs/reference/Mesterremek_feluletek_es_menuk.pdf).

## Jelenlegi állapot

A mappaszerkezet a PDF webes MVP-moduljait követi. Az üres mappákat `.gitkeep` őrzi meg Gitben.
Új oldalak, üzleti funkciók és mock API-végpontok még nem készültek.
A meglévő alkalmazás viselkedése megmaradt; az App és a globális stíluslap rendezett helyre került.

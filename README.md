# Eventer web

Rendezvényszervező és rendezvénylebonyolító platform reszponzív webes kliense.
React + TypeScript + Vite, React Router, TanStack Query és Tailwind CSS alapokon.
A tervezett backend Laravel, a webes hitelesítés Laravel Sanctum cookie- és sessionalapú megoldásával történik.

## Indítás és ellenőrzés

A CI Node 24-et használ. A helyi Node-verzió még nincs projektfájlban rögzítve.

```powershell
npm ci
npm run dev
```

```powershell
npm run lint
npm run build
npx vitest run
```

Az `npm test` figyelő módban futtatja a unit- és komponensteszteket.
A build TypeScript-ellenőrzést is végez. A Vitest csak a `src` alatti teszteket gyűjti.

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

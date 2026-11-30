# Eventer webes kliens

## Együttműködés a fejlesztésben

A fejlesztést a felhasználó vezeti. Válaszolj a kérdéseire, és kérésére végezz el körülhatárolt részfeladatokat. Nagyobb fejlesztési feladat teljes megvalósításába ne kezdj önállóan. Segíts a feladat felbontásában, és haladj vele lépésenként.

## Közös projektkontextus

A webes kliens, az asztali kliens és a backend közös specifikációi a [megosztott Google Drive-mappában](https://drive.google.com/drive/folders/1rkRpjE5J8ML7oy12loedxxfahbyi5w0u) találhatók. A releváns dokumentumokat a Google Drive pluginnal olvasd be az érdemi munka előtt.

- API-integrációhoz és API-val kapcsolatos kérdésekhez az [`openapi.yaml`](https://drive.google.com/file/d/1nYhMHV8zCdeI9fAf4qSrTwCct4Fin_71/view) az irányadó API-szerződés. A HTML-es API-dokumentáció a fejlesztők böngészős segédlete.
- Az alkalmazás üzleti viselkedéséhez olvasd el az [MVP üzleti logika](https://docs.google.com/document/d/193x-fXwzYeR2oNvPiT97vMxdBReoaWIv/edit) érintett részeit.
- Szerepkörök és hozzáférések esetén olvasd el az [MVP jogosultsági mátrixot](https://docs.google.com/document/d/1motHk-MsHbz229Lo0fgKMHxVGIVlTS3J/edit) és a kapcsolódó üzleti feltételeket.

Új feladatnál, akár ugyanabban a chatben, kérd le az érintett dokumentumok aktuális változatát. Azonos feladat követő üzeneteinél használd a már beolvasott anyagot, és kérd le újra, ha a felhasználó változást jelez vagy frissítést kér. Ha egy szükséges forrás nem érhető el, eltér a kódtól, vagy nyitott döntést jelöl, jelezd a konkrét problémát.
A drive olvasásra van. Csak az én kérésemre szabad megváltoztatni tartalmát!

## Helyi másolatok

Ha a felhasználó helyi másolatot vagy frissítést kér, töltsd le a kért fájlok aktuális Drive-verzióját eredeti fájlnévvel a `context.local/` mappába, és add meg a helyi elérési útjukat. A mappát a Git figyelmen kívül hagyja. A másolat az utolsó letöltés állapotát tükrözi. Ha a letöltés sikertelen, jelezd, melyik fájl nem frissült.

# Eseménymeghívók segítőknek és vezetőknek

## Javasolt első verzió

Az esemény adminja és vezetője meglévő Eventer-fiókot hívhat meg segítőnek vagy vezetőnek. Megadja a címzettet és kiválasztja a szerepet. A meghívó a címzett fiókjában jelenik meg. A címzett elfogadhatja vagy elutasíthatja, a szerep és a hozzá tartozó hozzáférés pedig csak elfogadáskor lép életbe. Résztvevőként mindenki a saját fiókjából jelentkezhet az eseményre.

A küldő a címzettet az Eventer-fiókhoz tartozó pontos e-mail-cím alapján választja ki. A meghívó az Eventeren belül érkezik meg.

## A címzett kiválasztása

| Megoldás                                                   | Előny                                                                                                                                          | Hátrány és ráfordítás                                                                                                                                                                             |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Részszavas keresés az összes fiókban                       | Akkor is használható, ha az admin csak a nevet ismeri.                                                                                         | Az adminok a keresővel idegen fiókokat is felkutathatnak, és könnyebb kéretlen meghívókat küldeni. Keresési szabályok, találati felület és az azonos nevű fiókok megkülönböztetése is kell hozzá. |
| Pontos e-mail-cím megadása, meghívó az Eventeren belül     | Az admin megadhatja a már ismert címet. Elég egy pontos egyezés, az alkalmazáson belüli meghívókat pedig később is ugyanott találja a címzett. | Csak meglévő fiókkal működik, és az adminnak ismernie kell a regisztrációhoz használt címet. Ha a felület jelzi, hogy létezik-e a címhez fiók, ez a válasz fiókok felderítésére is használható.   |
| Pontos felhasználónév megadása, meghívó az Eventeren belül | A címzett megoszthatja a felhasználónevét, az e-mail-címe privát maradhat.                                                                     | Egyértelmű kiválasztáshoz egyedi felhasználónév vagy külön, megosztható azonosító kell. A jelenlegi mock csak az e-mail-cím egyediségét ellenőrzi.                                                |
| E-mailben küldött meghívó                                  | A címzett akkor is értesülhet róla, ha ritkán nézi az Eventert. Regisztrációra is elvezetheti a még fiók nélküli címzettet.                    | E-mail-küldés és küldési hibák kezelése kell hozzá. Új fiókok meghívásánál a meghívólink kezelését és a meghívó fiókhoz kötését is meg kell tervezni.                                             |

Ha már van pontos fiókkeresés, az alkalmazáson belüli változat várhatóan a legkevesebb backendmunkával jár. Mindegyik megoldásnál kell tárolni a meghívót és ellenőrizni az elfogadást. A részszavas fiókkeresés akkor adna érdemi pluszt, ha az adminok rendszeresen olyan embereket keresnek, akiknek nem ismerik az elérhetőségét. A pontos cím is csak szűkíti a megkereshető kört. A ráerőltetett tagságot az elfogadás akadályozza meg, az ismétlődő kéretlen meghívókhoz pedig külön korlátozás kell.

A pontos e-mail-cím használatánál az adminnak adott visszajelzés külön döntés. Az azonnali találat segít észrevenni az elgépelést, de elárulja, hogy a címhez tartozik-e fiók. Ha ezt az információt el akarjuk rejteni, a felület az azonnali válasszal és a későbbi állapotjelzéssel együtt sem árulhatja el, hogy volt-e találat. A próbálkozások számának korlátozása mindkét esetben fékezheti a tömeges keresést és meghívást.

## Eseménycsapat

Az **Eseménycsapat** az esemény saját főmenüpontja. Az admin és a vezető a **Csapattagok** almenüben láthatja a vezetők és a segítők listáját. A **Meghívók** almenüben láthatja a függő meghívások e-mail-címét és szerepét, visszavonhatja őket, illetve az **Új ember meghívása** gombbal megnyithatja az űrlapot. Elutasítás vagy visszavonás után ugyanaz az ember újra meghívható.

## Fiókmenü és beérkezett meghívók

A fejlécben a felhasználónévhez igazított kis menüben található a **Meghívóid** és a **Kijelentkezés**. A **Meghívóid** ablaka ugyanazon az oldalon nyílik meg. A meghívón az esemény neve, dátuma és szerepe közös hivatkozásként nyitja meg az adatlapot. Az **Elfogadom** és **Elutasítom** külön művelet. Hosszabb listánál az ablak tartalma görgethető, a fejléc és a bezárógomb látható marad.

- **Gombhoz igazított menü és felugró ablak.** Ez a javasolt párosítás. A rövid menüben könnyű megtalálni a fiókműveleteket. A **Meghívóid** kiválasztásakor az ugyanazon az oldalon megnyíló ablakban van hely az esemény nevének, időpontjának, a felajánlott szerepnek és az **Elfogadom** és **Elutasítom** gomboknak. Keskeny kijelzőn az ablak kitöltheti a rendelkezésre álló helyet.
- **Jobbról nyíló panel.** Hosszabb listához és részletes eseményadatokhoz jó. Mobilon szinte képernyőnyi helyet foglal, néhány fiókművelethez pedig feleslegesen nagy lenne. A gombhoz igazított menüből a meghívók listája később ilyen panelben is megnyitható.
- **Külön meghívóikon a fejlécben.** Gyorsabban észrevehető, de egyetlen értesítéstípus miatt külön helyet foglal a fejlécben. Induláskor a fiókgomb melletti számláló is jelezheti a függő meghívókat.

## API és állapotok

A [végpontlistában](../alapfunkciok.md) az eseményhez tartozó művelet a `POST /events/:id/user/:userId`. A tervezett kiegészítés szerint a body-ban szerepelhet a kívánt szerep. Például `{"role":"helper"}` vagy `{"role":"leader"}` megadásával az admin függő meghívót küldene a megadott `userId`-nak. A mezőnév, az értékek és a válasz formátuma egyeztetendő. A body-beli szerep különböztetné meg a meghívást a sima jelentkezéstől. A jelenlegi kliens a sima jelentkezéshez a `POST /events/:id/registrations` útvonalat használja, ezért a két folyamat végleges API-szerződését a backenddel kell egyeztetni.

Az első verzióhoz a backendnek a meghívó létrehozásán kívül a címzett és az esemény adminja számára elérhető listázást, az elfogadást, az elutasítást és a függő meghívó visszavonását kell támogatnia. Az e-mailes fiókkeresés történhet a meghívás részeként vagy külön pontos kereséssel. A `:userId`-t tartalmazó útvonal közvetlen használatához előbb meg kell kapni a címzett azonosítóját. A listában szerepel a `GET /users`, a pontos keresés lehetősége és a visszaadott mezők egyeztetendők.

A mockban az eseménycsapat és a függő meghívók a `GET /events/:id/team`, illetve a `GET /events/:id/invitations` útvonalon érhetők el. A `GET /events/:id/invitee?email=…` adja vissza a címzett azonosítóját a meghívás előtt. A címzett a `GET /users/me/invitations` útvonalon kéri le a meghívóit, és a `PUT /users/me/invitations/:invitationId` útvonalon válaszol. A visszavonás a `DELETE /events/:id/invitations/:invitationId` útvonalon történik.

A kezdő állapot **Függőben**, ezt **Elfogadva**, **Elutasítva** vagy **Visszavonva** követheti. A mock szerver ellenőrzi, hogy a küldő és a visszavonó az adott esemény adminja vagy vezetője, a válaszadó pedig a meghívó címzettje. Az elfogadás egy műveletben rögzíti a választ és a szerepváltást. Eseményenként és címzettenként egy függő meghívó lehet. Egy megismételt válasz ugyanazt az állapotot adja vissza. Ha közben más művelet zárta le a meghívót, a szerver ütközést jelez. Az esemény törlésével a meghívói is megszűnnek.

## Résztvevői férőhely

Az esemény férőhelykorlátja a résztvevők maximális létszámát adja meg. Ha egy már jelentkezett résztvevő elfogadja a segítői vagy vezetői meghívást, a szerepváltással együtt kikerül a résztvevők közül, és felszabadul egy résztvevői férőhely. A függő vagy elutasított meghívó mellett a résztvevő megtartja a helyét.

## Nyitott kérdések

- A valódi backenddel a meghívások végleges API-szerződését és a fiókkeresés visszajelzéseit kell egyeztetni.
- Később külön döntés lehet, adható-e az Eseménycsapat kezeléséhez jog a meglévő szerepkörökön túl.

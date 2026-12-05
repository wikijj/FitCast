# FitCast

Návrh projektu. Podrobné požiadavky sú v [`SPEC.md`](SPEC.md), technické riešenie v [`DESIGN.md`](DESIGN.md).

## Aký problém riešim?

FitCast rieši každodenné rozhodovanie, čo si obliecť. Používateľovi navrhne vhodný outfit z jeho vlastného šatníka podľa toho, ako sa bude počasie meniť počas zvyšku dňa. Keď je ráno zima a popoludní teplo, odporučí vrstvy, ktoré si môže počas dňa odložiť a znova obliecť.

## Kto sú moji používatelia?

Ľudia, ktorí chcú mať prehľad o svojom oblečení a rýchlejšie si vybrať outfit vhodný na celý deň, nielen na aktuálnu chvíľu.

## Ako chcem problém vyriešiť – MVP

Minimálna verzia aplikácie bude obsahovať:

- digitálny šatník uložený v telefóne,
- pridanie oblečenia s fotografiou z galérie,
- kategorizáciu oblečenia: vrchný diel, spodný diel, vrchná vrstva (sveter, bunda, kabát) a obuv,
- pri každom kúsku vhodný teplotný rozsah a označenie, či je vhodný do dažďa,
- určenie polohy cez GPS alebo ručné vyhľadanie mesta,
- hodinovú predpoveď teploty a zrážok na zvyšok dnešného dňa,
- jednoduchý algoritmus bez AI, ktorý vyberie základný outfit na teplejšiu časť dňa, doplní odnímateľné vrstvy na chladnejšie hodiny a napíše, kedy ktorú vrstvu obliecť alebo odložiť,
- možnosť vygenerovať ďalší vhodný outfit,
- jasné upozornenia, keď v šatníku niečo chýba alebo počasie nie je dostupné.

Príklad: ráno je 7 °C, popoludní 21 °C a večer 10 °C. Aplikácia navrhne tričko, rifle a tenisky a k tomu bundu s pokynmi „Ráno si obleč aj: Bunda.“, „Popoludní môžeš odložiť: Bunda.“, „Večer si znovu obleč: Bunda.“ Ak hrozí dážď, uprednostní nepremokavú vrstvu a obuv.

## Čo v MVP nebude (non-goals) a prečo?

- **AI rozpoznávanie oblečenia z fotografie.** Kategóriu si používateľ vyberie sám, implementácia je jednoduchšia.
- **Fotografovanie priamo v aplikácii.** Výber z galérie stačí na overenie hlavnej funkcie.
- **Hodnotenie farebných kombinácií a štýlu.** Nie je potrebné na overenie výberu podľa počasia.
- **Sociálna sieť a zdieľanie outfitov.** Nesúvisí priamo s hlavným problémom.
- **Nakupovanie a odporúčanie nového oblečenia.** Cieľom je využívať oblečenie, ktoré používateľ už má.
- **Registrácia, účty a cloudová synchronizácia.** Všetko ostáva lokálne v telefóne.
- **Plánovanie outfitov na ďalšie dni.** Môže prísť v ďalšej verzii.

## Aké technológie potrebujem?

- **React Native + Expo (SDK 58) + TypeScript:** jedna aplikácia pre Android aj iPhone, vývoj na Windows.
- **Android Studio s emulátorom a Expo Go:** testovanie bez Macu; na reálnom telefóne cez Expo Go.
- **Galéria telefónu** (`expo-image-picker`): výber fotografií oblečenia.
- **GPS** (`expo-location`): poloha používateľa; ako alternatíva ručné zadanie mesta.
- **Open-Meteo Forecast a Geocoding API:** hodinová predpoveď a vyhľadanie mesta, bez API kľúča.
- **SQLite** (`expo-sqlite`) a súbory aplikácie (`expo-file-system`): lokálne uloženie šatníka a fotografií.
- **Vitest:** automatické testy algoritmu, úložiska a služieb.
- **Git, GitHub a Claude Code:** verzovanie a vývoj po krokoch cez pipeline `/implement` (implementer → verifier).

# FitCast – Technický návrh (DESIGN.md)

> **Účel dokumentu:** implementačná špecifikácia pre vývojára aj AI agenta. Uzatvára všetky technické rozhodnutia, ktoré `SPEC.md` nechal otvorené, definuje dátový model, rozhrania modulov, pravidlá a obrazovky a každé akceptačné kritérium mapuje na overiteľný test. **MUSÍ** = požiadavka; **MALO BY** = odchýliť sa len so zdôvodnením. Kritériá sa uvádzajú číslami zo `SPEC.md` (napr. A8.1). Pri konflikte má prednosť `SPEC.md`; odchýlku treba zapísať do reportu.

**Stav:** schválené. Všetky hodnoty v §2 a §7 sú záväzné.

## 0. Zhrnutie

FitCast je offline-first mobilná aplikácia (React Native, Expo SDK 58, TypeScript) s lokálnym digitálnym šatníkom. Používateľ vyberie z galérie fotografie kúskov oblečenia, zaradí ich do kategórie a zadá teplotný interval a vhodnosť do dažďa. Aplikácia načíta hodinovú predpoveď z Open-Meteo pre GPS polohu alebo vyhľadané mesto a pravidlovým algoritmom (`OutfitEngine`) navrhne outfit: základ vhodný na najteplejšiu časť zvyšku dňa a odnímateľné vrstvy na chladnejšie hodiny, s pokynmi, kedy ktorú vrstvu obliecť alebo odložiť.

## 1. Cieľ a rozsah

- **Cieľ:** implementovať všetky funkcie F1–F11 a kritériá A1.1–A11.3, G.1 a G.2 zo `SPEC.md` §5.
- **V rozsahu:** Expo aplikácia v koreni repozitára, lokálna SQLite databáza, kópie fotografií v priečinku aplikácie, volania Open-Meteo, unit a service testy.
- **Mimo rozsahu:** všetko zo `SPEC.md` §7. Žiadny vlastný backend, žiadna analytika.

## 2. Rozhodnutia

| # | Otázka | Rozhodnutie |
|---|---|---|
| D1 | Štruktúra | Jedna Expo aplikácia v koreni repozitára, Expo Router, obrazovky v `src/app/` (štruktúra šablóny SDK 58). TypeScript `strict`. |
| D2 | Verzia SDK | Expo **SDK 58** – verzia, ktorú podporuje aktuálne Expo Go. Každý `expo-*` a `react-native-*` balík sa pridáva iba cez `npx expo install <balík>`. Čisto JS vývojové nástroje (vitest, sql.js, eslint) cez `npm install -D`. |
| D3 | Platforma | Vývoj na Windows, testovanie v **Android emulátore** (Android Studio, AVD) cez Expo Go. Ten istý kód beží v Expo Go na reálnom Android telefóne aj iPhone. Žiadny natívny kód, `expo prebuild` ani development build. |
| D4 | Hranica testovateľnosti | Kód v `src/domain`, `src/db` (okrem `expoDb.ts`), `src/repos` a `src/services` **NESMIE** importovať `react-native`, `expo-*` ani React. Platformové API dostáva iba cez rozhrania z §5.2 (`Db`, `ImageStore`, `HttpGet`, `Clock`, `IdGen`). |
| D5 | Testy | **Vitest** v Node. Repozitáre sa testujú proti **sql.js** (SQLite vo WebAssembly, funguje na Windows) cez testový adaptér `Db`. Bez testov UI komponentov; UI kritériá overuje človek podľa §12.3. |
| D6 | Teploty | Oblečenie: celé °C v rozsahu **−30 až 45**. Predpoveď: desatinné čísla z API, zobrazujú sa zaokrúhlené (`Math.round`). |
| D7 | Čas | Open-Meteo sa volá s `timezone=auto`; hodiny prichádzajú ako lokálny čas lokality bez posunu (`"2026-12-03T08:00"`) spolu s `utc_offset_seconds`. Aktuálny lokálny čas lokality = `now + utc_offset_seconds`, porovnáva sa ako text `YYYY-MM-DDTHH`. Časové pásmo telefónu sa nepoužíva. Funkcie dostávajú `nowMs` parametrom, nikdy nevolajú `Date.now()` samé. |
| D8 | Hodnotené okno dňa | Od aktuálnej celej hodiny (najskôr **06:00**) do **23:00** dnešného dňa lokality, vrátane (SPEC A7.1, pojem „hodnotené hodiny“ v SPEC §4). Spustenie o 02:30 → 06:00–23:00; o 14:40 → 14:00–23:00; o 23:10 → iba 23:00. |
| D9 | Časti dňa | **Ráno** 06:00–11:59, **popoludnie** 12:00–17:59, **večer** 18:00–23:59. |
| D10 | Fotografie | Vybraná fotografia sa skopíruje do `Paths.document/wardrobe/<id>.jpg`. V DB je uložený iba **názov súboru** (`image_file`), nie absolútna URI – cesta k priečinku aplikácie sa môže zmeniť po aktualizácii. URI sa skladá pri čítaní. |
| D11 | Identifikátory | `id` = textový reťazec z `IdGen`: `Date.now().toString(36)`, pomlčka a 8 náhodných znakov base36 (napr. `mic3x1k2-4f9a0b2c`). Pre jedného lokálneho používateľa postačuje; bez ďalšej závislosti. |
| D12 | Lokalita | Ukladá sa ako JSON v tabuľke `settings` pod kľúčom `location`. GPS lokalita má `displayName = "Moja poloha"`. |
| D13 | Počasie sa necachuje | Predpoveď sa drží iba v pamäti. Pri chybe sa vymaže, takže staré dáta sa nikdy neukážu ako aktuálne (A7.3). Načíta sa pri štarte, po zmene lokality, cez **Skúsiť znova** / potiahnutie nadol a pri návrate aplikácie do popredia (`AppState` → `active`), ak od posledného načítania uplynulo viac ako `FORECAST_MAX_AGE_MS` = 30 min. Pred zobrazením hodín na Domove aj pred výpočtom outfitu sa okno dňa znova oreže podľa aktuálneho času (P7). |
| D14 | Timeouty | Sieť 10 s cez `AbortController` (`NETWORK_TIMEOUT_MS`). GPS 15 s (`GPS_TIMEOUT_MS`), potom posledná známa poloha. |
| D15 | Stav aplikácie | Bez knižnice na stav. React kontext `AppContext` drží `Db`, lokalitu a stav predpovede; obrazovka šatníka načítava dáta v `useFocusEffect`. |
| D16 | Texty | Všetky texty UI po slovensky v `src/strings.ts`. Identifikátory v kóde po anglicky. |
| D17 | Ikony | `@expo/vector-icons` (Ionicons), súčasť Expo Go. |

## 3. Architektúra

```text
Obrazovky (src/app, Expo Router)
   │   používajú AppContext (src/ui) a služby
   ▼
Služby (src/services)            ← testované vo Vitest s fakes
   ├─ wardrobeService ──► wardrobeRepo ──► Db ──► expoDb (telefón) | sqljsDb (testy)
   │                  └──► ImageStore ───► expoImageStore (expo-file-system)
   ├─ weatherService ──► HttpGet ──► fetch (Open-Meteo)
   └─ locationService ─► settingsRepo + geocoding (HttpGet)
Doména (src/domain)              ← čisté funkcie, unit testy
   ├─ validation.ts   (V1–V7)
   ├─ forecast.ts     (P1–P6, parsovanie a okno dňa)
   ├─ outfitEngine.ts (O1–O12)
   └─ labels.ts       (kategórie, kódy počasia)
```

## 4. Dátový model

### 4.1 Tabuľky (SQLite)

```sql
CREATE TABLE clothing_items (
  id            TEXT PRIMARY KEY,
  image_file    TEXT NOT NULL,
  category      TEXT NOT NULL CHECK (category IN ('top','bottom','outer_layer','shoes')),
  name          TEXT,
  min_temp_c    INTEGER NOT NULL CHECK (min_temp_c BETWEEN -30 AND 45),
  max_temp_c    INTEGER NOT NULL CHECK (max_temp_c BETWEEN -30 AND 45),
  rain_suitable INTEGER NOT NULL CHECK (rain_suitable IN (0,1)),
  layer_type    TEXT CHECK (layer_type IN ('sweater','jacket','coat')),
  created_at    INTEGER NOT NULL,              -- epoch ms
  CHECK (min_temp_c <= max_temp_c),
  CHECK ((category = 'outer_layer') = (layer_type IS NOT NULL))
);
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
```

Migrácie sa riadia `PRAGMA user_version` (verzia 1 = tento stav). Všetky SQL príkazy používajú parametre `?`, nikdy skladanie reťazcov z používateľského vstupu.

### 4.2 Typy v TypeScripte (`src/domain/types.ts`)

```ts
type Category = 'top' | 'bottom' | 'outer_layer' | 'shoes';
type LayerType = 'sweater' | 'jacket' | 'coat';

interface ClothingItem {
  id: string;
  imageFile: string;        // názov súboru v priečinku wardrobe/
  category: Category;
  name: string | null;
  minTempC: number;
  maxTempC: number;
  rainSuitable: boolean;
  layerType: LayerType | null;  // nenull práve pre outer_layer
  createdAt: number;        // epoch ms
}

interface WeatherHour {
  time: string;             // "2026-12-03T08:00", lokálny čas lokality
  hour: number;             // 0–23
  temperatureC: number;
  precipitationProbability: number;  // 0–100
  weatherCode: number;      // WMO kód
}

interface Forecast {
  locationName: string;
  utcOffsetSeconds: number; // posun lokality, potrebný pre P7
  fetchedAt: number;        // epoch ms načítania (D13)
  hours: WeatherHour[];     // hodnotené okno dňa (D8) v čase načítania
}

interface LocationSelection {
  latitude: number;
  longitude: number;
  displayName: string;
  source: 'gps' | 'manual';
}

interface OutfitSuggestion {
  topId: string;
  bottomId: string;
  shoesId: string;
  layerIds: string[];       // poradie: sveter, potom bunda/kabát
  instructions: string[];   // pokyny podľa častí dňa (O10)
  warnings: string[];       // obmedzenia návrhu (O11)
  signature: string;        // zoradené ID spojené "|"
}

type OutfitResult =
  | { kind: 'ok'; suggestion: OutfitSuggestion; index: number; total: number }
  | { kind: 'missing'; messages: string[] }       // A10.1
  | { kind: 'no_weather' };                       // A10.2
```

## 5. Moduly

### 5.1 Štruktúra súborov

```text
FitCast/                            # koreň repozitára
├── CLAUDE.md  SPEC.md  DESIGN.md  README.md
├── .claude/skills/implement/SKILL.md
├── .claude/agents/implementer.md  .claude/agents/verifier.md
├── src/
│   ├── app/                        # obrazovky (Expo Router)
│   │   ├── _layout.tsx             # Stack + AppProvider
│   │   ├── (tabs)/_layout.tsx      # karty Domov, Šatník
│   │   ├── (tabs)/index.tsx        # Domov
│   │   ├── (tabs)/wardrobe.tsx     # Šatník
│   │   ├── add-clothing.tsx
│   │   ├── location.tsx
│   │   └── outfit.tsx
│   ├── domain/                     # čisté funkcie (D4)
│   ├── db/                         # db.ts, migrations.ts, expoDb.ts
│   ├── repos/                      # wardrobeRepo.ts, settingsRepo.ts
│   ├── services/                   # ports.ts, http.ts, wardrobeService.ts, weatherService.ts, locationService.ts
│   ├── platform/                   # expoImageStore.ts, fetchHttp.ts, systemClock.ts, idGen.ts
│   ├── ui/                         # AppContext.tsx, components.tsx, theme.ts
│   ├── config.ts                   # prahy z §7.1
│   └── strings.ts                  # texty UI (D16)
├── tests/                          # domain/, repos/, services/, support/, fixtures/
├── vitest.config.mts  eslint.config.js  tsconfig.json  app.json  package.json
```

### 5.2 Rozhrania (`src/db/db.ts`, `src/services/ports.ts`)

```ts
interface Db {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: unknown[]): Promise<{ changes: number }>;
  all<T>(sql: string, params?: unknown[]): Promise<T[]>;
  first<T>(sql: string, params?: unknown[]): Promise<T | null>;
}
interface ImageStore {
  save(sourceUri: string, id: string): Promise<string>;   // vráti názov súboru
  remove(fileName: string): Promise<void>;                // neexistujúci súbor nie je chyba
  uriFor(fileName: string): string;
}
type HttpGet = (url: string, signal: AbortSignal) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;
interface Clock { now(): number }
type IdGen = () => string;
```

### 5.3 Služby

- **`wardrobeService`**: `list(category?)`, `add(draft, sourceUri)`, `remove(id)`.
  - **W1** `add` najprv validuje (§6), potom `ImageStore.save`, potom INSERT. Ak INSERT zlyhá, zavolá `ImageStore.remove` na práve uložený súbor a chybu prepošle. Nevznikne záznam bez fotky ani osirelá fotka.
  - **W2** `remove` zmaže riadok, potom súbor. Chyba pri mazaní súboru sa ignoruje (riadok je už preč).
  - **W3** `list` vracia kúsky zoradené podľa `created_at` zostupne.
- **`weatherService`**: `fetchForecast(location, nowMs)` → `Forecast` alebo `WeatherError` (`offline` | `bad_response`). Postaví URL (§8.1), zavolá `HttpGet` s timeoutom D14 a výsledok spracuje funkciami z §7.2.
- **`locationService`**: `searchCity(name)` → `{ ok: true; results: LocationSelection[] }` (prázdne `results` = mesto sa nenašlo) alebo `{ ok: false }` pri chybe siete či HTTP; `load()` / `save(loc)` cez `settingsRepo`.

## 6. Pravidlá validácie oblečenia (`src/domain/validation.ts`)

| # | Pravidlo | Správa |
|---|---|---|
| V1 | Fotografia je povinná. | „Vyber fotografiu.“ |
| V2 | Kategória je povinná a je jedna zo štyroch. | „Vyber kategóriu.“ |
| V3 | `minTempC` a `maxTempC` sú celé čísla v rozsahu −30 až 45. Vstup: voliteľné „-“ a číslice, okolité medzery sa orežú. Čokoľvek iné (napr. `"5.5"`, `"abc"`, `""`) je chyba. | „Zadaj celé číslo od −30 do 45.“ |
| V4 | `minTempC <= maxTempC`. | „Teplota od nemôže byť vyššia ako teplota do.“ (A3.2) |
| V5 | `rainSuitable` je boolean; prepínač má predvolene **vypnuté** = vedomá voľba „nie“. | – |
| V6 | `layerType` je povinný práve pre `outer_layer`; pri inej kategórii sa uloží `null`. | „Vyber typ vrstvy.“ |
| V7 | `name` je voliteľné, orezané, max. 40 znakov; prázdny reťazec → `null`. | „Názov môže mať najviac 40 znakov.“ |

Tlačidlo **Uložiť** je aktívne, až keď `validateDraft` nevráti žiadnu chybu (A1.2).

## 7. Algoritmus výberu outfitu (`src/domain/outfitEngine.ts`)

### 7.1 Konštanty (`src/config.ts`)

Hodnoty sú **záväzné a overené testami**. Pri prahoch algoritmu testy kontrolujú presnú hranicu (hodnota na hranici aj tesne pod ňou). Zmena hodnoty znamená zmenu tohto dokumentu aj príslušných testov.

| Konštanta | Hodnota | Význam | Overené |
|---|---|---|---|
| `DAY_START_HOUR` | 6 | začiatok hodnoteného okna (D8) | `forecast.test.ts`: 02:30 → prvá hodina 06:00 |
| `RAIN_PROBABILITY_PCT` | 50 | hodina s `precipitationProbability >= 50` je dažďová | O-T20: 50 % = dážď, 49 % = bez dažďa |
| `LAYERING_SWING_C` | 6 | rozdiel `Tmax − Tmin >= 6` = výrazná zmena teploty | O-T21: 6 °C → pokyny po častiach dňa, 5 °C → jeden celodenný pokyn |
| `COMBO_BONUS_C` | 3 | sveter + bunda/kabát spolu znesú o 3 °C nižšiu teplotu | O-T22: sveter (8) + bunda (5) pokryjú 2 °C, nie 1 °C; O-T7b |
| `MAX_CANDIDATES_PER_CATEGORY` | 8 | strop na počet kandidátov v kategórii (výkon) | O-T23: 10 rovnakých vrchných dielov → najviac 8 návrhov |
| `MIN_TEMP_LIMIT_C` / `MAX_TEMP_LIMIT_C` | −30 / 45 | povolený rozsah teplôt oblečenia (D6, V3) | `validation.test.ts` (A3.1): −30 a 45 áno, −31 a 46 nie |
| `NAME_MAX_LENGTH` | 40 | najdlhší názov kúsku (V7) | `validation.test.ts`: 40 znakov áno, 41 nie |
| `NETWORK_TIMEOUT_MS` | 10 000 | timeout sieťového volania (D14) | `weatherService.test.ts`: timeout → `offline` |
| `GPS_TIMEOUT_MS` | 15 000 | najdlhšie čakanie na GPS (D14) | ručne R22 |
| `FORECAST_MAX_AGE_MS` | 1 800 000 (30 min) | po návrate do popredia sa staršia predpoveď načíta znova (D13) | ručne R21 |
| `FORECAST_URL` / `GEOCODING_URL` | adresy z §8.1 a §8.2 | Open-Meteo | `weatherService.test.ts`, `locationService.test.ts` |

### 7.2 Predpoveď (`src/domain/forecast.ts`)

- **P1** Odpoveď je platná, ak má číselné `utc_offset_seconds` a objekt `hourly` s poliami `time`, `temperature_2m`, `precipitation_probability`, `weather_code` rovnakej dĺžky; `time` sú reťazce formátu `YYYY-MM-DDTHH:MM`, ostatné hodnoty čísla. Hodnota `null` v teplote → celá odpoveď je neplatná. `null` v pravdepodobnosti zrážok → 0. `null` v kóde počasia → 0.
- **P2** Lokálny „teraz“ = `new Date(nowMs + utc_offset_seconds*1000)` čítané cez `getUTC*` → `today = YYYY-MM-DD`, `currentHour = H`.
- **P3** Hodnotené hodiny = hodiny s dátumom `today` a hodinou `>= max(currentHour, DAY_START_HOUR)` (D8).
- **P4** Prázdne okno → `OutfitResult.kind = 'no_weather'`; obrazovka Domov ukáže „Predpoveď na dnešok nie je dostupná.“
- **P5** Súhrn častí dňa (A7.2): pre každú časť z D9, ktorá má aspoň jednu hodinu, min. a max. zaokrúhlená teplota, napr. „Ráno 7–12 °C“.
- **P6** Popis kódu počasia (WMO): 0 Jasno; 1–2 Polojasno; 3 Zamračené; 45, 48 Hmla; 51–57 Mrholenie; 61–67 Dážď; 71–77 Sneh; 80–82 Prehánky; 85–86 Snehové prehánky; 95–99 Búrka; inak „–“.
- **P7** Orezanie v čase použitia: `currentHours(forecast, nowMs)` = P3 nad `forecast.hours` s `forecast.utcOffsetSeconds`. Ak sa medzičasom zmenil lokálny deň, výsledok je prázdny a platí P4.

### 7.3 Pravidlá

Označenie: `H` = hodnotené hodiny, `Tmax`/`Tmin` = max./min. teplota v `H`, `R` = dažďové hodiny (`>= RAIN_PROBABILITY_PCT`), `rainRisk = R` nie je prázdne. Kúsok **sedí na teplotu t**, ak `minTempC <= t <= maxTempC`.

- **O1 – chýbajúce kategórie.** Ak v šatníku nie je žiadny `top`, `bottom` alebo `shoes`, výsledok je `missing` so správou „Na outfit ti chýba: vrchný diel, obuv.“ (vymenúva všetky chýbajúce, v poradí vrchný diel, spodný diel, obuv). Outfit sa nevytvorí (A10.1).
- **O2 – základ na teplú časť dňa.** Kandidáti na `top`, `bottom`, `shoes` sú kúsky, ktoré sedia na `Tmax` (A11.1). Ak v niektorej kategórii taký nie je, výsledok je `missing` so správou „Nemáš vrchný diel vhodný na 21 °C.“ (pre každú takú kategóriu jedna správa; teplota zaokrúhlená).
- **O3 – poradie kandidátov v kategórii.** Zoradiť podľa: (a) pri `rainRisk` najprv `rainSuitable` (iba obuv), (b) nižšie `minTempC` skôr (väčšie pokrytie chladu, iba spodný diel a obuv), (c) `createdAt` zostupne, (d) `id`. Ponechať prvých `MAX_CANDIDATES_PER_CATEGORY`.
- **O4 – sady vrstiev.** Do sád vstupujú iba vrstvy, ktoré sa dajú nosiť aspoň v najchladnejšej hodine: `maxTempC >= Tmin`. Z nich sa tvoria sady `{}`, `{sveter}`, `{bunda|kabát}`, `{sveter, bunda|kabát}`; najviac jeden sveter a jedna bunda/kabát.
- **O5 – dolná hranica oblečenia.** `bound(top, S) = min(top.minTempC, min(l.minTempC pre l v S)) − (|S| == 2 ? COMBO_BONUS_C : 0)`. Kombinácia znesie hodinu s teplotou `t`, ak `bound <= t`.
- **O6 – výber sady vrstiev k vrchnému dielu.** Pre daný `top` sa vyberie sada `S` podľa poradia (lexikograficky, menšie lepšie):
  1. pokrytie: `bound(top, S) <= Tmin` → 0, inak 1;
  2. ak `rainRisk`: obsahuje `S` vrstvu s `rainSuitable`? áno 0, nie 1; inak 0;
  3. ak nepokrýva: vyššie `bound` je horšie (bližšie k `Tmin` lepšie);
  4. menej kusov lepšie;
  5. súčet `minTempC` vrstiev väčší lepšie (ľahšie vrstvy);
  6. `id` vrstiev abecedne.
  Ak `bound(top, {}) <= Tmin` a nehrozí dážď, `S = {}`.
- **O7 – nosenie po hodinách.** Pre každú hodinu `h` v `H` sa z `S` vyberie najmenšia podmnožina `W(h)`, pre ktorú `bound(top, W) <= h.temperatureC`, v poradí: `{}` → jednotlivé vrstvy od najvyššieho `minTempC` → obe. Do `W(h)` smú ísť iba vrstvy s `maxTempC >= h.temperatureC` (horná hranica). Ak žiadna povolená podmnožina nestačí, `W(h)` = všetky povolené vrstvy z `S`. Dážď `W(h)` neovplyvňuje; nepremokavú vrstvu rieši pokyn o daždi v O10.
- **O8 – kandidát a jeho skóre.** Kandidát = (`top`, `bottom`, `shoes`, `S` z O6). Skóre (lexikograficky, menšie lepšie):
  1. `coverageFail` – O6 bod 1;
  2. `rainProblems` – pri `rainRisk`: (obuv nie je `rainSuitable` ? 1 : 0) + (`S` bez `rainSuitable` vrstvy ? 1 : 0);
  3. `coldGaps` – (`bottom.minTempC > Tmin` ? 1 : 0) + (`shoes.minTempC > Tmin` ? 1 : 0);
  4. počet vrstiev;
  5. `signature` abecedne (stabilné poradie).
- **O9 – vhodné outfity a alternatíva.** Vhodné sú kandidáti s rovnakými prvými tromi zložkami skóre ako najlepší kandidát. Prvý návrh = index 0. **Navrhnúť iný outfit** vráti index `(i + 1) mod n`. Pri `n == 1` sa návrh nemení a zobrazí sa „Ďalší vhodný outfit momentálne nemáš.“ (A9.1, A9.2). `total = n`.
- **O10 – pokyny podľa častí dňa (A11.2).** Pre každú časť dňa (D9) s hodinami: `P(časť)` = zjednotenie `W(h)` cez jej hodiny. Názov vrstvy = `name`, inak typ („Sveter“, „Bunda“, „Kabát“); viac vrstiev sa spojí „ a “.
  - Ak počas celého dňa netreba žiadnu vrstvu (zjednotenie `W(h)` cez všetky hodiny je prázdne): jediný pokyn „Celý deň vystačíš so základným outfitom.“; pri `coverageFail` namiesto toho „Celý deň nos základný outfit.“
  - Inak ak `Tmax − Tmin < LAYERING_SWING_C`: jeden pokyn pre celý deň – „Celý deň si obleč aj: X.“
  - Inak sa pokyny skladajú podľa vzoru, kde `<Časť>` je názov časti dňa: „Ráno“, „Popoludní“ alebo „Večer“. Prvá časť s hodinami (nemusí to byť ráno, napr. pri spustení o 14:00 je to popoludnie): „<Časť> si obleč aj: X.“ alebo „<Časť> vystačíš so základným outfitom.“ Každá ďalšia časť sa porovná s predchádzajúcou: odložené vrstvy → „<Časť> môžeš odložiť: X.“; pridané vrstvy, ktoré už predtým mal → „<Časť> si znovu obleč: X.“; pridané vrstvy, ktoré predtým nemal → „<Časť> si obleč aj: X.“; bez zmeny a neprázdne → „<Časť> si nechaj: X.“; bez zmeny a prázdne → žiadny pokyn. V jednej časti môže byť naraz pokyn na odloženie aj na oblečenie. Príklady: „Popoludní môžeš odložiť: Bunda.“, „Večer si znovu obleč: Bunda.“
  - Ak `rainRisk` a v `S` je vrstva s `rainSuitable`: navyše „Okolo HH:00 hrozí dážď – maj po ruke: X.“ (HH = prvá dažďová hodina).
- **O11 – upozornenia (A8.3, A11.3).** Pridajú sa k návrhu (nie namiesto neho):
  - `coverageFail`: „Tvoje vrstvy nepokryjú najchladnejšiu časť dňa (7 °C). Zváž pridať teplejšiu vrstvu.“
  - pri `rainRisk` bez `rainSuitable` obuvi: „Hrozí dážď a nemáš obuv vhodnú do dažďa.“
  - pri `rainRisk` bez `rainSuitable` vrstvy v `S`: „Hrozí dážď a nemáš nepremokavú vrchnú vrstvu.“
  - `coldGaps`: „Spodný diel nie je vhodný na najchladnejšiu časť dňa (7 °C).“ / „Obuv nie je vhodná na najchladnejšiu časť dňa (7 °C).“
- **O12 – bez vymýšľania.** Návrh obsahuje iba ID existujúcich kúskov zo vstupu. Engine nemá prístup k sieti, času ani UI; je to čistá funkcia `generateOutfit(items, hours, index = 0) → OutfitResult`. Alternatíva = to isté volanie s `index = (index + 1) mod total`.

### 7.4 Ukážka (overená testom O-T7)

Hodiny: 08:00 7 °C, 10:00 10 °C, 13:00 21 °C, 16:00 19 °C, 19:00 13 °C, 22:00 10 °C (zrážky 0 %). Šatník: tričko (15–30), sveter (8–18), ľahká bunda (5–15), rifle (0–25), tenisky (5–30).
`Tmax = 21`, `Tmin = 7`, rozdiel 14 ≥ 6. Tričko samo: `bound = 15 > 7`. Sady: `{sveter}` bound 8 > 7; `{bunda}` bound 5 ≤ 7 → pokrýva, 1 kus → vybraná `S = {bunda}`.
`W`: 08:00 → bunda; 10:00 → bunda (15 > 10); 13:00, 16:00 → nič; 19:00 → bunda (15 > 13); 22:00 → bunda.
Pokyny: „Ráno si obleč aj: Bunda.“, „Popoludní môžeš odložiť: Bunda.“, „Večer si znovu obleč: Bunda.“ Upozornenia: žiadne (rifle 0 ≤ 7, tenisky 5 ≤ 7).

## 8. Integrácia s Open-Meteo

### 8.1 Predpoveď

```
GET https://api.open-meteo.com/v1/forecast?latitude=48.15&longitude=17.11
    &hourly=temperature_2m,precipitation_probability,weather_code
    &timezone=auto&forecast_days=1
```

Ukážka odpovede (skrátená; celá testová verzia je v `tests/fixtures/forecast-bratislava.json`):

```json
{
  "latitude": 48.14, "longitude": 17.12, "timezone": "Europe/Bratislava",
  "utc_offset_seconds": 3600,
  "hourly": {
    "time": ["2026-12-03T00:00", "2026-12-03T01:00", "...", "2026-12-03T23:00"],
    "temperature_2m": [1.2, 0.9, "...", 2.4],
    "precipitation_probability": [0, 5, "...", 60],
    "weather_code": [3, 3, "...", 61]
  }
}
```

### 8.2 Vyhľadanie mesta

```
GET https://geocoding-api.open-meteo.com/v1/search?name=Zilina&count=5&language=sk&format=json
```

```json
{ "results": [
  { "name": "Žilina", "latitude": 49.22315, "longitude": 18.73941,
    "country": "Slovensko", "admin1": "Žilinský kraj" }
] }
```

Chýbajúci kľúč `results` alebo prázdne pole = mesto sa nenašlo (A6.2). `displayName` = `name, admin1, country` (vynechať chýbajúce časti). Názov mesta sa v URL kóduje cez `encodeURIComponent`; vstup kratší ako 2 znaky sa neodosiela.

### 8.3 Chyby

| Situácia | Typ | Text |
|---|---|---|
| výnimka `fetch`, timeout | `offline` | „Nepodarilo sa načítať počasie. Skontroluj pripojenie na internet.“ |
| HTTP stav mimo 200–299 alebo neplatné JSON/P1 | `bad_response` | „Služba počasia teraz neodpovedá správne. Skús to neskôr.“ |
| chyba pri vyhľadaní mesta | – | „Vyhľadávanie zlyhalo. Skontroluj pripojenie na internet.“ |

## 9. Obrazovky (`src/app`)

| Trasa | Obsah |
|---|---|
| `(tabs)/index` **Domov** | Bez lokality: text a tlačidlo **Nastaviť polohu**. S lokalitou: názov lokality + **Zmeniť**, súhrn častí dňa (P5), vodorovný zoznam hodín (čas, teplota, % zrážok, popis P6), tlačidlo **Navrhnúť outfit** (neaktívne počas načítania a pri chybe). Chyba → text z §8.3 a **Skúsiť znova**. Potiahnutie nadol = nové načítanie. |
| `(tabs)/wardrobe` **Šatník** | Filtre Všetko / Vrchné diely / Spodné diely / Vrchné vrstvy / Obuv. Mriežka 2 stĺpce: fotka, kategória (pri vrstve typ), interval „5 až 18 °C“, ikona dáždnika pri `rainSuitable`. Tlačidlo koša → potvrdenie „Odstrániť tento kúsok?“ (A5.1). Zlyhanie odstránenia → „Kúsok sa nepodarilo odstrániť. Skús to znova.“ Plávajúce tlačidlo **Pridať oblečenie**. Prázdny stav „Šatník je prázdny. Pridaj prvý kúsok oblečenia.“ (A4.2). |
| `add-clothing` | Náhľad fotky + **Vybrať z galérie**, výber kategórie (4 tlačidlá), pri vrstve výber typu, polia Teplota od / do (číselná klávesnica s mínusom: Android `keyboardType="numeric"`, iOS `"numbers-and-punctuation"`), prepínač „Vhodné do dažďa“, voliteľný názov, **Uložiť** / **Zrušiť**. Chyby pod poliami: V3/V4/V7 hneď po zadaní do poľa; V1, V2, V6 pri fotke, kategórii a type vrstvy, len čo používateľ zmenil ktorékoľvek pole (dovtedy iba nápoveda „Vyplň fotografiu, kategóriu a teploty.“). Zlyhanie uloženia → „Kúsok sa nepodarilo uložiť. Skús to znova.“ |
| `location` | **Použiť moju polohu** s vysvetlením. Zamietnutie → „Bez povolenia polohy zadaj mesto ručne.“ GPS čaká najviac `GPS_TIMEOUT_MS`, potom skúsi poslednú známu polohu, inak „Polohu sa nepodarilo zistiť. Zadaj mesto ručne.“ Pole na mesto + **Hľadať**, zoznam výsledkov na výber, chyby z §8.2/8.3. Po výbere návrat na Domov a nové načítanie. Zlyhanie uloženia lokality → „Polohu sa nepodarilo uložiť. Skús to znova.“ |
| `outfit` | Fotky: vrchný diel, spodný diel, obuv, vrstvy (s popisom). Sekcia **Počas dňa** s pokynmi (O10), sekcia **Upozornenia** (O11). **Navrhnúť iný outfit** a pod ním „Návrh 1 z 3“. Pri `missing`: zoznam správ a tlačidlo **Do šatníka**. Pri `no_weather`: „Najprv načítaj predpoveď počasia.“ |

- Chýbajúci súbor fotky (`Image` `onError`) → sivý zástupný obrázok s ikonou; kúsok sa dá stále odstrániť.
- Hlavička je nepriehľadná (`headerTransparent: false`), obsah sa nesmie skryť pod hlavičku ani pod systémovú lištu (safe area).

## 10. Chybové a okrajové stavy

| Situácia | Správanie | Pravidlo / AC |
|---|---|---|
| Zamietnuté GPS | ponuka ručného zadania mesta | A6.1 |
| Mesto sa nenašlo | správa, pole ostane vyplnené | A6.2 |
| Bez internetu / API chyba | §8.3, Skúsiť znova, predpoveď vymazaná | A7.3, D13 |
| Prázdny šatník | výzva na pridanie | A4.2 |
| Chýba kategória | `missing` (O1) | A10.1 |
| Nič nesedí na Tmax | `missing` (O2) | A10.1 |
| Vrstvy nepokryjú chlad | návrh + upozornenie (O11) | A11.3 |
| Dážď bez vhodného oblečenia | návrh + upozornenie (O11) | A8.3 |
| Jediná vhodná kombinácia | správa A9.2 | O9 |
| Chybný interval | Uložiť neaktívne, správa V4 | A3.2 |
| Zlyhá kopírovanie fotky alebo zápis | správa, nevznikne neúplný záznam | W1 |
| Chýbajúca fotka | zástupný obrázok | §9 |
| Spustenie o 23:10 | okno má len 23:00 | D8 |

## 11. Bezpečnosť a súkromie

- Na Open-Meteo idú iba súradnice alebo hľadaný názov mesta. Fotografie, šatník ani poloha neodchádzajú inam.
- Žiadna analytika, žiadne API kľúče, žiadny `eval`.
- Všetky SQL príkazy s parametrami.
- `node_modules/`, `dist/`, `.expo/`, lokálne databázy a fotky sa necommitujú (`.gitignore`).

## 12. Overenie

### 12.1 Ako sa testuje

- **Unit (Vitest):** `src/domain` – validácia, parsovanie predpovede, okno dňa, engine.
- **Repo/služby (Vitest + sql.js + fakes):** každý test vytvorí novú databázu v pamäti cez `runMigrations`; `FakeImageStore` zaznamenáva uložené a zmazané súbory a vie simulovať chybu; `HttpGet` je funkcia vracajúca pripravenú odpoveď.
- **Ručne v Android emulátore (Expo Go):** checklist §12.3 po každom kroku s UI.
- Testy sa nesmú vypínať, preskakovať ani mazať.

### 12.2 Príkazy (agenti používajú presne tieto, z koreňa repozitára)

| Účel | Príkaz | Poznámka |
|---|---|---|
| Inštalácia | `npm ci` | |
| Expo balík | `npx expo install <balík>` | D2 |
| Typy | `npm run typecheck` | `tsc --noEmit` |
| Lint | `npm run lint` | `expo lint`, konfigurácia `eslint.config.js` |
| Testy | `npm test` | `vitest run` |
| Build | `npm run build` | `expo export --platform android --output-dir dist` – overí, že sa JS zbalí |
| Spustenie (človek) | `npx expo start`, potom `a` | otvorí Expo Go v bežiacom emulátore; agenti nespúšťajú |

Oba agenti MUSIA pred reportom spustiť `typecheck`, `lint`, `test` a `build` (tie, ktoré v danom kroku existujú).

### 12.3 Väzba kritérií na testy

**A** = automatický test (súbor v `tests/`), **R** = ručne v emulátore. (Riziká v §14 majú označenie K.)

| AC | Ako je splnené | Overenie |
|---|---|---|
| A1.1 | `expo-image-picker`, iba galéria | R1: Vybrať z galérie otvorí galériu, fotka sa zobrazí v náhľade. |
| A1.2 | V1–V7, Uložiť neaktívne | A: `validation.test.ts` – chýba fotka/kategória/typ vrstvy → chyba; platný návrh → bez chýb. R2: Uložiť je sivé, kým nie je všetko vyplnené. |
| A1.3 | SQLite + kópia fotky (D10, W1) | A: `wardrobeService.test.ts` – po `add` je kúsok v `list` z novej inštancie služby nad tou istou DB. R3: pridať kúsok, zavrieť appku (swipe z prehľadu aplikácií), otvoriť → kúsok aj fotka sú tam. |
| A2.1, A2.2 | typy §4.2, CHECK v §4.1 | A: `wardrobeRepo.test.ts` – vloženie `category='hat'` alebo vrstvy bez `layer_type` zlyhá na obmedzení. |
| A3.1 | V3 | A: prijme `"-5"`, `" 12 "`, `"45"`, `"-30"`; odmietne `"46"`, `"-31"`, `"5.5"`, `"abc"`, `""`, `"--3"`. |
| A3.2 | V4 | A: min 20, max 10 → správa V4. R4: zadať 20 a 10 → správa pod poľom. |
| A4.1 | Šatník, `list(category)` | A: `list('shoes')` vráti iba obuv, poradie podľa `created_at` zostupne. R5: filter Obuv. |
| A4.2 | prázdny stav | R6: čistá inštalácia → text prázdneho šatníka. |
| A5.1 | W2 | A: po `remove` nie je v `list` a `FakeImageStore` zaznamenal zmazanie súboru; chyba pri mazaní súboru riadok neobnoví (kúsok ostane odstránený). R7: kôš → potvrdenie → zmizne. |
| A6.1 | `location` | R8: v emulátore zamietnuť povolenie → zobrazí sa text a pole na mesto. R9: povoliť (emulátor: Extended controls → Location) → Domov ukáže „Moja poloha“ a predpoveď. |
| A6.2 | §8.2 | A: `locationService.test.ts` – odpoveď bez `results` → `[]`; dva výsledky → dva `displayName`; vstup „a“ sa neodošle. R10: hľadať „xqzw“ → správa. |
| A6.3 | `settings` | A: `save` a `load` v novej inštancii vráti rovnakú lokalitu. R11: reštart appky → lokalita ostane. |
| A7.1 | P2, P3, P7, D8, D13 | A: `forecast.test.ts` s fixture – `now` 14:40 lokálne → prvá hodina 14:00, posledná 23:00; `now` 02:30 → prvá 06:00; `now` 23:10 → jediná 23:00; posun +3600 s sa použije, nie zóna telefónu; `currentHours` predpovede načítanej o 14:40 zavolané o 18:10 → prvá hodina 18:00, zavolané o 00:30 ďalšieho dňa → prázdne. `weatherService.test.ts`: výsledok má `utcOffsetSeconds = 3600` a `fetchedAt = now`. R21: appku nechať v pozadí > 30 min (alebo posunúť čas emulátora) → po návrate sa predpoveď načíta znova. |
| A7.2 | P5 | A: súhrn častí dňa pre fixture má očakávané min/max. R12: na Domove sa zobrazí súhrn. |
| A7.3 | §8.3, D13 | A: `weatherService.test.ts` – výnimka → `offline`; HTTP 500 → `bad_response`; rôzne dĺžky polí → `bad_response`; teplota `null` → `bad_response`. R13: zapnúť režim lietadlo v emulátore → Skúsiť znova → chybová správa, žiadne hodiny; v tom istom režime sa dá prezerať Šatník, pridať aj odstrániť kúsok (G.1). |
| A8.1 | O1, O2, O8 | A: O-T1 kompletný šatník, stabilných 20 °C → top+bottom+shoes, 0 vrstiev, bez upozornení. |
| A8.2 | O4–O7, engine bez I/O | A: O-T20 až O-T23 hranice prahov z §7.1; O-T7 (príklad §7.4) presne podľa §7.4; O-T7b ráno 3 °C → sveter a bunda spolu (COMBO_BONUS_C); O-T18 jediná vrstva kabát −20…0 pri Tmin 10 °C sa nenavrhne (O4), výsledok bez vrstiev s upozornením pokrytia a pokynom „Celý deň nos základný outfit.“. Kontrola: `grep -rE "from '(react|react-native|expo)" src/domain` je prázdne. |
| A8.3 | O3, O6, O11 | A: O-T8 dážď 14:00 + nepremokavá bunda a nepremokavé topánky → vybrané, pokyn o daždi; O-T9 dážď bez nepremokavých vecí → oba texty upozornení; O-T19 deň 16–17 °C, dážď o 14:00, tričko 15–30 a nepremokavá bunda 5–20 s názvom „Pršiplášť“ → bunda vo `layerIds`, pokyny presne „Celý deň vystačíš so základným outfitom.“ a „Okolo 14:00 hrozí dážď – maj po ruke: Pršiplášť.“ (O7 bez vynútenia dažďom). |
| A9.1 | O9 | A: O-T10 dve rovnako vhodné tričká → 1. a 2. návrh majú rôzne `signature`, tretí = prvý; O-T10b sandále s medzerou v chlade sa neponúknu ako alternatíva (`total = 1`). |
| A9.2 | O9 | A: O-T11 jediná kombinácia → `total = 1`. R14: tlačidlo ukáže správu A9.2. |
| A10.1 | O1, O2 | A: O-T12 chýba obuv → `missing` „Na outfit ti chýba: obuv.“; O-T13 iba tričko 25–35 pri Tmax 10 → „Nemáš vrchný diel vhodný na 10 °C.“ |
| A10.2 | P4 | A: prázdne okno → `no_weather`. R15: bez predpovede je Navrhnúť outfit neaktívne. |
| A11.1 | O2, O6 | A: O-T7. |
| A11.2 | O10 | A: O-T7 pokyny; O-T14 rozdiel 4 °C a potrebný sveter → jeden pokyn „Celý deň si obleč aj: Sveter.“; O-T16 rozdiel 8 °C bez potreby vrstvy → jediný pokyn „Celý deň vystačíš so základným outfitom.“ |
| A11.3 | O11 | A: O-T15 Tmin 2 °C, iba sveter 8–18 → upozornenie s „(2 °C)“, návrh sa aj tak zobrazí; O-T17 bez vrstiev pri 6 °C → pokyn „Celý deň nos základný outfit.“ a upozornenie s „(6 °C)“. |
| G.1 | šatník bez siete (§3: sieť iba vo `weatherService` a `locationService`) | Konštrukcia: `createWardrobeService` nedostáva `HttpGet` (§5.3), takže šatník sieť použiť nevie; strážia to `typecheck` a testy služby s fakes. R13 (druhá časť). |
| G.2 | SQLite (A1.3, A6.3) | A: testy A1.3 a A6.3. R3, R11. |

**Ručný checklist pre človeka** (po kroku s UI odškrtnúť položky, ktoré daný krok pokrýva): R1–R15 vyššie + R16: nič nie je skryté pod hlavičkou ani pod systémovou lištou; R17: všetky texty sú po slovensky; R18: kúsok, ktorého fotku sa nepodarí načítať, zobrazí zástupný obrázok; R19: pole teploty otvorí na Androide číselnú klávesnicu a dá sa zadať záporné číslo; R20: po výbere kategórie bez fotky sa pri fotke zobrazí „Vyber fotografiu.“, pri vrchnej vrstve bez typu „Vyber typ vrstvy.“; R21: pozri A7.1; R22: GPS v emulátore bez nastavenej polohy → do 15 s správa a tlačidlá sú znova aktívne.

## 13. Implementačný postup

Každý krok = jeden beh pipeline: `/implement DESIGN.md <krok>`. Beh implementuje iba svoj krok, predchádzajúce považuje za hotové a po ňom MUSIA byť všetky príkazy §12.2 zelené.

| Krok | Obsah | Hotovo, keď |
|---|---|---|
| 1 | **Kostra.** Expo SDK 58 v koreni (šablóna default@sdk-58), odstránenie ukážkových obrazoviek, skripty a `eslint.config.js` (§12.2), `vitest.config.mts`, adresáre §5.1, `config.ts`, `strings.ts`, `ui/theme.ts`, prázdne obrazovky a karty Domov/Šatník. Inštalácia `expo-sqlite expo-image-picker expo-file-system expo-location @expo/vector-icons` cez `npx expo install`. | 4 príkazy zelené; v emulátore sa appka otvorí s dvomi kartami (R16). |
| 2 | **Doména šatníka.** `domain/types.ts`, `labels.ts`, `validation.ts` (V1–V7). | testy A1.2, A3.1, A3.2 prechádzajú. |
| 3 | **Úložisko.** `db/db.ts`, `migrations.ts`, `expoDb.ts`, `tests/support/sqljsDb.ts`, `repos/wardrobeRepo.ts`, `repos/settingsRepo.ts`, `services/ports.ts`, `services/wardrobeService.ts` (W1–W3), fakes. | testy A1.3, A2.x, A4.1, A5.1, A6.3 prechádzajú. |
| 4 | **Obrazovky šatníka.** `platform/expoImageStore.ts`, `idGen.ts`, `systemClock.ts`, `ui/AppContext.tsx` (otvorenie DB), `ui/components.tsx`, Šatník, Pridať oblečenie, odstránenie. | R1–R7 v emulátore. |
| 5 | **Predpoveď – doména.** `domain/forecast.ts` (P1–P6), fixture §8.1. | testy A7.1, A7.2 prechádzajú. |
| 6 | **Počasie a poloha.** `services/http.ts`, `platform/fetchHttp.ts`, `weatherService`, `locationService` (geocoding), obrazovky Domov a Lokalita, stav predpovede v `AppContext`. | testy A6.2, A7.3; R8–R13, R15. |
| 7 | **OutfitEngine.** `domain/outfitEngine.ts` (O1–O12). | testy O-T1, O-T7 až O-T17 z §12.3 prechádzajú (hraničné testy prahov O-T20 až O-T23 pribudli v kroku 11). |
| 8 | **Obrazovka outfitu.** `outfit.tsx`, alternatíva, upozornenia, zástupný obrázok. | R14, R18. |
| 9 | **Doladenie.** Kontrola grepu z A8.2, prázdne stavy, `README.md` s návodom na spustenie, celý checklist R1–R18. | všetko zelené a checklist odškrtnutý. |
| 10 | **Opravy po nezávislej kontrole.** O4 a O7 (horná hranica vrstiev, dážď bez vynútenia), P7 a D13 (`currentHours`, `utcOffsetSeconds`/`fetchedAt` vo `Forecast`, obnova pri návrate do popredia), D14 (`GPS_TIMEOUT_MS`), §9 (klávesnica, chyby pod poliami, ošetrené zlyhanie uloženia lokality a odstránenia), §5.3 návratový typ `searchCity` bez zmeny kódu. Zmazať `.claude/settings.json` (pozostatok šablóny). V `README.md` neuvádzať pevný počet testov. | testy O-T18, O-T19 a nové prípady A7.1 prechádzajú; R19–R22 v emulátore. |
| 11 | **Hraničné testy prahov.** Testy O-T20 až O-T23 v `tests/domain/outfitEngine.test.ts`, stĺpec „Overené“ v §7.1. Kód sa nemení. | všetky príkazy §12.2 zelené. |

Odporúčané commity (robí človek po verifikácii): `Step 1: scaffold`, `Step 2: wardrobe domain`, … `Step 9: polish`, `Step 10: review fixes`, `Step 11: threshold boundary tests`.

## 14. Riziká

| # | Riziko | Opatrenie |
|---|---|---|
| K1 | Expo Go podporuje iba najnovšie SDK; po vydaní SDK 59 prestane Expo Go z obchodu otvárať projekt. Agent môže nainštalovať novšie verzie. | D2: iba `npx expo install`; CLAUDE.md to opakuje. Pri aktualizácii SDK samostatný krok. |
| K2 | API `expo-file-system` sa medzi verziami mení. | Používa sa iba `File`, `Directory`, `Paths` z nainštalovanej verzie; rozhodujú typy v `node_modules`. |
| K3 | Teploty zadané používateľom sú nepresné, návrh môže byť nevhodný. | Transparentné pravidlá §7, upozornenia O11; prahy v `config.ts`. |
| K4 | Open-Meteo nedostupné alebo limity (bezplatné, nekomerčné použitie). | Chybové stavy §8.3; volanie len pri štarte, zmene lokality a na požiadanie. |
| K5 | sql.js v testoch a expo-sqlite v telefóne sa môžu líšiť. | Iba štandardné SQL, žiadne transakcie ani kaskády; ručný test R3 z §12.3. |
| K6 | GPS v emulátore nemá polohu, kým ju človek nenastaví. | Návod v README (Extended controls → Location); ručné mesto ako záloha. |
| K7 | Vývoj na Windows: bez iOS simulátora. | Android emulátor + Expo Go; build kontrola `expo export --platform android`. |
| K8 | Jeden beh nad celým dokumentom je priveľký na kontrolu. | §13: jeden beh na krok, kroky sú malé. |

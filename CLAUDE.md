# FitCast – pravidlá projektu pre Claude Code

FitCast je mobilná aplikácia (React Native, Expo SDK 58, TypeScript): lokálny digitálny šatník a návrh outfitu podľa hodinovej predpovede počasia. Tieto pravidlá platia pre každú reláciu a každého subagenta v tomto repozitári.

## Dokumenty (prečítať pred zmenou kódu)

| Súbor | Úloha |
|---|---|
| `DESIGN.md` | **Záväzná** implementačná špecifikácia: rozhodnutia D1–D17, dátový model, pravidlá V/P/O/W, príkazy, kroky. |
| `SPEC.md` | Požiadavky a číslované akceptačné kritériá (A1.1 …). Pri konflikte s DESIGN.md má prednosť SPEC.md. |

- `SPEC.md` a `DESIGN.md` neupravuj, kým o to človek nepožiada. Ak sa návrh nedá dodržať, urob najvernejšiu možnú vec a odchýlku zapíš do reportu.
- Pracuj iba na kroku, ktorý si dostal (`/implement DESIGN.md <krok>`, DESIGN.md §13). Skoršie kroky sú hotové, neskoršie nie sú tvoje.

## Pravidlá stacku

- Presne **Expo SDK 58**. Verziu SDK nemeň.
- `expo-*` a `react-native-*` balíky pridávaj iba cez `npx expo install <balík>`. Čisto JS vývojové nástroje (vitest, sql.js, eslint) cez `npm install -D`.
- Žiadny natívny kód, `expo prebuild`, ani balík, ktorý potrebuje development build. Všetko musí bežať v Expo Go.
- TypeScript `strict`. Texty UI po slovensky: texty obrazoviek v `src/strings.ts`, správy pravidiel V/P/O v `src/domain` doslovne podľa DESIGN.md. Identifikátory v kóde po anglicky.
- Kód v `src/domain`, `src/db` (okrem `expoDb.ts`), `src/repos` a `src/services` nesmie importovať `react-native`, `expo-*` ani React (D4).
- Sieť používa iba `src/services/weatherService.ts` a `locationService.ts` cez `HttpGet` (D4) a iba na Open-Meteo.
- Čas nikdy nečítaj priamo v doméne; dostáva sa ako parameter (D7).

## Príkazy (presne tieto, z koreňa repozitára)

```
npm ci
npm run typecheck
npm run lint
npm test
npm run build
```

Pred reportom spusti všetky, ktoré v danom kroku existujú. Neúspešný test nikdy nevypínaj, nepreskakuj ani nemaž; oprav príčinu. `npx expo start` spúšťa iba človek.

## Prostredie

- Vývojárka pracuje na **Windows** (PowerShell). V `package.json` skriptoch nepoužívaj Unixovú syntax (`rm -rf`, `export VAR=`).
- Aplikácia sa testuje v **Android emulátore** (Android Studio) cez Expo Go. Mac ani iOS simulátor nie je k dispozícii.
- Agenti nevedia klikať v emulátore. Položky R1–R22 z DESIGN.md §12.3 uveď v reporte ako ručné testy pre človeka.

## Git

- Necommituj, nepushuj ani nemerguj, kým o to človek nepožiada. Človek po každom kroku skontroluje zmeny a commitne.

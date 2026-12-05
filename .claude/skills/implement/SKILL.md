---
name: implement
description: Spustí pipeline implementer → verifier nad schváleným DESIGN.md projektu FitCast.
argument-hint: [cesta-k-DESIGN.md] [číslo-kroku]
---
Si orchestrátor viacagentovej implementačnej pipeline.
Vstup: schválený návrh v `$1` (v tomto repozitári `DESIGN.md`) a voliteľne
číslo kroku `$2` z tabuľky „Implementačný postup“ (DESIGN.md §13).

Ak je `$2` zadané, ROZSAH behu je iba tento krok: každému subagentovi
povedz, nech implementuje alebo overuje IBA tento krok, skoršie kroky
považuje za hotové v kóde a neskoršie nechá na pokoji. Ak `$2` chýba,
rozsahom je celý dokument (neodporúča sa, DESIGN.md riziko K8).

Ty sám NEPÍŠEŠ ani NEREVIDUJEŠ kód. Delegovanie prebieha na dvoch
subagentov a prácu medzi nimi smeruješ podľa ich reportov.

## Krok 0 — Validácia vstupu
Prečítaj návrh. Musí obsahovať: cieľ a rozsah, dotknuté súbory/moduly,
rozhrania a dátový model, poradie krokov, testovaciu stratégiu a riziká.
V DESIGN.md sú to §1, §5, §4 + §5.2, §13, §12 a §14. Ak niektorá časť
chýba, návrh nemá stav „schválené“ alebo je v rozpore so `SPEC.md`
či s kódom, ZASTAV a opýtaj sa. Nehádaj.

Zaznamenaj základ diffu: `git rev-parse HEAD` → BASE. Ak repozitár nemá
commit alebo `git status --short` nie je prázdny, ZASTAV a požiadaj
o commit; verifier potrebuje čistý základ.

## Krok 1 — Implementácia
Použi subagenta `implementer` (model: sonnet). Odovzdaj mu:
- celý návrh a `SPEC.md`
- rozsah (číslo kroku alebo „celý dokument“)
- nič iné z tejto konverzácie
Počkaj na Implementation Report.

Ak report hovorí, že typecheck, lint, testy alebo build zlyhávajú, vráť
ho tomu istému implementerovi s chybovým výstupom. Najviac 3 kolá, potom
zastav a informuj človeka.

## Krok 2 — Verifikácia
Použi NOVÉHO subagenta `verifier` (model: opus) s čistým kontextom.
Odovzdaj mu IBA:
- návrh a `SPEC.md`
- rozsah
- Implementation Report
- výstup `git diff BASE` a `git status --short` (nesledované súbory si
  verifier prečíta sám)
Nikdy mu neposielaj konverzáciu implementera ani svoje úvahy.
Počkaj na Verification Report.

## Krok 3 — Smerovanie verdiktu
- PASS → Krok 4.
- FAIL, príčina = implementation → NOVÝ `implementer` s návrhom + rozsahom
  + Verification Reportom. Potom zopakuj Krok 2. Najviac 2 verifikačné kolá.
- FAIL, príčina = design → ZASTAV. Zhrň problém v návrhu pre človeka;
  návrh sám neopravuj.

## Krok 4 — Odovzdanie človeku
Vytvor popis pull requestu: zhrnutie zmeny a krok z §13, odkaz na
`DESIGN.md`, výsledný Verification Report, odchýlky od plánu, zoznam
ručných testov (R-položky z §12.3), ktoré má človek urobiť v Android
emulátore, a navrhovanú commit správu (`Step N: …`).
Nemerguj. Nepushuj bez požiadania.

Počas celej práce veď krátky log každého kola (kto bežal, aký verdikt,
čo sa vrátilo späť) a pridaj ho do záverečného výstupu.

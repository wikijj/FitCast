# FitCast

Mobilná aplikácia (React Native, Expo SDK 58, TypeScript): digitálny šatník a návrh outfitu podľa hodinovej predpovede počasia na zvyšok dňa, s odnímateľnými vrstvami pri výrazných zmenách teploty.

- Požiadavky: [`SPEC.md`](SPEC.md)
- Technický návrh, pravidlá a testy: [`DESIGN.md`](DESIGN.md)
- Pravidlá pre Claude Code: [`CLAUDE.md`](CLAUDE.md), pipeline v `.claude/`

## Čo treba nainštalovať (Windows, raz)

1. **Node.js 22 LTS** – https://nodejs.org (overenie: `node -v`).
2. **Git** – https://git-scm.com.
3. **Android Studio** – https://developer.android.com/studio. Pri prvom spustení nechaj nainštalovať *Android SDK* a *Android Virtual Device*.
4. Vytvor emulátor: Android Studio → **Device Manager** → **Create Virtual Device** → napr. *Pixel 8* → systémový obraz s najnovším Android (s ikonou Play Store) → **Finish**.
5. Premenná prostredia, aby Expo našlo emulátor (PowerShell, raz):
   ```powershell
   [Environment]::SetEnvironmentVariable("ANDROID_HOME", "$env:LOCALAPPDATA\Android\Sdk", "User")
   ```
   Potom do *Path* pridaj `%LOCALAPPDATA%\Android\Sdk\platform-tools` (Nastavenia systému → Premenné prostredia) a otvor nový terminál. Overenie: `adb --version`.

## Spustenie

```powershell
npm ci                 # raz po stiahnutí repozitára
```

1. V Android Studio spusti emulátor (Device Manager → ▶).
2. V priečinku projektu:
   ```powershell
   npx expo start
   ```
3. V termináli stlač **`a`**. Expo samo nainštaluje **Expo Go** do emulátora a otvorí v ňom FitCast. Po zmene kódu sa appka obnoví sama; `r` ju načíta znova.

Na reálnom Android telefóne alebo iPhone: nainštaluj **Expo Go** z obchodu, telefón musí byť na tej istej Wi-Fi a naskenuj QR kód z terminálu (na iPhone fotoaparátom). Ak sa nespojí, spusti `npx expo start --tunnel`.

### Tipy pre emulátor

- **Fotky do galérie:** pretiahni obrázok z počítača myšou do okna emulátora – uloží sa do *Downloads* a výber z galérie ho ponúkne.
- **GPS:** v emulátore klikni na **⋯** (Extended controls) → **Location** → vyhľadaj napr. Bratislava → **Set location**. Až potom stlač v appke *Použiť moju polohu*.
- **Bez internetu (test chýb):** potiahni hornú lištu a zapni režim **Lietadlo**.
- **Reštart appky:** tlačidlo prehľadu aplikácií (štvorec) → potiahni FitCast preč → otvor znova cez Expo Go.

## Kontroly (rovnaké, aké spúšťajú agenti)

```powershell
npm run typecheck      # TypeScript
npm run lint           # ESLint
npm test               # Vitest – 86 testov domény, úložiska a služieb
npm run build          # expo export pre Android – overí, že sa appka zbalí
```

## Práca s Claude Code

```text
/implement DESIGN.md 7
```

Spustí pipeline implementer → verifier pre jeden krok z DESIGN.md §13. Pred spustením musí byť všetko commitnuté. Po behu si prečítaj report, urob ručné testy R… z DESIGN.md §12.3 v emulátore a commitni.

## Štruktúra

```text
src/app/        obrazovky (Expo Router)
src/domain/     čisté funkcie: validácia, predpoveď, OutfitEngine
src/db, repos/  SQLite
src/services/   šatník, počasie, poloha (testovateľné bez telefónu)
src/platform/   napojenie na expo-file-system, fetch, hodiny
src/ui/         kontext aplikácie a spoločné komponenty
tests/          Vitest + sql.js + ukážkové odpovede Open-Meteo
```

Počasie: [Open-Meteo](https://open-meteo.com) (bezplatné, bez kľúča, na nekomerčné použitie).

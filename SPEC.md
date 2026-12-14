# FitCast – Špecifikácia požiadaviek

Verzia 1 (MVP). Zdroj: `project.md`. Dokument je napísaný tak, aby aj človek, ktorý nebol pri návrhu, pochopil, čo má aplikácia robiť, a vedel to overiť podľa akceptačných kritérií.

## 1. Problém
Používatelia sa každý deň rozhodujú, čo si obliecť, bez jednoduchého prehľadu o svojom oblečení a jeho vhodnosti vzhľadom na vývoj počasia počas celého dňa.

## 2. Používatelia a roly

| Rola | Popis |
|---|---|
| Používateľ | Jediná rola. Človek, ktorý si chce rýchlo vybrať outfit vhodný na celý deň zo svojho oblečenia. Spravuje digitálny šatník, zisťuje počasie a generuje návrhy outfitov. Používa aplikáciu na vlastnom telefóne, bez účtu a prihlásenia. |
| Administrátor | V MVP nie je; aplikácia funguje lokálne bez registrácie. |

## 3. Iniciatíva a epiky

**Iniciatíva:** pomôcť používateľom rýchlo sa obliecť primerane počasiu na celý deň z oblečenia, ktoré už majú.
**Cieľ:** aspoň 60 % testovacích používateľov, ktorí pridajú do šatníka aspoň jeden vrchný diel, spodný diel a obuv, si počas prvého týždňa vygeneruje outfit aspoň trikrát. Meria sa krátkym dotazníkom alebo rozhovorom s testermi. Aplikácia neobsahuje analytiku (`DESIGN.md` §11).

| Epik | User story | Funkcie |
|---|---|---|
| E1 – Digitálny šatník | Ako používateľ chcem mať svoje oblečenie s fotkami a vlastnosťami v telefóne, aby z neho aplikácia mohla skladať outfity. | F1–F5 |
| E2 – Poloha a počasie | Ako používateľ chcem vidieť, ako sa počasie v mojej lokalite zmení počas dňa, aby som vedel, na čo sa pripraviť. | F6, F7 |
| E3 – Návrh outfitu | Ako používateľ chcem dostať úplný outfit s vrstvami a pokynmi na celý deň, aby som sa nemusel rozhodovať sám. | F8–F11 |

## 4. Definície

| Pojem | Definícia |
|---|---|
| Kúsok | Jeden kus oblečenia v šatníku: fotografia, kategória, teplotný interval (celé °C od – do), príznak „vhodné do dažďa“, pri vrchnej vrstve typ, voliteľne názov. |
| Kategória | Vrchný diel, spodný diel, vrchná vrstva alebo obuv. |
| Vrchná vrstva (vrstva) | Kúsok, ktorý sa dá cez deň obliecť alebo odložiť. Typ: sveter, bunda alebo kabát. |
| Kúsok sedí na teplotu t | Dolná hranica intervalu ≤ t ≤ horná hranica intervalu. |
| Lokalita | Miesto, pre ktoré sa načíta predpoveď: GPS poloha telefónu alebo ručne vybrané mesto. |
| Hodnotené hodiny | Celé hodiny dnešného dňa lokality od aktuálnej hodiny, najskôr od 06:00, do 23:00 vrátane, v časovom pásme lokality. |
| Časti dňa | Ráno 06:00–11:59, popoludnie 12:00–17:59, večer 18:00–23:59. |
| Tmax / Tmin | Najvyššia / najnižšia teplota v hodnotených hodinách. |
| Dažďová hodina, riziko dažďa | Hodina s pravdepodobnosťou zrážok aspoň 50 %. Riziko dažďa = medzi hodnotenými hodinami je aspoň jedna dažďová. |
| Základný outfit | Vrchný diel, spodný diel a obuv, ktoré sedia na Tmax. |
| Úplný outfit | Základný outfit a k nemu 0–2 vrstvy (najviac jeden sveter a jedna bunda alebo kabát). |
| Rovnako vhodná kombinácia | Úplný outfit, ktorý podľa pravidiel z `DESIGN.md` §7 rovnako dobre pokryje najchladnejšiu hodinu, dážď a chlad ako najlepší návrh; líši sa iba výberom kúskov. |

## 5. Funkcie a akceptačné kritériá (MVP)

Každé kritérium má číslo (napr. **A1.2**) a dá sa overiť odpoveďou áno/nie. `DESIGN.md` naň odkazuje v tabuľke overenia.

### F1 – Pridanie oblečenia (E1)
Ako používateľ chcem vybrať fotografiu z galérie a pridať kus oblečenia, aby som si vytvoril digitálny šatník.
- **A1.1** Fotografia sa vyberá z galérie telefónu. Fotenie priamo v aplikácii v MVP nie je.
- **A1.2** Kúsok možno uložiť len s fotografiou, kategóriou, teplotným intervalom, označením vhodnosti do dažďa a pri vrchnej vrstve aj s typom vrstvy. Kým niečo chýba, tlačidlo **Uložiť** je neaktívne.
- **A1.3** Uložené oblečenie zostáva dostupné aj po reštarte aplikácie (vrátane fotografie).

### F2 – Kategorizácia (E1)
Ako používateľ chcem zaradiť oblečenie medzi vrchné diely, spodné diely, vrchné vrstvy a obuv, aby sa dalo použiť pri tvorbe outfitu.
- **A2.1** Kategórie sú presne štyri: vrchný diel, spodný diel, vrchná vrstva, obuv.
- **A2.2** Vrchná vrstva má navyše typ: sveter, bunda alebo kabát.

### F3 – Vlastnosti oblečenia (E1)
Ako používateľ chcem označiť vhodné teploty a vhodnosť do dažďa, aby aplikácia vedela vyberať podľa počasia.
- **A3.1** Vhodnosť sa zadáva ako teplotný interval v celých °C (od – do) a prepínač „vhodné do dažďa“.
- **A3.2** Ak je dolná hranica vyššia ako horná, uloženie sa zablokuje so správou „Teplota od nemôže byť vyššia ako teplota do.“

### F4 – Prehľad šatníka (E1)
Ako používateľ chcem vidieť fotografie a kategórie uložených kúskov, aby som mal prehľad o svojom oblečení.
- **A4.1** Šatník zobrazuje fotografiu, kategóriu a teplotný interval každého kúsku a dá sa filtrovať podľa kategórie.
- **A4.2** Prázdny šatník zobrazí výzvu na pridanie prvého kúsku.

### F5 – Odstránenie (E1)
Ako používateľ chcem odstrániť kus oblečenia, ktorý už nevlastním, aby šatník zostal aktuálny.
- **A5.1** Odstránenie vyžaduje potvrdenie. Po potvrdení kúsok zmizne zo šatníka aj z návrhov a jeho fotografia sa zmaže z telefónu.

### F6 – Poloha (E2)
Ako používateľ chcem povoliť GPS alebo zadať mesto, aby aplikácia vedela získať miestne počasie.
- **A6.1** Aplikácia žiada súhlas s polohou až po stlačení **Použiť moju polohu**. Pri zamietnutí ponúkne vyhľadanie mesta.
- **A6.2** Ak sa mesto nenájde, zobrazí sa „Mesto sa nenašlo. Skús iný názov.“ Pri viacerých výsledkoch si používateľ vyberie správny.
- **A6.3** Zvolená lokalita sa zapamätá aj po reštarte.

### F7 – Celodenná predpoveď (E2)
Ako používateľ chcem vidieť hodinovú predpoveď teploty a zrážok na dnešný deň, aby som vedel, ako sa počasie zmení.
- **A7.1** Zobrazujú sa hodnotené hodiny (§4): od aktuálnej hodiny, najskôr od 06:00, do 23:00 dnešného dňa v časovom pásme lokality, s teplotou a pravdepodobnosťou zrážok. Príklad: o 14:40 sa zobrazí 14:00–23:00, o 02:30 sa zobrazí 06:00–23:00.
- **A7.2** Zobrazí sa súhrn rána, popoludnia a večera (najnižšia a najvyššia teplota).
- **A7.3** Pri chybe pripojenia alebo Weather API sa zobrazí zrozumiteľná správa a tlačidlo **Skúsiť znova**. Staré dáta sa nikdy nezobrazia ako aktuálna predpoveď.

### F8 – Návrh outfitu (E3)
Ako používateľ chcem vygenerovať outfit zo svojho oblečenia podľa celodennej predpovede, aby som sa rýchlejšie rozhodol, čo si obliecť.
- **A8.1** Outfit vždy obsahuje vrchný diel, spodný diel a obuv; podľa chladu aj vrchnú vrstvu alebo vrstvy.
- **A8.2** Algoritmus vyhodnocuje hodinovú predpoveď na zostávajúcu časť dňa (ráno, popoludnie, večer) a používa pevné pravidlá, nie AI.
- **A8.3** Pri riziku dažďa uprednostní oblečenie vhodné do dažďa; ak také nie je, upozorní na to.

### F9 – Iný outfit (E3)
Ako používateľ chcem požiadať o alternatívnu kombináciu, aby som mal na výber.
- **A9.1** Alternatíva je iná rovnako vhodná kombinácia (§4); ten istý outfit sa nezopakuje hneď za sebou.
- **A9.2** Ak iná vhodná kombinácia neexistuje, zobrazí sa „Ďalší vhodný outfit momentálne nemáš.“

### F10 – Chybové stavy (E3)
Ako používateľ chcem dostať jasné upozornenie, ak chýba vhodné oblečenie alebo počasie nie je dostupné, aby som vedel, ako pokračovať.
- **A10.1** Ak chýba kategória alebo vhodný kúsok, aplikácia vypíše, čo chýba, a neukáže neúplný outfit.
- **A10.2** Ak predpoveď nie je dostupná, návrh outfitu sa nespustí a zobrazí sa dôvod.

### F11 – Vrstvenie (E3)
Ako používateľ chcem, aby mi aplikácia pri výrazných zmenách teploty odporučila viacero kombinovateľných vrstiev, ktoré môžem počas dňa odložiť alebo znovu obliecť, aby bol outfit vhodný ráno aj popoludní.
- **A11.1** Základný outfit je vhodný na najteplejšiu hodinu zostávajúcej časti dňa (Tmax); chladnejšie hodiny pokrývajú odnímateľné vrstvy.
- **A11.2** Používateľ vidí pokyny podľa časti dňa, ktoré vrstvy si má obliecť, odložiť alebo znovu obliecť.
- **A11.3** Ak dostupné vrstvy nepokryjú najchladnejšiu hodinu, aplikácia upozorní na obmedzenie návrhu.

### Všeobecné
- **G.1** Šatník (prezeranie, pridanie a odstránenie kúsku) funguje aj bez internetu. Bez internetu sa nezobrazí predpoveď ani návrh outfitu, iba správa podľa A7.3.
- **G.2** Šatník a zvolená lokalita prežijú zatvorenie a znovuotvorenie aplikácie (A1.3, A6.3).

## 6. Obmedzenia
- Vývoj na Windows v React Native, Expo (SDK 58) a TypeScript.
- Testovanie v **Android emulátore** (Android Studio) cez aplikáciu Expo Go. Ten istý kód beží aj na reálnom Android telefóne alebo iPhone cez Expo Go; iOS build ani iOS simulátor sa bez Macu nerobí.
- Jazyk rozhrania: slovenčina. Teploty v °C.
- Oblečenie a fotografie sa ukladajú lokálne v telefóne; bez používateľských účtov.
- Počasie a vyhľadanie mesta cez Open-Meteo (vyžaduje internet, bez API kľúča).
- Na výber fotografií treba prístup do galérie; GPS je voliteľné.
- Presnosť návrhov závisí od vlastností oblečenia zadaných používateľom.

## 7. Mimo rozsahu MVP

| Nie je v MVP | Prečo |
|---|---|
| AI rozpoznávanie oblečenia z fotografie | Kategóriu si používateľ vyberie sám; implementácia je jednoduchšia. |
| Fotografovanie priamo v aplikácii | Výber z galérie stačí na overenie hlavnej funkcie. |
| Hodnotenie farebných kombinácií a módneho štýlu | Nie je potrebné na overenie výberu podľa počasia. |
| Sociálna sieť a zdieľanie outfitov | Nesúvisí priamo s hlavným problémom. |
| Nakupovanie a odporúčanie nového oblečenia | Cieľom je využívať oblečenie, ktoré používateľ už má. |
| Registrácia, účty a cloudová synchronizácia | Vyžadujú backend; všetko ostáva lokálne v telefóne. |
| Plánovanie outfitov na ďalšie dni | Predpoveď na ďalšie dni je menej presná; môže prísť v ďalšej verzii. |
| Úprava existujúceho kúsku | Oprava = odstrániť a pridať znova; jednoduchší formulár a menej stavov. |

## 8. Rozhodnuté otázky

| # | Otázka | Rozhodnutie |
|---|---|---|
| Q1 | Z akého obdobia sa vyberá outfit? | Z hodinovej predpovede od aktuálnej hodiny do konca dňa, najskôr od 06:00 (nočné hodiny pri výbere oblečenia nerozhodujú). Zohľadňuje rozdiel medzi chladným ránom a teplým popoludním a odporúča odnímateľné vrstvy. |
| Q2 | Ako sa zadáva vhodnosť oblečenia? | Teplotný interval v celých °C + príznak „vhodné do dažďa“. |
| Q3 | Kedy treba vrstvy? | Určujú to pravidlá z `DESIGN.md` §7 (pevné prahy, overené testami). |
| Q4 | Odkiaľ sú fotografie? | Iba z galérie. |
| Q5 | Čo je alternatíva? | Ďalšia rovnako vhodná kombinácia v pevnom poradí, bez bezprostredného opakovania. |

## 9. Otvorené otázky

Žiadne.

## 10. Kritérium dokončenia MVP
Používateľ dokáže pridať a uchovať oblečenie, prezerať šatník, získať celodennú hodinovú predpoveď podľa polohy alebo mesta a vygenerovať úplný outfit s vhodným vrstvením pri zmenách teploty; aplikácia správne ošetrí chýbajúce oblečenie a nedostupné počasie. Všetky automatické testy prechádzajú a ručný checklist z `DESIGN.md` §12.3 je odškrtnutý v Android emulátore.

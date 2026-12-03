# FitCast – Špecifikácia požiadaviek

## 1. Problém
Používatelia sa každý deň rozhodujú, čo si obliecť, bez jednoduchého prehľadu o svojom oblečení a jeho vhodnosti vzhľadom na vývoj počasia počas celého dňa.

## 2. Používatelia a roly
- **Používateľ:** spravuje svoj digitálny šatník, zisťuje počasie a generuje návrhy outfitov.
- **Administrátor:** v MVP nie je; aplikácia funguje lokálne bez registrácie.

## 3. Funkcie a akceptačné kritériá (MVP)

Každé kritérium má číslo (napr. **A1.2**). `DESIGN.md` naň odkazuje v tabuľke overenia.

### F1 – Pridanie oblečenia
Ako používateľ chcem vybrať fotografiu z galérie a pridať kus oblečenia, aby som si vytvoril digitálny šatník.
- **A1.1** Fotografia sa vyberá z galérie telefónu. Fotenie priamo v aplikácii v MVP nie je.
- **A1.2** Kus oblečenia možno uložiť len s fotografiou, kategóriou, teplotným intervalom a označením vhodnosti do dažďa. Kým niečo chýba, tlačidlo **Uložiť** je neaktívne.
- **A1.3** Uložené oblečenie zostáva dostupné aj po reštarte aplikácie (vrátane fotografie).

### F2 – Kategorizácia
Ako používateľ chcem zaradiť oblečenie medzi vrchné diely, spodné diely, vrchné vrstvy a obuv, aby sa dalo použiť pri tvorbe outfitu.
- **A2.1** Kategórie sú presne štyri: vrchný diel, spodný diel, vrchná vrstva, obuv.
- **A2.2** Vrchná vrstva má navyše typ: sveter, bunda alebo kabát.

### F3 – Vlastnosti oblečenia
Ako používateľ chcem označiť vhodné teploty a vhodnosť do dažďa, aby aplikácia vedela vyberať podľa počasia.
- **A3.1** Vhodnosť sa zadáva ako teplotný interval v celých °C (od – do) a prepínač „vhodné do dažďa“.
- **A3.2** Ak je dolná hranica vyššia ako horná, uloženie sa zablokuje so správou „Teplota od nemôže byť vyššia ako teplota do.“

### F4 – Prehľad šatníka
Ako používateľ chcem vidieť fotografie a kategórie uložených kúskov, aby som mal prehľad o svojom oblečení.
- **A4.1** Šatník zobrazuje fotografiu, kategóriu a teplotný interval každého kúsku a dá sa filtrovať podľa kategórie.
- **A4.2** Prázdny šatník zobrazí výzvu na pridanie prvého kúsku.

### F5 – Odstránenie
Ako používateľ chcem odstrániť kus oblečenia, ktorý už nevlastním, aby šatník zostal aktuálny.
- **A5.1** Odstránenie vyžaduje potvrdenie. Po potvrdení kúsok zmizne zo šatníka aj z návrhov a jeho fotografia sa zmaže z telefónu.

### F6 – Poloha
Ako používateľ chcem povoliť GPS alebo zadať mesto, aby aplikácia vedela získať miestne počasie.
- **A6.1** Aplikácia žiada súhlas s polohou až po stlačení **Použiť moju polohu**. Pri zamietnutí ponúkne vyhľadanie mesta.
- **A6.2** Ak sa mesto nenájde, zobrazí sa „Mesto sa nenašlo. Skús iný názov.“ Pri viacerých výsledkoch si používateľ vyberie správny.
- **A6.3** Zvolená lokalita sa zapamätá aj po reštarte.

### F7 – Celodenná predpoveď
Ako používateľ chcem vidieť hodinovú predpoveď teploty a zrážok na dnešný deň, aby som vedel, ako sa počasie zmení.
- **A7.1** Zobrazujú sa hodiny dnešného dňa od aktuálnej hodiny do 23:00 (v časovom pásme lokality) s teplotou a pravdepodobnosťou zrážok.
- **A7.2** Zobrazí sa súhrn rána, popoludnia a večera (najnižšia a najvyššia teplota).
- **A7.3** Pri chybe pripojenia alebo Weather API sa zobrazí zrozumiteľná správa a tlačidlo **Skúsiť znova**. Staré dáta sa nikdy nezobrazia ako aktuálna predpoveď.

### F8 – Návrh outfitu
Ako používateľ chcem vygenerovať outfit zo svojho oblečenia podľa celodennej predpovede, aby som sa rýchlejšie rozhodol, čo si obliecť.
- **A8.1** Outfit vždy obsahuje vrchný diel, spodný diel a obuv; podľa chladu aj vrchnú vrstvu alebo vrstvy.
- **A8.2** Algoritmus vyhodnocuje hodinovú predpoveď na zostávajúcu časť dňa (ráno, popoludnie, večer) a používa pevné pravidlá, nie AI.
- **A8.3** Pri riziku dažďa uprednostní oblečenie vhodné do dažďa; ak také nie je, upozorní na to.

### F9 – Iný outfit
Ako používateľ chcem požiadať o alternatívnu kombináciu, aby som mal na výber.
- **A9.1** Alternatíva je iná rovnako vhodná kombinácia; ten istý outfit sa nezopakuje hneď za sebou.
- **A9.2** Ak iná vhodná kombinácia neexistuje, zobrazí sa „Ďalší vhodný outfit momentálne nemáš.“

### F10 – Chybové stavy
Ako používateľ chcem dostať jasné upozornenie, ak chýba vhodné oblečenie alebo počasie nie je dostupné, aby som vedel, ako pokračovať.
- **A10.1** Ak chýba kategória alebo vhodný kúsok, aplikácia vypíše, čo chýba, a neukáže neúplný outfit.
- **A10.2** Ak predpoveď nie je dostupná, návrh outfitu sa nespustí a zobrazí sa dôvod.

### F11 – Vrstvenie
Ako používateľ chcem, aby mi aplikácia pri výrazných zmenách teploty odporučila viacero kombinovateľných vrstiev, ktoré môžem počas dňa odložiť alebo znovu obliecť, aby bol outfit vhodný ráno aj popoludní.
- **A11.1** Základný outfit je vhodný na najteplejšiu časť dňa; chladnejšie hodiny pokrývajú odnímateľné vrstvy.
- **A11.2** Používateľ vidí pokyny podľa časti dňa, ktoré vrstvy si má obliecť, odložiť alebo znovu obliecť.
- **A11.3** Ak dostupné vrstvy nepokryjú najchladnejšiu hodinu, aplikácia upozorní na obmedzenie návrhu.

## 4. Obmedzenia
- Vývoj na Windows v React Native, Expo (SDK 58) a TypeScript.
- Testovanie v **Android emulátore** (Android Studio) cez aplikáciu Expo Go. Ten istý kód beží aj na reálnom Android telefóne alebo iPhone cez Expo Go; iOS build ani iOS simulátor sa bez Macu nerobí.
- Jazyk rozhrania: slovenčina.
- Oblečenie a fotografie sa ukladajú lokálne v telefóne; bez používateľských účtov.
- Počasie a vyhľadanie mesta cez Open-Meteo (vyžaduje internet, bez API kľúča).
- Na výber fotografií treba prístup do galérie; GPS je voliteľné.
- Presnosť návrhov závisí od vlastností oblečenia zadaných používateľom.

## 5. Mimo rozsahu MVP
- AI rozpoznávanie oblečenia.
- Hodnotenie farieb a módneho štýlu.
- Sociálna sieť a zdieľanie outfitov.
- Nakupovanie a e-shop.
- Registrácia a cloudová synchronizácia.
- Plánovanie outfitov na viac dní.
- Fotografovanie priamo v aplikácii.
- Úprava existujúceho kúsku (oprava = odstrániť a pridať znova).

## 6. Rozhodnuté otázky
1. Výber vychádza z hodinovej predpovede od aktuálnej hodiny do konca dňa; zohľadňuje rozdiel medzi chladným ránom a teplým popoludním a odporúča odnímateľné vrstvy.
2. Vhodnosť oblečenia = teplotný interval v celých °C + príznak „vhodné do dažďa“.
3. Potreba vrstiev sa určuje pravidlami z `DESIGN.md` §7 (pevné prahy, overené testami).
4. Fotografie iba z galérie.
5. Alternatíva = ďalšia rovnako vhodná kombinácia v pevnom poradí, bez bezprostredného opakovania.

## 7. Kritérium dokončenia MVP
Používateľ dokáže pridať a uchovať oblečenie, prezerať šatník, získať celodennú hodinovú predpoveď podľa polohy alebo mesta a vygenerovať úplný outfit s vhodným vrstvením pri zmenách teploty; aplikácia správne ošetrí chýbajúce oblečenie a nedostupné počasie. Všetky automatické testy prechádzajú a ručný checklist z `DESIGN.md` §12.3 je odškrtnutý v Android emulátore.
